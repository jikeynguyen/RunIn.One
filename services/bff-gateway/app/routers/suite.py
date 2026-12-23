import re
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..agent_orchestrator import (
    orchestrate_inbox_summary, orchestrate_inbox_triage_task,
    orchestrate_routine, orchestrate_workflow,
)
from ..auth import Session, get_session, require_roles
from ..clients import agenticos as agenticos_client
from ..clients import nocobase as nocobase_client
from ..config import settings
from ..db import get_db
from ..models import (
    AgentProfile, AgentSkill, ApprovalRecord, AuditLog, AutomationRoutine,
    AutomationWorkflow, CalendarEvent, CaseAction, CaseEvent, Customer, Document, InboxMessage,
    LearningModule, LearningProgress, ListeningConversation, Quote, ServiceRequest,
    UserNavPreference, WatchNotice, WorkCase, WorkProject, WorkTask,
)
from ..rag import readable_documents
from ..seed_suite import DEFAULT_AUTHORITY_MATRIX, DEFAULT_CONNECTIONS, DEFAULT_POLICY
from .governance import evaluate_exception
from .listening import ingest_channel_message
from .workspace import RequestBody, create_request, normalize

router = APIRouter()
ADMIN_OR_LEAD = ("lead", "ceo", "admin")

ROLE_DEFAULT_PINS = {
    "staff": ["approvals", "customers"],
    "lead": ["approvals", "monitoring", "tables"],
    "ceo": ["monitoring", "approvals", "tables"],
    "admin": ["monitoring", "connections", "security"],
}

MARKETPLACE_TEMPLATES = [
    {"key": "hr_policy", "name": "Trợ lý Nhân sự & Nội quy", "department": "Nhân sự", "category": "Nội bộ",
     "description": "Giải đáp quy chế công tác phí, nghỉ phép, bảo hiểm và hướng dẫn nhân sự mới có trích dẫn.",
     "system_prompt": "Bạn là trợ lý Nhân sự của tổ chức. Luôn trả lời theo quy chế hiện hành và trích dẫn đúng Điều/Mục.", "autonomy": "B"},
    {"key": "legal_contract", "name": "Rà soát Hợp đồng & Pháp lý", "department": "Pháp chế", "category": "Rủi ro",
     "description": "Kiểm tra điều khoản phạt, tiến độ thanh toán, bảo hành và cảnh báo điểm bất lợi trước khi trình ký.",
     "system_prompt": "Bạn là trợ lý Pháp chế. Nêu rõ điều khoản rủi ro, thiếu minh chứng và đề xuất chỉnh sửa để con người duyệt.", "autonomy": "A"},
    {"key": "public_one_stop", "name": "Trợ lý Một cửa Hành chính công", "department": "Hành chính công", "category": "Công vụ",
     "description": "Hướng dẫn thành phần hồ sơ, lệ phí, thời hạn giải quyết và mẫu tờ khai cho công dân.",
     "system_prompt": "Bạn là trợ lý Hành chính công. Hướng dẫn rõ ràng, đúng quy định, không suy đoán thủ tục.", "autonomy": "B"},
    {"key": "cskh_upsell", "name": "Chăm sóc Khách hàng sau bán", "department": "Kinh doanh", "category": "CSKH",
     "description": "Nhắc lịch bảo trì, gia hạn hợp đồng và tổng hợp phản hồi khách hàng từ Zalo OA / Email.",
     "system_prompt": "Bạn là trợ lý CSKH sau bán. Mọi tin nhắn gửi khách hàng đều phải qua bước duyệt.", "autonomy": "B"},
]


def _iso(dt):
    return dt.isoformat() if dt else None


def _log(db: AsyncSession, sess: Session, action: str, rtype: str = "", rid: str = "", meta: dict | None = None):
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action=action, resource_type=rtype, resource_id=rid, metadata_json=meta or {},
    ))


# ---------------------------------------------------------------- nav preferences
class NavPrefUpdate(BaseModel):
    pins: list[str] = Field(default_factory=list)
    hidden: list[str] = Field(default_factory=list)
    closed_groups: list[str] = Field(default_factory=list)
    pinned_agents: list[str] = Field(default_factory=list)


@router.get("/nav-preferences")
async def get_nav_preferences(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    row = (await db.execute(select(UserNavPreference).where(
        UserNavPreference.organization_id == sess.org.id, UserNavPreference.user_id == sess.user.id
    ))).scalar_one_or_none()
    if not row:
        return {"pins": ROLE_DEFAULT_PINS.get(sess.role, []), "hidden": [], "closed_groups": [], "pinned_agents": ["sales_zalo"]}
    return {"pins": row.pins_json or [], "hidden": row.hidden_json or [],
            "closed_groups": row.closed_groups_json or [], "pinned_agents": row.pinned_agents_json or []}


@router.put("/nav-preferences")
async def save_nav_preferences(body: NavPrefUpdate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    row = (await db.execute(select(UserNavPreference).where(
        UserNavPreference.organization_id == sess.org.id, UserNavPreference.user_id == sess.user.id
    ))).scalar_one_or_none()
    if not row:
        row = UserNavPreference(organization_id=sess.org.id, user_id=sess.user.id)
        db.add(row)
    row.pins_json = list(dict.fromkeys(body.pins))[:12]
    row.hidden_json = list(dict.fromkeys(body.hidden))[:24]
    row.closed_groups_json = list(dict.fromkeys(body.closed_groups))[:10]
    row.pinned_agents_json = list(dict.fromkeys(body.pinned_agents))[:12]
    await db.commit()
    return {"pins": row.pins_json, "hidden": row.hidden_json,
            "closed_groups": row.closed_groups_json, "pinned_agents": row.pinned_agents_json}


# ---------------------------------------------------------------- inbox
class InboxCreate(BaseModel):
    source: str = "internal"
    sender_name: str = ""
    subject: str = Field(min_length=2, max_length=300)
    body: str = Field(min_length=2, max_length=4000)
    linked_project: str = ""
    auto_trigger: bool = True


_EVENT_TRIGGER_KEYWORDS = (
    "bao gia", "chiet khau", "tam ung", "lich hop", "hop ",
    "phe duyet", "khan", "gap", "khieu nai", "hop dong", "ton kho",
)


class InboxPatch(BaseModel):
    is_unread: bool | None = None
    is_pinned: bool | None = None


@router.get("/inbox")
async def list_inbox(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(InboxMessage).where(InboxMessage.organization_id == sess.org.id)
                             .order_by(InboxMessage.is_pinned.desc(), InboxMessage.id.desc()))).scalars().all()
    return {"messages": [
        {"id": m.id, "source": m.source, "sender_name": m.sender_name, "sender_title": m.sender_title,
         "subject": m.subject, "body": m.body, "is_unread": m.is_unread, "is_pinned": m.is_pinned,
         "linked_project": m.linked_project, "created_at": _iso(m.created_at)} for m in rows
    ]}


@router.post("/inbox")
async def create_inbox(body: InboxCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = InboxMessage(
        organization_id=sess.org.id, source=body.source,
        sender_name=body.sender_name.strip() or sess.user.full_name,
        sender_title=sess.user.title, subject=body.subject.strip(),
        body=body.body.strip(), is_unread=True, linked_project=body.linked_project.strip(),
    )
    db.add(m)
    await db.flush()

    auto_case_payload = None
    norm_txt = normalize(f"{m.subject} {m.body}")
    if body.auto_trigger and any(k in norm_txt for k in _EVENT_TRIGGER_KEYWORDS):
        from .cases import analyze_and_build_case
        src_ch = "gmail" if m.source == "mail" else m.source
        case = await analyze_and_build_case(
            db, sess,
            source_channel=src_ch,
            external_thread_id=f"inbox:{m.id}",
            sender_name=m.sender_name,
            subject=m.subject,
            body=m.body,
        )
        act_cnt = (
            await db.execute(
                select(func.count()).select_from(CaseAction).where(CaseAction.case_id == case.id)
            )
        ).scalar_one()
        auto_case_payload = {
            "id": case.id,
            "case_code": case.case_code,
            "risk_level": case.risk_level,
            "actions_count": act_cnt,
        }

    await db.commit()
    await db.refresh(m)
    return {"id": m.id, "subject": m.subject, "auto_case": auto_case_payload}


@router.patch("/inbox/{msg_id}")
async def patch_inbox(msg_id: int, body: InboxPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(InboxMessage).where(InboxMessage.id == msg_id, InboxMessage.organization_id == sess.org.id))).scalar_one_or_none()
    if not m:
        raise HTTPException(404, "Không tìm thấy thư")
    if body.is_unread is not None:
        m.is_unread = body.is_unread
    if body.is_pinned is not None:
        m.is_pinned = body.is_pinned
    await db.commit()
    return {"ok": True, "is_unread": m.is_unread, "is_pinned": m.is_pinned}


@router.post("/inbox/{msg_id}/summarize")
async def summarize_inbox(msg_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(InboxMessage).where(InboxMessage.id == msg_id, InboxMessage.organization_id == sess.org.id))).scalar_one_or_none()
    if not m:
        raise HTTPException(404, "Không tìm thấy thư")
    exc = evaluate_exception("quote", f"{m.subject}\n{m.body}", None, sess.org.settings_json)
    exc_note = f"{exc['rule_ref']}: {'; '.join(exc['reasons'])}" if exc else ""
    ai_sum = await orchestrate_inbox_summary(db, sess, m, exc_note)
    if ai_sum and ai_sum.get("summary"):
        return {
            "summary": str(ai_sum["summary"]),
            "suggested_action": str(ai_sum.get("suggested_action") or "Xử lý qua WorkCase để tách việc & kiểm soát 4 tầng."),
        }
    lines = [ln.strip() for ln in (m.body or "").splitlines() if ln.strip()]
    preview = " · ".join(lines[:4])[:420] if lines else (m.body or "")[:300]
    summary = f"Người gửi {m.sender_name} ({m.sender_title or m.source}): {preview}"
    if m.linked_project:
        summary += f" [Dự án: {m.linked_project}]"
    if exc:
        action = f"Cảnh báo {exc['rule_ref']}: {'; '.join(exc['reasons'])}. Nên bấm 'Tạo phiếu duyệt' để trình CEO."
    else:
        action = "Bấm 'Đẩy sang Listening' để AI soạn trả lời hoặc 'Tạo công việc' / 'Tạo phiếu duyệt' xử lý ngay."
    return {"summary": summary, "suggested_action": action}


@router.post("/inbox/{msg_id}/to-listening")
async def inbox_to_listening(msg_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(InboxMessage).where(InboxMessage.id == msg_id, InboxMessage.organization_id == sess.org.id))).scalar_one_or_none()
    if not m:
        raise HTTPException(404, "Không tìm thấy thư")
    channel = "gmail" if m.source == "mail" else ("telegram_personal" if m.source == "telegram" else "zalo_oa")
    res = await ingest_channel_message(
        db, sess,
        channel=channel,
        external_thread_id=f"inbox:{m.id}",
        sender_name=m.sender_name,
        sender_phone="",
        text=f"[{m.subject}]\n\n{m.body}"[:2000],
        external_message_id=f"inbox:{m.id}",
    )
    return {"ok": True, **res}


@router.post("/inbox/{msg_id}/create-task")
async def inbox_create_task(msg_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(InboxMessage).where(InboxMessage.id == msg_id, InboxMessage.organization_id == sess.org.id))).scalar_one_or_none()
    if not m:
        raise HTTPException(404, "Không tìm thấy thư")
    norm_txt = normalize(f"{m.subject} {m.body}")
    prio = "high" if any(k in norm_txt for k in ("khan", "gap", "ngay", "qua han", "chot")) else "medium"
    title = f"[{m.source.upper()}] {m.subject[:120]}"
    triage = await orchestrate_inbox_triage_task(db, sess, m)
    if triage and triage.get("title"):
        title = f"[{m.source.upper()}] {str(triage['title']).strip()[:120]}"
        if triage.get("priority") in ("high", "medium", "low"):
            prio = triage["priority"]
    t = WorkTask(
        organization_id=sess.org.id,
        title=title,
        assignee_name=sess.user.full_name,
        due_label="Trong 48 giờ",
        priority=prio,
        status="todo",
    )
    db.add(t)
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="inbox.task_created", resource_type="work_task", resource_id=str(m.id),
    ))
    await db.commit()
    await db.refresh(t)
    return {"ok": True, "task": {"id": t.id, "title": t.title, "priority": t.priority, "status": t.status}}


@router.post("/inbox/{msg_id}/create-request")
async def inbox_create_request(msg_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(InboxMessage).where(InboxMessage.id == msg_id, InboxMessage.organization_id == sess.org.id))).scalar_one_or_none()
    if not m:
        raise HTTPException(404, "Không tìm thấy thư")
    norm_txt = normalize(f"{m.subject} {m.body}")
    if "tam ung" in norm_txt:
        app_key = "advance"
    elif "mua sam" in norm_txt or "dat hang" in norm_txt:
        app_key = "purchase"
    elif "bao gia" in norm_txt or "chiet khau" in norm_txt:
        app_key = "quote"
    else:
        app_key = "it"
    out = await create_request(app_key, RequestBody(
        title=m.subject[:120],
        text=f"{m.subject}\n{m.body}"[:2000],
        fields={"inbox_message_id": m.id, "sender": m.sender_name, "linked_project": m.linked_project},
        idempotency_key=f"inbox-req-{m.id}",
    ), sess, db)
    return {"ok": True, "request": out["request"]}


# ---------------------------------------------------------------- projects
class ProjectCreate(BaseModel):
    code: str = Field(min_length=2, max_length=32)
    name: str = Field(min_length=2, max_length=200)
    department: str = ""
    deadline: str = ""
    summary: str = ""


class ProjectPatch(BaseModel):
    status: str | None = None
    progress_pct: int | None = None
    is_pinned: bool | None = None


@router.get("/projects")
async def list_projects(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(WorkProject).where(WorkProject.organization_id == sess.org.id)
                             .order_by(WorkProject.is_pinned.desc(), WorkProject.id.desc()))).scalars().all()
    return {"projects": [
        {"id": p.id, "code": p.code, "name": p.name, "department": p.department, "owner_name": p.owner_name,
         "status": p.status, "progress_pct": p.progress_pct, "deadline": p.deadline, "summary": p.summary,
         "is_pinned": p.is_pinned, "created_at": _iso(p.created_at)} for p in rows
    ]}


@router.post("/projects")
async def create_project(body: ProjectCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    code = re.sub(r"[^A-Za-z0-9_-]", "", body.code.upper())[:32] or "PRJ-NEW"
    p = WorkProject(organization_id=sess.org.id, code=code, name=body.name.strip(),
                    department=body.department.strip() or sess.user.department,
                    owner_name=sess.user.full_name, deadline=body.deadline.strip(),
                    summary=body.summary.strip(), progress_pct=10)
    db.add(p)
    _log(db, sess, "project.created", "project", code, {"name": p.name})
    await db.commit()
    await db.refresh(p)
    return {"id": p.id, "code": p.code, "name": p.name}


@router.patch("/projects/{proj_id}")
async def patch_project(proj_id: int, body: ProjectPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    p = (await db.execute(select(WorkProject).where(WorkProject.id == proj_id, WorkProject.organization_id == sess.org.id))).scalar_one_or_none()
    if not p:
        raise HTTPException(404, "Không tìm thấy dự án")
    if body.status in ("active", "review", "done"):
        p.status = body.status
    if body.progress_pct is not None:
        p.progress_pct = max(0, min(100, body.progress_pct))
    if body.is_pinned is not None:
        p.is_pinned = body.is_pinned
    await db.commit()
    return {"ok": True, "is_pinned": p.is_pinned, "progress_pct": p.progress_pct, "status": p.status}


# ---------------------------------------------------------------- tasks & goals
class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=300)
    detail: str = ""
    project_id: int | None = None
    assignee_name: str = ""
    priority: str = "medium"
    due_label: str = ""
    is_goal: bool = False


class TaskPatch(BaseModel):
    status: str | None = None
    priority: str | None = None
    due_label: str | None = None


@router.get("/tasks")
async def list_tasks(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(WorkTask).where(WorkTask.organization_id == sess.org.id)
                             .order_by(WorkTask.id.desc()))).scalars().all()
    return {"tasks": [
        {"id": t.id, "project_id": t.project_id, "title": t.title, "detail": t.detail,
         "assignee_name": t.assignee_name, "priority": t.priority, "status": t.status,
         "due_label": t.due_label, "is_goal": t.is_goal, "created_at": _iso(t.created_at)} for t in rows
    ]}


@router.post("/tasks")
async def create_task(body: TaskCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    if body.is_goal and sess.role == "staff":
        raise HTTPException(403, "Chỉ Trưởng phòng, Ban Giám đốc hoặc Quản trị mới được giao mục tiêu")
    t = WorkTask(
        organization_id=sess.org.id, project_id=body.project_id, title=body.title.strip(),
        detail=body.detail.strip(), assignee_name=body.assignee_name.strip() or sess.user.full_name,
        priority=body.priority if body.priority in ("high", "medium", "low") else "medium",
        status="todo", due_label=body.due_label.strip() or "Trong tuần",
        is_goal=body.is_goal, created_by_id=sess.user.id,
    )
    db.add(t)
    _log(db, sess, "task.created", "task", body.title[:48], {"is_goal": body.is_goal})
    await db.commit()
    await db.refresh(t)
    return {"id": t.id, "title": t.title}


@router.patch("/tasks/{task_id}")
async def patch_task(task_id: int, body: TaskPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    t = (await db.execute(select(WorkTask).where(WorkTask.id == task_id, WorkTask.organization_id == sess.org.id))).scalar_one_or_none()
    if not t:
        raise HTTPException(404, "Không tìm thấy công việc")
    if body.status in ("todo", "doing", "done"):
        t.status = body.status
    if body.priority in ("high", "medium", "low"):
        t.priority = body.priority
    if body.due_label is not None:
        t.due_label = body.due_label[:64]
    if t.status == "done":
        linked_acts = (await db.execute(select(CaseAction).where(CaseAction.linked_task_id == t.id))).scalars().all()
        for act in linked_acts:
            if act.status != "done":
                act.status = "done"
                db.add(CaseEvent(
                    organization_id=sess.org.id, case_id=act.case_id, actor_name=sess.user.full_name,
                    event_type="action.task_done", summary=f"Hoàn thành việc con: {t.title[:100]}",
                ))
                all_acts = (await db.execute(select(CaseAction).where(CaseAction.case_id == act.case_id))).scalars().all()
                if all(a.status in ("done", "rejected") for a in all_acts):
                    wc = await db.get(WorkCase, act.case_id)
                    if wc and wc.stage != "done":
                        wc.stage = "done"
                        db.add(CaseEvent(
                            organization_id=sess.org.id, case_id=wc.id, actor_name="Hệ thống",
                            event_type="case.closed", summary="Đóng vòng hồ sơ hoàn tất 100%",
                        ))
    await db.commit()
    return {"ok": True, "status": t.status}


# ---------------------------------------------------------------- calendar
class CalendarCreate(BaseModel):
    title: str = Field(min_length=2, max_length=240)
    event_date: str = Field(min_length=2, max_length=24)
    time_range: str = Field(min_length=2, max_length=48)
    location: str = ""
    attendees: list[str] = Field(default_factory=list)
    project_code: str = ""
    note: str = ""


@router.get("/calendar")
async def list_calendar(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(CalendarEvent).where(CalendarEvent.organization_id == sess.org.id)
                             .order_by(CalendarEvent.id.desc()))).scalars().all()
    return {"events": [
        {"id": e.id, "title": e.title, "event_date": e.event_date, "time_range": e.time_range,
         "location": e.location, "attendees": e.attendees or [], "project_code": e.project_code,
         "note": e.note} for e in rows
    ]}


@router.post("/calendar")
async def create_calendar(body: CalendarCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    e = CalendarEvent(
        organization_id=sess.org.id, title=body.title.strip(), event_date=body.event_date.strip(),
        time_range=body.time_range.strip(), location=body.location.strip(),
        attendees=body.attendees or [sess.user.full_name], project_code=body.project_code.strip(),
        note=body.note.strip(), created_by_id=sess.user.id,
    )
    db.add(e)
    await db.commit()
    await db.refresh(e)
    return {"id": e.id, "title": e.title}


@router.delete("/calendar/{event_id}")
async def delete_calendar(event_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    e = (await db.execute(select(CalendarEvent).where(CalendarEvent.id == event_id, CalendarEvent.organization_id == sess.org.id))).scalar_one_or_none()
    if not e:
        raise HTTPException(404, "Không tìm thấy lịch")
    await db.delete(e)
    await db.commit()
    return {"ok": True}


# ---------------------------------------------------------------- nocobase tables
@router.get("/tables/{resource}")
async def get_table_records(resource: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    if resource not in ("customers", "quotes", "requests", "approvals", "listening"):
        raise HTTPException(400, "Bảng dữ liệu không hợp lệ")
    nb_rows = await nocobase_client.list_records(resource, sess.org.id)
    source = "nocobase" if nb_rows else "postgres"
    rows: list[dict] = nb_rows

    if not rows:
        if resource == "customers":
            items = (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id).order_by(Customer.id))).scalars().all()
            rows = [{"customerCode": c.customer_code, "name": c.name, "segment": c.segment, "contactName": c.contact_name,
                     "openOpportunitiesVnd": c.open_opportunities_vnd, "activeQuotesVnd": c.active_quotes_vnd,
                     "debtTotalVnd": c.debt_total_vnd, "status": c.status} for c in items]
        elif resource == "quotes":
            items = (await db.execute(select(Quote).where(Quote.organization_id == sess.org.id).order_by(Quote.id.desc()))).scalars().all()
            rows = [{"quoteCode": q.quote_code, "title": q.title, "version": q.version, "status": q.status,
                     "subtotalVnd": q.subtotal_vnd, "vatTotalVnd": q.vat_total_vnd, "grandTotalVnd": q.grand_total_vnd} for q in items]
        elif resource == "requests":
            items = (await db.execute(select(ServiceRequest).where(ServiceRequest.organization_id == sess.org.id).order_by(ServiceRequest.id.desc()))).scalars().all()
            rows = [{"requestCode": r.request_code, "appKey": r.app_key, "title": r.title, "status": r.status, "version": r.version} for r in items]
        elif resource == "approvals":
            items = (await db.execute(select(ApprovalRecord).where(ApprovalRecord.organization_id == sess.org.id).order_by(ApprovalRecord.id.desc()))).scalars().all()
            rows = [{"id": a.id, "requestId": a.request_id, "version": a.version, "decision": a.decision, "comment": a.comment} for a in items]
        elif resource == "listening":
            items = (await db.execute(select(ListeningConversation).where(ListeningConversation.organization_id == sess.org.id).order_by(ListeningConversation.id.desc()))).scalars().all()
            rows = [{"channel": l.channel, "senderName": l.sender_name, "intent": l.intent, "status": l.status, "aiPaused": l.ai_paused} for l in items]

    if resource == "customers" and sess.role == "staff":
        for r in rows:
            r.pop("debtTotalVnd", None)
            r.pop("debtOverdueVnd", None)
            r["debtPolicy"] = "Ẩn theo phân quyền"

    return {"resource": resource, "source": source, "rows": rows, "total": len(rows), "nocobase_url": settings.nocobase_public_url}


# ---------------------------------------------------------------- docs & watch & learning
@router.get("/docs")
async def list_docs_hub(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    docs = await readable_documents(db, sess.org.id, sess.user.id, sess.role)
    reqs = (await db.execute(select(ServiceRequest).where(
        ServiceRequest.organization_id == sess.org.id, ServiceRequest.status.in_(["submitted", "approved"])
    ).order_by(ServiceRequest.id.desc()).limit(20))).scalars().all()
    quotes = (await db.execute(select(Quote).where(Quote.organization_id == sess.org.id).order_by(Quote.id.desc()).limit(20))).scalars().all()
    return {
        "documents": [{"id": d.id, "title": d.title, "issuer": d.issuer, "version": d.version,
                       "effective_date": d.effective_date, "security_level": d.security_level} for d in docs],
        "records": [{"code": r.request_code, "title": r.title, "kind": r.app_key, "status": r.status, "version": r.version} for r in reqs],
        "quotes": [{"id": q.id, "quote_code": q.quote_code, "title": q.title, "grand_total_vnd": q.grand_total_vnd, "status": q.status} for q in quotes],
    }


class WatchCreate(BaseModel):
    code: str = Field(min_length=2, max_length=48)
    title: str = Field(min_length=2, max_length=300)
    issuer: str = ""
    category: str = "Quy định"
    effective_date: str = ""
    impact_summary: str = ""


class WatchPatch(BaseModel):
    status: str


@router.get("/watch")
async def list_watch(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(WatchNotice).where(WatchNotice.organization_id == sess.org.id).order_by(WatchNotice.id.desc()))).scalars().all()
    return {"notices": [
        {"id": w.id, "code": w.code, "title": w.title, "issuer": w.issuer, "category": w.category,
         "effective_date": w.effective_date, "impact_summary": w.impact_summary, "status": w.status,
         "document_id": w.document_id} for w in rows
    ]}


@router.post("/watch")
async def create_watch(body: WatchCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    w = WatchNotice(
        organization_id=sess.org.id, code=body.code.strip().upper(), title=body.title.strip(),
        issuer=body.issuer.strip() or sess.user.department, category=body.category.strip(),
        effective_date=body.effective_date.strip() or "Hiệu lực ngay", impact_summary=body.impact_summary.strip(),
    )
    db.add(w)
    await db.commit()
    await db.refresh(w)
    return {"id": w.id, "code": w.code}


@router.patch("/watch/{notice_id}")
async def patch_watch(notice_id: int, body: WatchPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    if body.status not in ("new", "reviewed", "archived"):
        raise HTTPException(400, "Trạng thái không hợp lệ")
    w = (await db.execute(select(WatchNotice).where(WatchNotice.id == notice_id, WatchNotice.organization_id == sess.org.id))).scalar_one_or_none()
    if not w:
        raise HTTPException(404, "Không tìm thấy văn bản")
    w.status = body.status
    await db.commit()
    return {"ok": True, "status": w.status}


class QuizSubmit(BaseModel):
    answers: list[int]


@router.get("/learning")
async def list_learning(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    mods = (await db.execute(select(LearningModule).where(LearningModule.organization_id == sess.org.id).order_by(LearningModule.id))).scalars().all()
    progs = {p.module_id: p for p in (await db.execute(select(LearningProgress).where(
        LearningProgress.organization_id == sess.org.id, LearningProgress.user_id == sess.user.id
    ))).scalars()}
    return {"modules": [
        {"id": m.id, "document_id": m.document_id, "title": m.title, "issuer": m.issuer,
         "duration_min": m.duration_min, "summary": m.summary,
         "questions": [{"q": q["q"], "options": q["options"]} for q in (m.quiz_json or [])],
         "status": progs[m.id].status if m.id in progs else "pending",
         "score": progs[m.id].score if m.id in progs else None} for m in mods
    ]}


@router.post("/learning/{mod_id}/submit")
async def submit_learning(mod_id: int, body: QuizSubmit, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(LearningModule).where(LearningModule.id == mod_id, LearningModule.organization_id == sess.org.id))).scalar_one_or_none()
    if not m:
        raise HTTPException(404, "Không tìm thấy bài học")
    quiz = m.quiz_json or []
    correct = sum(1 for i, q in enumerate(quiz) if i < len(body.answers) and body.answers[i] == q.get("answer"))
    score = round(100 * correct / len(quiz)) if quiz else 100
    status = "passed" if score >= 50 else "pending"
    prog = (await db.execute(select(LearningProgress).where(
        LearningProgress.organization_id == sess.org.id, LearningProgress.module_id == m.id, LearningProgress.user_id == sess.user.id
    ))).scalar_one_or_none()
    if not prog:
        prog = LearningProgress(organization_id=sess.org.id, module_id=m.id, user_id=sess.user.id)
        db.add(prog)
    prog.score = score
    prog.status = status
    prog.completed_at = datetime.now(timezone.utc)
    _log(db, sess, "learning.submitted", "learning", str(m.id), {"score": score, "status": status})
    await db.commit()
    return {"score": score, "correct": correct, "total": len(quiz), "status": status}


# ---------------------------------------------------------------- workflows, routines, skills, library
class WorkflowCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    trigger_label: str = "Thủ công"
    steps: list[str] = Field(default_factory=list)
    requires_approval: bool = True
    agent_key: str = "sales_zalo"


class EnabledPatch(BaseModel):
    enabled: bool


@router.get("/workflows")
async def list_workflows(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AutomationWorkflow).where(AutomationWorkflow.organization_id == sess.org.id).order_by(AutomationWorkflow.id))).scalars().all()
    return {"workflows": [
        {"id": w.id, "name": w.name, "trigger_label": w.trigger_label, "steps": w.steps_json or [],
         "requires_approval": w.requires_approval, "agent_key": w.agent_key, "enabled": w.enabled,
         "run_count": w.run_count, "last_run_at": _iso(w.last_run_at)} for w in rows
    ]}


@router.post("/workflows")
async def create_workflow(body: WorkflowCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    w = AutomationWorkflow(
        organization_id=sess.org.id, name=body.name.strip(), trigger_label=body.trigger_label.strip(),
        steps_json=[s.strip() for s in body.steps if s.strip()] or ["Tiếp nhận", "Xử lý", "Chờ duyệt"],
        requires_approval=body.requires_approval, agent_key=body.agent_key, created_by_id=sess.user.id,
    )
    db.add(w)
    await db.commit()
    await db.refresh(w)
    return {"id": w.id, "name": w.name}


@router.patch("/workflows/{wf_id}")
async def patch_workflow(wf_id: int, body: EnabledPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    w = (await db.execute(select(AutomationWorkflow).where(AutomationWorkflow.id == wf_id, AutomationWorkflow.organization_id == sess.org.id))).scalar_one_or_none()
    if not w:
        raise HTTPException(404, "Không tìm thấy quy trình")
    w.enabled = body.enabled
    await db.commit()
    return {"ok": True, "enabled": w.enabled}


@router.post("/workflows/{wf_id}/run")
async def run_workflow(wf_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    w = (await db.execute(select(AutomationWorkflow).where(AutomationWorkflow.id == wf_id, AutomationWorkflow.organization_id == sess.org.id))).scalar_one_or_none()
    if not w:
        raise HTTPException(404, "Không tìm thấy quy trình")
    return await orchestrate_workflow(db, sess, w)


class RoutineCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    schedule_label: str = Field(min_length=2, max_length=120)
    agent_key: str = "exec_brief"
    prompt: str = Field(min_length=2, max_length=2000)


@router.get("/routines")
async def list_routines(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AutomationRoutine).where(AutomationRoutine.organization_id == sess.org.id).order_by(AutomationRoutine.id))).scalars().all()
    return {"routines": [
        {"id": r.id, "name": r.name, "schedule_label": r.schedule_label, "agent_key": r.agent_key,
         "prompt": r.prompt, "enabled": r.enabled, "last_run_at": _iso(r.last_run_at), "last_status": r.last_status} for r in rows
    ]}


@router.post("/routines")
async def create_routine(body: RoutineCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = AutomationRoutine(organization_id=sess.org.id, name=body.name.strip(), schedule_label=body.schedule_label.strip(),
                          agent_key=body.agent_key, prompt=body.prompt.strip())
    db.add(r)
    await db.commit()
    await db.refresh(r)
    return {"id": r.id, "name": r.name}


@router.patch("/routines/{rt_id}")
async def patch_routine(rt_id: int, body: EnabledPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = (await db.execute(select(AutomationRoutine).where(AutomationRoutine.id == rt_id, AutomationRoutine.organization_id == sess.org.id))).scalar_one_or_none()
    if not r:
        raise HTTPException(404, "Không tìm thấy lịch tự động")
    r.enabled = body.enabled
    await db.commit()
    return {"ok": True, "enabled": r.enabled}


@router.post("/routines/{rt_id}/run")
async def run_routine(rt_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = (await db.execute(select(AutomationRoutine).where(AutomationRoutine.id == rt_id, AutomationRoutine.organization_id == sess.org.id))).scalar_one_or_none()
    if not r:
        raise HTTPException(404, "Không tìm thấy lịch tự động")
    return await orchestrate_routine(db, sess, r)


@router.get("/skills")
async def list_skills(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AgentSkill).where(AgentSkill.organization_id == sess.org.id).order_by(AgentSkill.id))).scalars().all()
    return {"skills": [
        {"id": s.id, "skill_key": s.skill_key, "name": s.name, "category": s.category,
         "description": s.description, "tool_scope": s.tool_scope, "requires_approval": s.requires_approval,
         "enabled": s.enabled} for s in rows
    ]}


@router.patch("/skills/{skill_id}")
async def toggle_skill(skill_id: int, body: EnabledPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_OR_LEAD)
    s = (await db.execute(select(AgentSkill).where(AgentSkill.id == skill_id, AgentSkill.organization_id == sess.org.id))).scalar_one_or_none()
    if not s:
        raise HTTPException(404, "Không tìm thấy kỹ năng")
    s.enabled = body.enabled
    _log(db, sess, "skill.toggled", "skill", s.skill_key, {"enabled": s.enabled})
    await db.commit()
    return {"ok": True, "enabled": s.enabled}


@router.get("/library")
async def list_library(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    installed = {a.agent_key for a in (await db.execute(select(AgentProfile).where(AgentProfile.organization_id == sess.org.id))).scalars()}
    return {"templates": [{**t, "installed": f"lib_{t['key']}" in installed} for t in MARKETPLACE_TEMPLATES]}


@router.post("/library/{template_key}/install")
async def install_library_template(template_key: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    tpl = next((t for t in MARKETPLACE_TEMPLATES if t["key"] == template_key), None)
    if not tpl:
        raise HTTPException(404, "Không tìm thấy mẫu Agent")
    akey = f"lib_{tpl['key']}"
    existing = (await db.execute(select(AgentProfile).where(
        AgentProfile.organization_id == sess.org.id, AgentProfile.agent_key == akey
    ))).scalar_one_or_none()
    if existing:
        return {"id": existing.id, "agent_key": existing.agent_key, "name": existing.name, "already_installed": True}
    ag_id = await agenticos_client.create_and_publish_agent(tpl["name"], tpl["description"], tpl["system_prompt"])
    ag = AgentProfile(
        organization_id=sess.org.id, agent_key=akey, name=tpl["name"], department=tpl["department"],
        description=tpl["description"], system_prompt=tpl["system_prompt"],
        autonomy_max="C" if sess.role in ("ceo", "admin") else "B",
        autonomy_current=tpl["autonomy"], scope="org", allowed_tools=["knowledge_search"],
        agenticos_agent_id=ag_id, created_by_id=sess.user.id,
    )
    db.add(ag)
    _log(db, sess, "library.installed", "agent", akey, {"name": tpl["name"], "agenticos_agent_id": ag_id})
    await db.commit()
    await db.refresh(ag)
    return {"id": ag.id, "agent_key": ag.agent_key, "name": ag.name, "already_installed": False}


# ---------------------------------------------------------------- connections & security policy
class ConnectionPatch(BaseModel):
    status: str
    note: str = ""


@router.get("/connections")
async def get_connections(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_OR_LEAD)
    cfg = dict(sess.org.settings_json or {})
    conns = cfg.get("connections") or [dict(c) for c in DEFAULT_CONNECTIONS]
    return {"connections": conns, "nocobase_online": await nocobase_client.check_health(), "agenticos_online": await agenticos_client.check_health()}


@router.patch("/connections/{adapter_id}")
async def update_connection(adapter_id: str, body: ConnectionPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    if body.status not in ("standby_internal_ledger", "connected", "paused"):
        raise HTTPException(400, "Trạng thái kết nối không hợp lệ")
    cfg = dict(sess.org.settings_json or {})
    conns = [dict(c) for c in (cfg.get("connections") or DEFAULT_CONNECTIONS)]
    found = next((c for c in conns if c["id"] == adapter_id), None)
    if not found:
        raise HTTPException(404, "Không tìm thấy kết nối")
    found["status"] = body.status
    if body.note:
        found["note"] = body.note[:240]
    cfg["connections"] = conns
    sess.org.settings_json = cfg
    _log(db, sess, "connection.updated", "connection", adapter_id, {"status": body.status})
    await db.commit()
    return {"ok": True, "connection": found}


class SecurityPolicyPatch(BaseModel):
    pii_masking: bool
    autonomy_ceiling: str
    require_approval_external_send: bool
    blocked_keywords: list[str] = Field(default_factory=list)
    authority_matrix: dict | None = None


@router.get("/security/policy")
async def get_security_policy(sess: Session = Depends(get_session)):
    require_roles(sess, *ADMIN_OR_LEAD)
    cfg = dict(sess.org.settings_json or {})
    saved = cfg.get("security_policy") or {}
    merged = {**DEFAULT_POLICY, **saved}
    merged["authority_matrix"] = {**DEFAULT_AUTHORITY_MATRIX, **(saved.get("authority_matrix") or {})}
    return {"policy": merged, "can_edit": sess.role == "admin"}


@router.patch("/security/policy")
async def update_security_policy(body: SecurityPolicyPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "admin")
    if body.autonomy_ceiling not in ("A", "B", "C"):
        raise HTTPException(400, "Giới hạn mức chủ động phải là A, B hoặc C")
    cfg = dict(sess.org.settings_json or {})
    prev_am = ((cfg.get("security_policy") or {}).get("authority_matrix")) or {}
    am = {**DEFAULT_AUTHORITY_MATRIX, **prev_am}
    if body.authority_matrix:
        for k, lo, hi in [
            ("max_discount_pct", 0, 50),
            ("min_margin_pct", 0, 80),
            ("bod_expense_vnd", 1_000_000, 10_000_000_000),
            ("bod_bid_vnd", 10_000_000, 500_000_000_000),
            ("sla_hours", 1, 240),
            ("urgent_sla_hours", 1, 48),
        ]:
            if k in body.authority_matrix and body.authority_matrix[k] is not None:
                v = float(body.authority_matrix[k])
                am[k] = round(min(max(v, lo), hi), 2) if k.endswith("_pct") else int(min(max(v, lo), hi))
    policy = {
        "pii_masking": body.pii_masking,
        "autonomy_ceiling": body.autonomy_ceiling,
        "require_approval_external_send": body.require_approval_external_send,
        "blocked_keywords": [k.strip() for k in body.blocked_keywords if k.strip()][:30],
        "session_hours": settings.session_hours,
        "authority_matrix": am,
    }
    cfg["security_policy"] = policy
    sess.org.settings_json = cfg
    _log(db, sess, "security.policy_updated", "organization", str(sess.org.id), {"autonomy_ceiling": body.autonomy_ceiling, "pii_masking": body.pii_masking})
    await db.commit()
    return {"ok": True, "policy": policy}
