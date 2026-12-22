from datetime import datetime, timezone
import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..models import ApprovalRecord, Customer, ListeningConversation, Quote, ServiceRequest, User


def _headers() -> dict[str, str]:
    return {"x-runin-service-key": settings.runin_nocobase_key} if settings.runin_nocobase_key else {}


def _parse_dt(val) -> datetime | None:
    if not val:
        return None
    if isinstance(val, datetime):
        return val if val.tzinfo else val.replace(tzinfo=timezone.utc)
    try:
        dt = datetime.fromisoformat(str(val).replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        return None


async def check_health() -> bool:
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            r = await cl.get(settings.nocobase_url.rstrip("/") + "/api/healthz")
            return r.status_code == 200
    except Exception:
        return False


async def get_summary() -> dict:
    try:
        async with httpx.AsyncClient(timeout=4) as cl:
            r = await cl.get(settings.nocobase_url.rstrip("/") + "/api/runinCore/summary", headers=_headers())
            if r.status_code == 200:
                return r.json().get("data", {}).get("counts", {})
    except Exception:
        pass
    return {}


async def list_records(resource: str, org_id: int) -> list[dict]:
    if not settings.runin_nocobase_key:
        return []
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            r = await cl.get(
                f"{settings.nocobase_url.rstrip('/')}/api/runinCore/{resource}",
                params={"organizationId": org_id},
                headers=_headers(),
            )
            if r.status_code == 200:
                return r.json().get("data", [])
    except Exception:
        pass
    return []


async def upsert(resource: str, payload: dict) -> dict | None:
    if not settings.runin_nocobase_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            r = await cl.post(
                f"{settings.nocobase_url.rstrip('/')}/api/runinCore/{resource}/upsert",
                headers=_headers(),
                json=payload,
            )
            if r.status_code == 200:
                return r.json().get("data")
    except Exception:
        return None
    return None


async def delete_record(resource: str, org_id: int, external_id: int) -> None:
    if not settings.runin_nocobase_key:
        return
    try:
        async with httpx.AsyncClient(timeout=4) as cl:
            await cl.delete(
                f"{settings.nocobase_url.rstrip('/')}/api/runinCore/{resource}/{external_id}",
                params={"organizationId": org_id},
                headers=_headers(),
            )
    except Exception:
        pass


async def sync_customer(c: Customer) -> None:
    await upsert("customers", {
        "organizationId": c.organization_id, "externalId": c.id, "customerCode": c.customer_code,
        "name": c.name, "segment": c.segment, "contactName": c.contact_name, "contactPhone": c.contact_phone,
        "openOpportunitiesVnd": c.open_opportunities_vnd, "activeQuotesVnd": c.active_quotes_vnd,
        "debtTotalVnd": c.debt_total_vnd, "debtOverdueVnd": c.debt_overdue_vnd, "status": c.status,
    })


async def sync_quote(q: Quote, customer_code: str = "", customer_name: str = "") -> None:
    await upsert("quotes", {
        "organizationId": q.organization_id, "externalId": q.id, "quoteCode": q.quote_code,
        "customerCode": customer_code, "customerName": customer_name, "title": q.title,
        "version": q.version, "status": q.status, "subtotalVnd": q.subtotal_vnd,
        "vatTotalVnd": q.vat_total_vnd, "grandTotalVnd": q.grand_total_vnd,
        "itemsJson": q.items_json or [], "deliveryScheduleJson": q.delivery_schedule_json or [],
    })


async def sync_request(r: ServiceRequest, created_by: str = "") -> None:
    await upsert("requests", {
        "organizationId": r.organization_id, "externalId": r.id, "requestCode": r.request_code,
        "appKey": r.app_key, "title": r.title, "status": r.status, "version": r.version,
        "createdBy": created_by, "payloadJson": r.payload or {},
    })


async def sync_approval(ap: ApprovalRecord, request_code: str, decided_by: str = "") -> None:
    await upsert("approvals", {
        "organizationId": ap.organization_id, "externalId": ap.id, "requestCode": request_code,
        "version": ap.version, "decision": ap.decision, "comment": ap.comment,
        "decidedBy": decided_by, "snapshotJson": ap.payload_snapshot or {},
    })


async def sync_listening(conv: ListeningConversation, customer_name: str = "") -> None:
    await upsert("listening", {
        "organizationId": conv.organization_id, "externalId": conv.id, "channel": conv.channel,
        "externalThreadId": conv.external_thread_id, "senderName": conv.sender_name,
        "senderPhone": conv.sender_phone, "customerName": customer_name, "intent": conv.intent,
        "status": conv.status, "aiPaused": bool(conv.ai_paused),
        "linkedRequestCode": conv.linked_request_code or "",
    })


async def pull_customers(db: AsyncSession, org_id: int) -> int:
    rows = await list_records("customers", org_id)
    if not rows:
        return 0
    existing = {c.id: c for c in (await db.execute(select(Customer).where(Customer.organization_id == org_id))).scalars()}
    by_code = {c.customer_code: c for c in existing.values()}
    updated = 0
    for row in rows:
        ext_id = int(row.get("externalId") or 0)
        code = str(row.get("customerCode") or "").strip()
        nb_dt = _parse_dt(row.get("updatedAt"))
        c = existing.get(ext_id) or (by_code.get(code) if code else None)
        if c is None:
            if not code or not row.get("name"):
                continue
            c = Customer(
                organization_id=org_id,
                customer_code=code,
                name=str(row.get("name"))[:200],
                segment=str(row.get("segment") or "")[:80],
                contact_name=str(row.get("contactName") or "")[:120],
                contact_phone=str(row.get("contactPhone") or "")[:40],
                open_opportunities_vnd=int(row.get("openOpportunitiesVnd") or 0),
                active_quotes_vnd=int(row.get("activeQuotesVnd") or 0),
                debt_total_vnd=int(row.get("debtTotalVnd") or 0),
                debt_overdue_vnd=int(row.get("debtOverdueVnd") or 0),
                status=str(row.get("status") or "Đang theo dõi")[:32],
                updated_at=nb_dt or datetime.now(timezone.utc),
            )
            db.add(c)
            await db.flush()
            updated += 1
            continue
        local_dt = _parse_dt(c.updated_at)
        if nb_dt and (local_dt is None or (nb_dt - local_dt).total_seconds() > 1.0):
            changed = False
            mapping = [
                ("name", "name", str), ("segment", "segment", str),
                ("contact_name", "contactName", str), ("contact_phone", "contactPhone", str),
                ("open_opportunities_vnd", "openOpportunitiesVnd", int),
                ("debt_total_vnd", "debtTotalVnd", int), ("debt_overdue_vnd", "debtOverdueVnd", int),
                ("status", "status", str),
            ]
            for attr, nb_key, cast in mapping:
                if row.get(nb_key) is not None:
                    val = cast(row[nb_key])
                    if getattr(c, attr) != val:
                        setattr(c, attr, val)
                        changed = True
            if changed:
                c.updated_at = nb_dt
                updated += 1
    if updated:
        await db.commit()
    return updated


async def pull_quotes(db: AsyncSession, org_id: int) -> int:
    rows = await list_records("quotes", org_id)
    if not rows:
        return 0
    existing = {q.id: q for q in (await db.execute(select(Quote).where(Quote.organization_id == org_id))).scalars()}
    updated = 0
    for row in rows:
        ext_id = int(row.get("externalId") or 0)
        q = existing.get(ext_id)
        nb_dt = _parse_dt(row.get("updatedAt"))
        if not q or not nb_dt:
            continue
        local_dt = _parse_dt(q.updated_at)
        if local_dt is None or (nb_dt - local_dt).total_seconds() > 1.0:
            changed = False
            if row.get("title") and q.title != str(row["title"]):
                q.title = str(row["title"])[:300]
                changed = True
            if changed:
                q.updated_at = nb_dt
                updated += 1
    if updated:
        await db.commit()
    return updated


async def sync_two_way(db: AsyncSession, org_id: int) -> dict:
    pulled_c = await pull_customers(db, org_id)
    pulled_q = await pull_quotes(db, org_id)
    custs = (await db.execute(select(Customer).where(Customer.organization_id == org_id))).scalars().all()
    by_cid = {c.id: c for c in custs}
    for c in custs:
        await sync_customer(c)
    quotes = (await db.execute(select(Quote).where(Quote.organization_id == org_id))).scalars().all()
    for q in quotes:
        c = by_cid.get(q.customer_id)
        await sync_quote(q, c.customer_code if c else "", c.name if c else "")
    return {"pulled_customers": pulled_c, "pulled_quotes": pulled_q, "pushed_customers": len(custs), "pushed_quotes": len(quotes)}


async def bootstrap_sync(db: AsyncSession) -> None:
    if not await check_health() or not settings.runin_nocobase_key:
        return
    users = {u.id: u.full_name for u in (await db.execute(select(User))).scalars()}
    custs = {c.id: c for c in (await db.execute(select(Customer))).scalars()}
    reqs = {r.id: r for r in (await db.execute(select(ServiceRequest))).scalars()}

    for c in custs.values():
        await sync_customer(c)
    for r in reqs.values():
        await sync_request(r, users.get(r.created_by_id, ""))
    for ap in (await db.execute(select(ApprovalRecord))).scalars():
        req = reqs.get(ap.request_id)
        await sync_approval(ap, req.request_code if req else "", users.get(ap.decided_by_id, "") if ap.decided_by_id else "")
    for q in (await db.execute(select(Quote))).scalars():
        c = custs.get(q.customer_id)
        await sync_quote(q, c.customer_code if c else "", c.name if c else "")
    for lc in (await db.execute(select(ListeningConversation))).scalars():
        c = custs.get(lc.customer_id) if lc.customer_id else None
        await sync_listening(lc, c.name if c else "")
