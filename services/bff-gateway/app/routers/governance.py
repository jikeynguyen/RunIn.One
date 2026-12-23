"""COS-BOD Governance: Authority Matrix Guardrails, Decision Log & Executive KPI Control Loop."""

from datetime import datetime, timezone
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session, require_roles
from ..db import get_db
from ..models import (
    AgentProfile, ApprovalRecord, AuditLog, BoardDecision, CalendarEvent,
    Customer, Membership, Organization, Quote, ServiceRequest, User, WorkProject, WorkTask,
)
from ..rag import readable_documents
from ..seed_suite import DEFAULT_AUTHORITY_MATRIX

router = APIRouter()
GOV_ROLES = ("lead", "ceo", "admin")
BOD_WRITE_ROLES = ("ceo", "admin")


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


def build_deterministic_guardrail(text: str, org_settings: dict | None) -> str:
    """Run deterministic Python COS-BOD-03 math/threshold checks for Local LLM grounding."""
    am = _matrix(org_settings)
    low = (text or "").lower()
    checks: list[str] = []

    m_disc = re.search(r"(?:chiết khấu|giam gia|giảm giá|ck)\s*(\d+(?:[.,]\d+)?)\s*%", low)
    if m_disc:
        d_val = _parse_num(m_disc.group(1))
        d_max = float(am["max_discount_pct"])
        if d_val > d_max:
            checks.append(f"- Chiết khấu {d_val:g}% > trần {d_max:g}% => VƯỢT NGƯỠNG, bắt buộc trình BGĐ phê duyệt ngoại lệ (COS-BOD-03).")
        else:
            checks.append(f"- Chiết khấu {d_val:g}% <= trần {d_max:g}% => TRONG HẠN MỨC Trưởng phòng.")

    m_margin = re.search(r"(?:biên|margin|lợi nhuận)\s*(?:gộp|chào giá)?\s*(\d+(?:[.,]\d+)?)\s*%", low)
    if m_margin:
        mg_val = _parse_num(m_margin.group(1))
        mg_min = float(am["min_margin_pct"])
        if mg_val < mg_min:
            checks.append(f"- Biên lợi nhuận {mg_val:g}% < tối thiểu {mg_min:g}% => KHÔNG ĐẠT NGƯỠNG, bắt buộc trình BGĐ phê duyệt ngoại lệ (COS-BOD-03).")
        else:
            checks.append(f"- Biên lợi nhuận {mg_val:g}% >= tối thiểu {mg_min:g}% => ĐẠT NGƯỠNG.")

    amt = None
    m_ty = re.search(r"(\d+(?:[.,]\d+)?)\s*tỷ", low)
    m_tr = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:triệu|tr\b)", low)
    if m_ty:
        amt = _parse_num(m_ty.group(1)) * 1_000_000_000
    elif m_tr:
        amt = _parse_num(m_tr.group(1)) * 1_000_000
    if amt is not None:
        exp_lim = float(am["bod_expense_vnd"])
        bid_lim = float(am["bod_bid_vnd"])
        if amt >= bid_lim:
            checks.append(f"- Giá trị {amt/1e9:,.2f} tỷ >= ngưỡng gói thầu {bid_lim/1e9:,.1f} tỷ => BẮT BUỘC trình BGĐ duyệt Go.")
        elif amt >= exp_lim:
            checks.append(f"- Giá trị {amt/1e6:,.0f} triệu >= hạn mức chi {exp_lim/1e6:,.0f} triệu => BẮT BUỘC trình BGĐ phê duyệt ngoại lệ.")
        else:
            checks.append(f"- Giá trị {amt/1e6:,.0f} triệu < hạn mức BGĐ ({exp_lim/1e6:,.0f} triệu) => Thuộc thẩm quyền Trưởng phòng.")

    if not checks:
        return ""
    return (
        f"KẾT QUẢ KIỂM TRA NGƯỠNG CHÍNH XÁC (Python Rule Engine COS-BOD-03 · SLA {int(am['sla_hours'])}h):\n"
        + "\n".join(checks)
    )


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
        "can_decide_bod": sess.role in BOD_WRITE_ROLES,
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
    if sess.role not in BOD_WRITE_ROLES:
        raise HTTPException(403, "Chỉ Ban Giám đốc (CEO/Admin) mới được ghi nhận hoặc cập nhật Quyết định BGĐ")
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
    if sess.role not in BOD_WRITE_ROLES:
        raise HTTPException(403, "Chỉ Ban Giám đốc (CEO/Admin) mới được ghi nhận hoặc cập nhật Quyết định BGĐ")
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


@router.get("/governance/executive-overview")
async def get_executive_overview(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *GOV_ROLES)
    pack = await get_board_pack(sess, db)
    pending_rows = (
        await db.execute(
            select(ApprovalRecord, ServiceRequest)
            .join(ServiceRequest, ServiceRequest.id == ApprovalRecord.request_id)
            .where(ApprovalRecord.organization_id == sess.org.id, ApprovalRecord.decision == "pending")
            .order_by(ServiceRequest.id.desc())
        )
    ).all()
    pending_approvals = [
        {
            "id": a.id,
            "request_code": r.request_code,
            "app_key": r.app_key,
            "title": r.title,
            "assigned_role": r.assigned_role,
            "exception": (r.payload or {}).get("exception"),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for a, r in pending_rows
    ]
    directives = [
        {
            "id": t.id, "title": t.title, "assignee_name": t.assignee_name,
            "priority": t.priority, "status": t.status, "due_label": t.due_label, "is_goal": t.is_goal,
        }
        for t in (
            await db.execute(
                select(WorkTask).where(WorkTask.organization_id == sess.org.id)
                .order_by(WorkTask.status.asc(), WorkTask.id.desc()).limit(30)
            )
        ).scalars().all()
    ]
    projects = [
        {
            "id": p.id, "code": p.code, "name": p.name, "department": p.department,
            "owner_name": p.owner_name, "status": p.status, "progress_pct": p.progress_pct,
            "deadline": p.deadline, "summary": p.summary,
        }
        for p in (
            await db.execute(select(WorkProject).where(WorkProject.organization_id == sess.org.id).order_by(WorkProject.id))
        ).scalars().all()
    ]
    custs = (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id).order_by(Customer.debt_overdue_vnd.desc()))).scalars().all()
    quotes = (await db.execute(select(Quote).where(Quote.organization_id == sess.org.id).order_by(Quote.id.desc()).limit(20))).scalars().all()
    cust_name = {c.id: c.name for c in custs}
    finance = {
        "total_opportunities_vnd": sum(c.open_opportunities_vnd or 0 for c in custs),
        "total_active_quotes_vnd": sum(c.active_quotes_vnd or 0 for c in custs),
        "total_debt_vnd": sum(c.debt_total_vnd or 0 for c in custs),
        "total_overdue_vnd": sum(c.debt_overdue_vnd or 0 for c in custs),
        "customers": [
            {
                "id": c.id, "customer_code": c.customer_code, "name": c.name,
                "active_quotes_vnd": c.active_quotes_vnd, "debt_total_vnd": c.debt_total_vnd,
                "debt_overdue_vnd": c.debt_overdue_vnd, "misa_vouchers": c.misa_vouchers,
            }
            for c in custs
        ],
        "quotes": [
            {
                "id": q.id, "quote_code": q.quote_code, "title": q.title,
                "customer_name": cust_name.get(q.customer_id, ""),
                "status": q.status, "grand_total_vnd": q.grand_total_vnd,
            }
            for q in quotes
        ],
    }
    risks = []
    for c in custs:
        if (c.debt_overdue_vnd or 0) > 0:
            risks.append({
                "code": f"RSK-DEBT-{c.customer_code}",
                "level": "red",
                "title": f"Công nợ quá hạn {c.name}: {c.debt_overdue_vnd:,.0f} đ".replace(",", "."),
                "owner": "Kế toán trưởng + TP Kinh doanh",
                "rule_ref": "COS-BOD-04 · R02",
            })
    for a in pending_approvals:
        if a["assigned_role"] == "ceo" or a["exception"]:
            risks.append({
                "code": f"RSK-EXC-{a['request_code']}",
                "level": "amber",
                "title": f"Hồ sơ ngoại lệ chờ BGĐ: {a['title']}",
                "owner": "Ban Giám đốc",
                "rule_ref": "COS-BOD-03 · P05",
            })
    meetings = [
        {
            "id": e.id, "title": e.title, "event_date": e.event_date,
            "time_range": e.time_range, "location": e.location,
            "attendees": e.attendees, "project_code": e.project_code,
        }
        for e in (
            await db.execute(select(CalendarEvent).where(CalendarEvent.organization_id == sess.org.id).order_by(CalendarEvent.event_date, CalendarEvent.id))
        ).scalars().all()
    ]
    return {
        **pack,
        "pending_approvals": pending_approvals,
        "directives": directives,
        "projects": projects,
        "finance": finance,
        "risks": risks,
        "meetings": meetings,
    }


@router.get("/governance/department-overview")
async def get_department_overview(dept: str = "", sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    memberships = (
        await db.execute(
            select(User, Membership.role)
            .join(Membership, Membership.user_id == User.id)
            .where(Membership.organization_id == sess.org.id, User.is_active == True)
        )
    ).all()
    agents = (await db.execute(select(AgentProfile).where(AgentProfile.organization_id == sess.org.id, AgentProfile.enabled == True))).scalars().all()
    depts = sorted({u.department for u, _ in memberships if u.department} | {a.department for a in agents if a.department})
    active_dept = dept if dept in depts else (sess.user.department if sess.user.department in depts else (depts[0] if depts else "Kinh doanh"))

    tasks = (await db.execute(select(WorkTask).where(WorkTask.organization_id == sess.org.id).order_by(WorkTask.id.desc()).limit(40))).scalars().all()
    reqs = (await db.execute(select(ServiceRequest).where(ServiceRequest.organization_id == sess.org.id).order_by(ServiceRequest.id.desc()).limit(30))).scalars().all()
    projects = (await db.execute(select(WorkProject).where(WorkProject.organization_id == sess.org.id).order_by(WorkProject.id))).scalars().all()
    decisions = (await db.execute(select(BoardDecision).where(BoardDecision.organization_id == sess.org.id).order_by(BoardDecision.id.desc()).limit(15))).scalars().all()
    docs = await readable_documents(db, sess)

    dept_members = [u for u, _ in memberships if not active_dept or u.department == active_dept]
    workload = []
    for u in (dept_members or [u for u, _ in memberships]):
        open_cnt = sum(1 for t in tasks if t.status != "done" and (t.assignee_user_id == u.id or t.assignee_name == u.full_name))
        done_cnt = sum(1 for t in tasks if t.status == "done" and (t.assignee_user_id == u.id or t.assignee_name == u.full_name))
        workload.append({"name": u.full_name, "title": u.title, "department": u.department, "open_tasks": open_cnt, "done_tasks": done_cnt})

    return {
        "departments": depts or ["Kinh doanh", "Công nghệ", "Kế toán", "Triển khai"],
        "active_department": active_dept,
        "workload": workload,
        "tasks": [{"id": t.id, "title": t.title, "assignee_name": t.assignee_name, "priority": t.priority, "status": t.status, "due_label": t.due_label} for t in tasks],
        "requests": [{"id": r.id, "request_code": r.request_code, "app_key": r.app_key, "title": r.title, "status": r.status, "assigned_role": r.assigned_role} for r in reqs],
        "projects": [{"id": p.id, "code": p.code, "name": p.name, "department": p.department, "owner_name": p.owner_name, "status": p.status, "progress_pct": p.progress_pct, "deadline": p.deadline} for p in projects],
        "decisions": [_dec_dict(d) for d in decisions],
        "knowledge_docs": [{"id": d.id, "title": d.title, "department": getattr(d, "scope", "org"), "version": getattr(d, "effective_version", "v1.0")} for d in docs[:20]],
        "agents": [{"agent_key": a.agent_key, "name": a.name, "department": a.department, "description": a.description} for a in agents],
    }


@router.get("/governance/organization-overview")
async def get_organization_overview(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    members = (
        await db.execute(
            select(User, Membership.role)
            .join(Membership, Membership.user_id == User.id)
            .where(Membership.organization_id == sess.org.id)
            .order_by(User.id)
        )
    ).all()
    agents = (await db.execute(select(AgentProfile).where(AgentProfile.organization_id == sess.org.id).order_by(AgentProfile.id))).scalars().all()
    docs = await readable_documents(db, sess)
    my_orgs = (
        await db.execute(
            select(Organization)
            .join(Membership, Membership.organization_id == Organization.id)
            .where(Membership.user_id == sess.user.id)
        )
    ).scalars().all()

    unit_map: dict[str, dict] = {}
    for u, role in members:
        dept = u.department or "Khối điều hành"
        entry = unit_map.setdefault(dept, {"department": dept, "headcount": 0, "agent_count": 0, "lead_name": ""})
        entry["headcount"] += 1
        if role in ("lead", "ceo") and not entry["lead_name"]:
            entry["lead_name"] = u.full_name
    for a in agents:
        dept = a.department or "Khối điều hành"
        entry = unit_map.setdefault(dept, {"department": dept, "headcount": 0, "agent_count": 0, "lead_name": ""})
        entry["agent_count"] += 1

    return {
        "organization": {"id": sess.org.id, "name": sess.org.name, "org_type": sess.org.org_type, "domain": sess.org.domain},
        "member_orgs": [{"id": o.id, "name": o.name, "org_type": o.org_type, "domain": o.domain} for o in my_orgs],
        "units": list(unit_map.values()),
        "directory": [
            {"id": u.id, "full_name": u.full_name, "email": u.email, "title": u.title, "department": u.department, "role": role, "is_active": u.is_active}
            for u, role in members
        ],
        "authority_matrix": _matrix(sess.org.settings_json),
        "sop_docs_total": len(docs),
        "sop_docs": [{"id": d.id, "title": d.title, "department": getattr(d, "scope", "org"), "version": getattr(d, "effective_version", "v1.0")} for d in docs[:15]],
        "agents": [
            {"agent_key": a.agent_key, "name": a.name, "department": a.department, "description": a.description, "autonomy_current": a.autonomy_current, "enabled": a.enabled}
            for a in agents
        ],
    }
