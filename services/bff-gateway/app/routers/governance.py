"""COS-BOD Governance: Authority Matrix Guardrails, Decision Log & Executive KPI Control Loop."""

from datetime import datetime, timezone
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session, require_roles
from ..db import get_db
from ..models import ApprovalRecord, AuditLog, BoardDecision, Customer, ServiceRequest, WorkTask
from ..seed_suite import DEFAULT_AUTHORITY_MATRIX

router = APIRouter()
GOV_ROLES = ("lead", "ceo", "admin")


def _matrix(org_settings: dict | None) -> dict:
    saved = ((org_settings or {}).get("security_policy") or {}).get("authority_matrix") or {}
    return {**DEFAULT_AUTHORITY_MATRIX, **saved}


def _parse_num(s: str) -> float:
    return float(s.replace(".", "").replace(",", ".")) if "," in s and "." in s else float(s.replace(",", "."))


def evaluate_exception(app_key: str, text: str, fields: dict | None, org_settings: dict | None) -> dict | None:
    """Evaluate COS-BOD-03 Authority Matrix thresholds on a service request."""
    am = _matrix(org_settings)
    f = fields or {}
    low = (text or "").lower()

    discount_pct = f.get("discount_pct")
    if discount_pct is None:
        m = re.search(r"(?:chiết khấu|giam gia|giảm giá|ck)\s*(\d+(?:[.,]\d+)?)\s*%", low)
        if m:
            discount_pct = _parse_num(m.group(1))

    margin_pct = f.get("margin_pct")
    if margin_pct is None:
        m = re.search(r"(?:biên|margin|lợi nhuận)\s*(?:gộp|chào giá)?\s*(\d+(?:[.,]\d+)?)\s*%", low)
        if m:
            margin_pct = _parse_num(m.group(1))

    amount_vnd = f.get("total_vnd") or f.get("amount_vnd") or f.get("budget_vnd")
    if amount_vnd is None:
        m_ty = re.search(r"(\d+(?:[.,]\d+)?)\s*tỷ", low)
        m_tr = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:triệu|tr\b)", low)
        if m_ty:
            amount_vnd = _parse_num(m_ty.group(1)) * 1_000_000_000
        elif m_tr:
            amount_vnd = _parse_num(m_tr.group(1)) * 1_000_000

    reasons: list[str] = []
    if discount_pct is not None and float(discount_pct) > float(am["max_discount_pct"]):
        reasons.append(f"Chiết khấu {discount_pct}% vượt trần {am['max_discount_pct']}% của TP Kinh doanh")
    if margin_pct is not None and float(margin_pct) < float(am["min_margin_pct"]):
        reasons.append(f"Biên lợi nhuận {margin_pct}% dưới ngưỡng tối thiểu {am['min_margin_pct']}%")
    if amount_vnd is not None:
        amt = float(amount_vnd)
        if app_key in ("purchase", "advance") and amt >= float(am["bod_expense_vnd"]):
            reasons.append(f"Khoản chi {amt/1e6:,.0f} triệu ≥ hạn mức {am['bod_expense_vnd']/1e6:,.0f} triệu phải trình BGĐ")
        if app_key in ("quote", "tender", "contract", "business") and amt >= float(am["bod_bid_vnd"]):
            reasons.append(f"Giá trị gói {amt/1e9:,.1f} tỷ ≥ ngưỡng {am['bod_bid_vnd']/1e9:,.0f} tỷ cần BGĐ duyệt Go")

    if not reasons:
        return None
    return {
        "reasons": reasons,
        "sla_hours": int(am["sla_hours"]),
        "escalated_to": "ceo",
        "rule_ref": "COS-BOD-03 · BOD-PROC-05",
    }


async def next_exception_code(db: AsyncSession, org_id: int) -> str:
    n = (await db.execute(select(func.count()).select_from(ServiceRequest).where(ServiceRequest.organization_id == org_id))).scalar_one()
    yymm = datetime.now(timezone.utc).strftime("%y%m")
    return f"EXC-{yymm}-{n + 1:03d}"


async def next_decision_code(db: AsyncSession, org_id: int) -> str:
    n = (await db.execute(select(func.count()).select_from(BoardDecision).where(BoardDecision.organization_id == org_id))).scalar_one()
    yyyymm = datetime.now(timezone.utc).strftime("%Y%m")
    return f"BOD-DEC-{yyyymm}-{n + 1:02d}"


def _dec_dict(d: BoardDecision) -> dict:
    return {
        "id": d.id,
        "decision_code": d.decision_code,
        "title": d.title,
        "category": d.category,
        "exception_code": d.exception_code,
        "summary": d.summary,
        "owner_name": d.owner_name,
        "due_label": d.due_label,
        "status": d.status,
        "decided_by_name": d.decided_by_name,
        "created_at": d.created_at.isoformat() if d.created_at else None,
    }


@router.get("/governance/board-pack")
async def get_board_pack(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *GOV_ROLES)
    custs = (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id))).scalars().all()
    overdue_sum = sum(c.debt_overdue_vnd or 0 for c in custs)
    overdue_cnt = sum(1 for c in custs if (c.debt_overdue_vnd or 0) > 0)
    active_quotes_sum = sum(c.active_quotes_vnd or 0 for c in custs)

    pending_rows = (
        await db.execute(
            select(ApprovalRecord, ServiceRequest)
            .join(ServiceRequest, ServiceRequest.id == ApprovalRecord.request_id)
            .where(ApprovalRecord.organization_id == sess.org.id, ApprovalRecord.decision == "pending")
        )
    ).all()
    pending_cnt = len(pending_rows)
    exc_cnt = sum(1 for _, r in pending_rows if r.assigned_role == "ceo" or (r.payload or {}).get("exception"))

    decisions = (
        await db.execute(
            select(BoardDecision).where(BoardDecision.organization_id == sess.org.id).order_by(BoardDecision.id.desc()).limit(25)
        )
    ).scalars().all()
    open_decs = sum(1 for d in decisions if d.status != "done")
    open_high_tasks = (
        await db.execute(
            select(func.count()).select_from(WorkTask).where(
                WorkTask.organization_id == sess.org.id, WorkTask.status != "done", WorkTask.priority == "high"
            )
        )
    ).scalar_one()

    kpis = [
        {
            "code": "BOD-KPI-05",
            "name": "Công nợ quá hạn & Thu hồi (R02)",
            "value_label": f"{overdue_sum:,.0f} đ".replace(",", ".") + f" ({overdue_cnt} KH)",
            "status": "red" if overdue_sum > 0 else "green",
            "owner": "Kế toán trưởng + TP Kinh doanh",
            "rule_code": "R02",
            "trigger_action": "Đối soát chứng từ & nhắc thu công nợ quá hạn trong 48h (R02)",
        },
        {
            "code": "BOD-KPI-15",
            "name": "Hồ sơ ngoại lệ & Chờ duyệt (P05)",
            "value_label": f"{exc_cnt} ngoại lệ BGĐ / {pending_cnt} chờ duyệt",
            "status": "red" if exc_cnt > 0 else ("amber" if pending_cnt > 0 else "green"),
            "owner": "Ban Giám đốc · PMO",
            "rule_code": "P05",
            "trigger_action": "Phê duyệt hồ sơ vượt ngưỡng trong SLA 48h (khẩn 4h) — P05",
        },
        {
            "code": "BOD-KPI-18",
            "name": "Kỷ luật thực thi Quyết định BGĐ (P02)",
            "value_label": f"{open_decs} quyết định mở · {open_high_tasks} việc gấp",
            "status": "amber" if (open_decs > 0 or open_high_tasks > 0) else "green",
            "owner": "PMO · Trưởng phòng",
            "rule_code": "P02",
            "trigger_action": "Cập nhật tiến độ Decision Log trước kỳ họp tuần (No Data, No Meeting)",
        },
        {
            "code": "BOD-KPI-01",
            "name": "Giá trị báo giá đang mở (Pipeline)",
            "value_label": f"{active_quotes_sum:,.0f} đ".replace(",", "."),
            "status": "green" if active_quotes_sum > 0 else "amber",
            "owner": "TP Kinh doanh",
            "rule_code": "BOD-KPI-01",
            "trigger_action": "Rà soát chốt báo giá mở, đảm bảo biên chào giá ≥ 15% (BOD-KPI-01)",
        },
    ]
    return {
        "kpis": kpis,
        "decisions": [_dec_dict(d) for d in decisions],
        "authority_matrix": _matrix(sess.org.settings_json),
        "cutoff_note": "Chốt số liệu tháng trước ngày 05 · No Data, No Meeting (COS-BOD-01)",
    }


@router.get("/governance/decisions")
async def list_decisions(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *GOV_ROLES)
    rows = (
        await db.execute(select(BoardDecision).where(BoardDecision.organization_id == sess.org.id).order_by(BoardDecision.id.desc()))
    ).scalars().all()
    return {"decisions": [_dec_dict(d) for d in rows]}


class DecisionCreate(BaseModel):
    title: str = Field(min_length=3, max_length=260)
    category: str = "Chiến lược"
    summary: str = ""
    owner_name: str = ""
    due_label: str = "Trong 48 giờ"


@router.post("/governance/decisions")
async def create_decision(body: DecisionCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *GOV_ROLES)
    code = await next_decision_code(db, sess.org.id)
    d = BoardDecision(
        organization_id=sess.org.id,
        decision_code=code,
        title=body.title.strip(),
        category=body.category.strip() or "Chiến lược",
        summary=body.summary.strip(),
        owner_name=body.owner_name.strip() or sess.user.full_name,
        due_label=body.due_label.strip() or "Trong 48 giờ",
        status="open",
        decided_by_name=sess.user.full_name,
    )
    db.add(d)
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="governance.decision_created", resource_type="board_decision", resource_id=code,
    ))
    await db.commit()
    await db.refresh(d)
    return {"decision": _dec_dict(d)}


class DecisionPatch(BaseModel):
    status: str | None = None
    owner_name: str | None = None
    due_label: str | None = None


@router.patch("/governance/decisions/{decision_id}")
async def update_decision(decision_id: int, body: DecisionPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *GOV_ROLES)
    d = (
        await db.execute(select(BoardDecision).where(BoardDecision.id == decision_id, BoardDecision.organization_id == sess.org.id))
    ).scalar_one_or_none()
    if not d:
        raise HTTPException(404, "Không tìm thấy quyết định điều hành")
    if body.status in ("open", "in_progress", "done"):
        d.status = body.status
    if body.owner_name is not None:
        d.owner_name = body.owner_name[:120]
    if body.due_label is not None:
        d.due_label = body.due_label[:64]
    await db.commit()
    return {"ok": True, "decision": _dec_dict(d)}
