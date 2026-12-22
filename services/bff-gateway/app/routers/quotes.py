from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session
from ..clients import nocobase as nocobase_client
from ..db import get_db
from ..models import ApprovalRecord, AuditLog, Customer, Quote, ServiceRequest, User
from ..pdf_export import render_quote_pdf
from .workspace import RESTRICTED, iso, normalize

router = APIRouter()


class QuoteLineInput(BaseModel):
    sku: str = Field(min_length=1, max_length=40)
    name: str = Field(min_length=1, max_length=200)
    qty: int = Field(ge=1, le=100000)
    unit_price_vnd: int = Field(ge=0, le=10_000_000_000)
    vat_rate: int = Field(default=8, ge=0, le=20)


class DeliveryBatchInput(BaseModel):
    batch: str = Field(min_length=1, max_length=60)
    date: str = Field(min_length=1, max_length=40)
    location: str = Field(min_length=1, max_length=200)
    note: str = Field(default="", max_length=300)


class CreateQuoteBody(BaseModel):
    customer_id: int
    title: str = Field(min_length=2, max_length=240)
    items: list[QuoteLineInput] = Field(min_length=1, max_length=30)
    delivery_schedule: list[DeliveryBatchInput] = Field(default_factory=list, max_length=12)
    note: str = Field(default="", max_length=1000)
    idempotency_key: str | None = Field(default=None, max_length=120)


def calc_quote_totals(items: list[QuoteLineInput]) -> tuple[list[dict], int, int, int]:
    rows: list[dict] = []
    sub_all = vat_all = grand_all = 0
    for it in items:
        sub = it.qty * it.unit_price_vnd
        vat = round(sub * it.vat_rate / 100)
        tot = sub + vat
        sub_all += sub
        vat_all += vat
        grand_all += tot
        rows.append({
            "sku": it.sku.strip(), "name": it.name.strip(), "qty": it.qty,
            "unit_price_vnd": it.unit_price_vnd, "vat_rate": it.vat_rate,
            "line_subtotal_vnd": sub, "line_vat_vnd": vat, "line_total_vnd": tot,
        })
    return rows, sub_all, vat_all, grand_all


async def sync_customer_active_quotes(db: AsyncSession, org_id: int, customer_id: int) -> None:
    """Keep active_quotes_vnd strictly separated from open_opportunities_vnd."""
    rows = (await db.execute(select(Quote).where(
        Quote.organization_id == org_id, Quote.customer_id == customer_id,
        Quote.status.in_(("pending_approval", "approved", "revision_requested")),
    ).order_by(Quote.quote_code, Quote.version.desc()))).scalars().all()
    latest: dict[str, int] = {}
    for q in rows:
        if q.quote_code not in latest:
            latest[q.quote_code] = q.grand_total_vnd
    cust = await db.get(Customer, customer_id)
    if cust and cust.organization_id == org_id:
        cust.active_quotes_vnd = sum(latest.values())


def quote_dict(q: Quote, customer_name: str = "", creator_name: str = "") -> dict:
    return {
        "id": q.id, "quote_code": q.quote_code, "customer_id": q.customer_id,
        "customer_name": customer_name, "request_id": q.request_id, "title": q.title,
        "version": q.version, "status": q.status, "items": q.items_json,
        "delivery_schedule": q.delivery_schedule_json, "subtotal_vnd": q.subtotal_vnd,
        "vat_total_vnd": q.vat_total_vnd, "grand_total_vnd": q.grand_total_vnd,
        "note": q.note, "created_by": creator_name, "created_at": iso(q.created_at),
    }


@router.get("/quotes")
async def list_quotes(customer_id: int | None = None, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    q = select(Quote).where(Quote.organization_id == sess.org.id)
    if customer_id is not None:
        q = q.where(Quote.customer_id == customer_id)
    rows = (await db.execute(q.order_by(Quote.id.desc()))).scalars().all()
    custs = {c.id: c.name for c in (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id))).scalars()}
    users = {u.id: u.full_name for u in (await db.execute(select(User))).scalars()}
    return {"quotes": [quote_dict(r, custs.get(r.customer_id, ""), users.get(r.created_by_id, "")) for r in rows]}


@router.post("/quotes")
async def create_quote(body: CreateQuoteBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    cust = await db.get(Customer, body.customer_id)
    if not cust or cust.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy khách hàng trong đơn vị hiện tại")
    joined_text = " ".join([body.title, body.note] + [f"{i.sku} {i.name}" for i in body.items])
    if RESTRICTED.search(normalize(joined_text)):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm và giữ nguyên các bước phê duyệt.")

    if body.idempotency_key:
        existing_req = (await db.execute(select(ServiceRequest).where(
            ServiceRequest.organization_id == sess.org.id,
            ServiceRequest.idempotency_key == body.idempotency_key,
            ServiceRequest.created_by_id == sess.user.id,
        ))).scalar_one_or_none()
        if existing_req:
            existing_q = (await db.execute(select(Quote).where(Quote.request_id == existing_req.id).order_by(Quote.version.desc()))).scalar_one_or_none()
            if existing_q:
                return {"deduplicated": True, "quote": quote_dict(existing_q, cust.name, sess.user.full_name)}

    items, subtotal, vat_total, grand_total = calc_quote_totals(body.items)
    sched = [s.model_dump() for s in body.delivery_schedule]
    n = (await db.execute(select(func.count()).select_from(ServiceRequest).where(
        ServiceRequest.organization_id == sess.org.id, ServiceRequest.app_key == "quote"))).scalar_one()
    code = f"BG-{n + 1:04d}"
    summary_text = f"Báo giá {len(items)} hạng mục cho {cust.name}. Tổng sau VAT: {grand_total:,} đ.".replace(",", ".")
    if body.note.strip():
        summary_text += f" Ghi chú: {body.note.strip()}"
    payload = {
        "text": summary_text, "customer_id": cust.id, "customer_name": cust.name,
        "items": items, "delivery_schedule": sched,
        "subtotal_vnd": subtotal, "vat_total_vnd": vat_total, "total_vnd": grand_total,
    }
    req = ServiceRequest(
        organization_id=sess.org.id, request_code=code, app_key="quote", customer_id=cust.id,
        title=body.title.strip(), payload=payload, status="pending_approval", version=1,
        idempotency_key=body.idempotency_key, created_by_id=sess.user.id, assigned_role="lead",
    )
    db.add(req)
    await db.flush()
    db.add(ApprovalRecord(
        organization_id=sess.org.id, request_id=req.id, version=1, decision="pending",
        payload_snapshot={"title": req.title, "payload": payload},
    ))
    q = Quote(
        organization_id=sess.org.id, customer_id=cust.id, request_id=req.id, quote_code=code,
        title=req.title, version=1, status="pending_approval", items_json=items,
        delivery_schedule_json=sched, subtotal_vnd=subtotal, vat_total_vnd=vat_total,
        grand_total_vnd=grand_total, note=body.note.strip(), created_by_id=sess.user.id,
    )
    db.add(q)
    await db.flush()
    await sync_customer_active_quotes(db, sess.org.id, cust.id)
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="quote.create", resource_type="quote", resource_id=code,
        metadata_json={"customer_id": cust.id, "grand_total_vnd": grand_total, "items": len(items)},
    ))
    await db.commit()
    await nocobase_client.sync_customer(cust)
    await nocobase_client.sync_request(req, sess.user.full_name)
    ap_q = (await db.execute(select(ApprovalRecord).where(ApprovalRecord.request_id == req.id, ApprovalRecord.version == 1))).scalar_one_or_none()
    if ap_q:
        await nocobase_client.sync_approval(ap_q, req.request_code)
    await nocobase_client.sync_quote(q, cust.customer_code, cust.name)
    return {"deduplicated": False, "quote": quote_dict(q, cust.name, sess.user.full_name)}


@router.get("/quotes/{quote_id}/pdf")
async def download_quote_pdf(quote_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    q = await db.get(Quote, quote_id)
    if not q or q.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy báo giá")
    cust = await db.get(Customer, q.customer_id)
    creator = await db.get(User, q.created_by_id)
    cust_data = {"name": cust.name, "customer_code": cust.customer_code, "contact_name": cust.contact_name, "contact_phone": cust.contact_phone} if cust else None
    pdf_bytes = render_quote_pdf(sess.org.name, quote_dict(q, cust.name if cust else "", creator.full_name if creator else ""), cust_data, creator.full_name if creator else "")
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{q.quote_code}-v{q.version}.pdf"'},
    )
