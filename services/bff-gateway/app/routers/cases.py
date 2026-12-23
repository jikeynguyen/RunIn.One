"""Unified WorkCase (CASE-YYMM-###) 4-stage engine, AI Memory/Jobs, and Kênh nhóm / DLP endpoints."""

from datetime import datetime, timedelta, timezone
import json
import re

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..agent_orchestrator import (
    orchestrate_ai_job, orchestrate_channel_bulletin,
    orchestrate_channel_mention, orchestrate_workcase,
)
from ..auth import Session, get_session
from ..clients import google_live, telegram_mtproto
from ..config import settings
from ..db import get_db
from ..models import (
    AiJobRun, AiMemoryItem, ApprovalRecord, AuditLog, BoardDecision,
    CalendarEvent, CaseAction, CaseEvent, Customer, InboxMessage,
    Membership, Organization, ServiceRequest, User, UserConnectedAccount,
    WorkCase, WorkTask,
)
from ..rag import hybrid_search
from ..crypto import unseal
from .governance import evaluate_exception, next_decision_code, next_exception_code
from .workspace import CODE_PREFIX, RESTRICTED, normalize


async def next_code(db: AsyncSession, org_id: int, prefix: str) -> str:
    n = (await db.execute(select(func.count()).select_from(ServiceRequest).where(ServiceRequest.organization_id == org_id))).scalar_one()
    yymm = datetime.now(timezone.utc).strftime("%y%m")
    return f"{prefix}-{yymm}-{n + 1:03d}"

router = APIRouter()


def _iso(dt):
    return dt.isoformat() if dt else None


def _extract_email(raw: str) -> str:
    s = (raw or "").strip()
    if "<" in s and ">" in s:
        s = s.split("<", 1)[1].split(">", 1)[0].strip()
    return s if "@" in s else ""


_PROMO_SENDERS = (
    "udemy", "e.udemymail", "mobbin", "pinterest", "discover.pinterest", "inspire.pinterest",
    "noreply", "no-reply", "updates-noreply", "newsletter",
    "marketing", "mailer-daemon", "notifications@", "digest@", "promo",
    "substack", "medium.com", "linkedin.com", "facebookmail", "quora.com",
    "canva.com", "figma.com",
)
_PROMO_CUES = (
    "unsubscribe", "huy dang ky", "% off", "flash sale", "weekly digest",
    "new pins", "khuyen mai", "uu dai doc quyen", "holiday sale",
    "a small sales challenge", "merry christmas",
)
_WORKCASE_BIZ_CUES = (
    "bao gia", "hop dong", "cong no", "thanh toan", "tam ung", "kiosk",
    "thh", "dau thau", "lich hop", "phe duyet", "de nghi", "hoa don",
)
_CRM_GENERIC_TOKENS = {
    "benh", "vien", "da", "khoa", "truong", "thcs", "thpt", "tieu", "hoc",
    "cong", "ty", "tnhh", "co", "phan", "tap", "doan", "thiet", "bi",
    "giao", "duc", "ubnd", "phuong", "so", "ban", "trung", "tam", "quoc", "te",
}


def is_promotional_email(sender_name: str, sender_email: str, subject: str, body: str) -> bool:
    """Return True if an email looks like automated marketing/newsletter noise rather than a business WorkCase."""
    snd = f"{sender_name} {sender_email}".lower()
    norm_all = normalize(f"{sender_name} {sender_email} {subject} {body[:600]}")
    if any(p in snd for p in ("udemy", "e.udemymail", "mobbin", "pinterest", "linkedin.com", "facebookmail", "quora.com", "canva.com", "figma.com", "substack")):
        return True
    if any(re.search(rf"\b{re.escape(k)}\b", norm_all) for k in _WORKCASE_BIZ_CUES):
        return False
    if any(p in snd for p in _PROMO_SENDERS):
        return True
    if any(c in norm_all for c in _PROMO_CUES):
        return True
    return False


async def _next_case_code(db: AsyncSession, org_id: int) -> str:
    n = (await db.execute(select(func.count()).select_from(WorkCase).where(WorkCase.organization_id == org_id))).scalar_one()
    yymm = datetime.now(timezone.utc).strftime("%y%m")
    return f"CASE-{yymm}-{n + 1:03d}"


def _split_clauses(subject: str, body: str) -> list[str]:
    text = f"{subject}\n{body}".strip()
    numbered = re.findall(r"(?:^|\n)\s*\d+[\.\)]\s+(.+(?:\n(?!\s*\d+[\.\)]\s+).+)*)", body or "")
    if len(numbered) >= 2:
        return [c.strip() for c in numbered if c.strip()]
    return [text] if text else []


def _parse_meeting_time(text: str) -> tuple[str, str]:
    now = datetime.now(timezone.utc) + timedelta(hours=7)
    m_date = re.search(r"(\d{1,2})/(\d{1,2})(?:/(\d{4}))?", text)
    if m_date:
        d, mo = int(m_date.group(1)), int(m_date.group(2))
        yr = int(m_date.group(3)) if m_date.group(3) else now.year
        try:
            ev_date = datetime(yr, mo, d).strftime("%Y-%m-%d")
        except ValueError:
            ev_date = (now + timedelta(days=1)).strftime("%Y-%m-%d")
    else:
        ev_date = (now + timedelta(days=1)).strftime("%Y-%m-%d")
    m_time = re.search(r"(\d{1,2})\s*(?:h|:)\s*(\d{0,2})", text.lower())
    if m_time:
        hh = min(max(int(m_time.group(1)), 0), 23)
        mm = min(max(int(m_time.group(2) or 0), 0), 59)
        ev_time = f"{hh:02d}:{mm:02d}"
    else:
        ev_time = "14:00"
    return ev_date, ev_time


async def analyze_and_build_case(
    db: AsyncSession,
    sess: Session,
    *,
    source_channel: str,
    external_thread_id: str,
    sender_name: str,
    subject: str,
    body: str,
    sender_email: str = "",
) -> WorkCase:
    """Create or update a WorkCase with 4-layer verification and split CaseActions."""
    ext_id = (external_thread_id or "").strip()[:160]
    existing = None
    if ext_id:
        existing = (
            await db.execute(
                select(WorkCase).where(
                    WorkCase.organization_id == sess.org.id,
                    WorkCase.external_thread_id == ext_id,
                )
            )
        ).scalar_one_or_none()
    if existing:
        if len(body or "") <= len(existing.body or ""):
            return existing
        # Upgrade truncated body with fuller version & rebuild pending actions
        existing.body = (body or "")[:4000]
        await db.execute(
            CaseAction.__table__.delete().where(
                CaseAction.case_id == existing.id, CaseAction.status == "pending"
            )
        )
        case = existing
    else:
        code = await _next_case_code(db, sess.org.id)
        now = datetime.now(timezone.utc)
        urgent = any(k in normalize(f"{subject} {body}") for k in ("khan", "gap", "ngay", "khieu nai"))
        case = WorkCase(
            organization_id=sess.org.id,
            case_code=code,
            source_channel=source_channel,
            external_thread_id=ext_id,
            sender_name=sender_name.strip()[:160] or sess.user.full_name,
            sender_email=sender_email.strip()[:200] or _extract_email(sender_name),
            subject=subject.strip()[:300] or "(Hồ sơ công việc mới)",
            body=(body or "").strip()[:4000],
            stage="approve",
            sla_deadline_at=now + timedelta(hours=4 if urgent else 48),
        )
        db.add(case)
        await db.flush()
        db.add(CaseEvent(
            organization_id=sess.org.id,
            case_id=case.id,
            actor_name=case.sender_name,
            event_type="case.received",
            summary=f"Tiếp nhận từ {source_channel}: {case.subject[:120]}",
        ))

    full_text = f"{case.subject}\n{case.body}"
    norm_full = normalize(full_text)

    # Layer 2: Customer 360° matching
    custs = (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id))).scalars().all()
    matched_cust = None
    for c in custs:
        c_norm = normalize(c.name)
        c_code = normalize(c.customer_code or "")
        distinct = [w for w in c_norm.split() if len(w) >= 2 and w not in _CRM_GENERIC_TOKENS]
        name_hit = (c_norm and c_norm in norm_full) or (c_code and c_code in norm_full) or (
            distinct and sum(1 for t in distinct if t in norm_full) >= min(2, len(distinct))
        )
        contact_norm = normalize(c.contact_name or "")
        if name_hit or (contact_norm and contact_norm in norm_full):
            matched_cust = c
            break
    if matched_cust:
        case.customer_id = matched_cust.id

    # Layer 3: Knowledge & SOP RAG
    rag_res = await hybrid_search(db, sess, f"{case.subject} {case.body[:300]}", limit=3)
    citations = [
        {"n": h["n"], "document_id": h["document_id"], "document_title": h["document_title"], "section_title": h["section_title"]}
        for h in rag_res.get("citations", [])
    ]
    case.citations_json = citations

    # Layer 4: Calendar conflict check
    ev_date, ev_time = _parse_meeting_time(full_text)
    day_events = (
        await db.execute(
            select(CalendarEvent).where(
                CalendarEvent.organization_id == sess.org.id, CalendarEvent.event_date == ev_date
            )
        )
    ).scalars().all()
    cal_conflict = any(ev_time[:2] in (e.time_range or "") for e in day_events)

    # Split clauses -> CaseActions
    clauses = _split_clauses(case.subject, case.body)
    actions_created: list[CaseAction] = []
    has_red = False
    has_amber = False

    for idx, cl_text in enumerate(clauses, start=1):
        nc = normalize(cl_text)
        first_line = cl_text.splitlines()[0].strip()[:140]
        if any(k in nc for k in ("bao gia", "chiet khau", "kiosk", "hop dong")):
            exc = evaluate_exception("quote", cl_text, None, sess.org.settings_json)
            light = "red" if exc else "green"
            role = "ceo" if exc else "lead"
            if exc:
                has_red = True
            actions_created.append(CaseAction(
                organization_id=sess.org.id, case_id=case.id, action_type="quote_approval",
                title=f"Phê duyệt báo giá: {first_line}",
                detail=("; ".join(exc["reasons"]) if exc else "Trong hạn mức Trưởng phòng"),
                department="Kinh doanh", assignee_name="Ban Giám đốc" if exc else "Trưởng phòng Kinh doanh",
                required_role=role, traffic_light=light,
                rule_ref=exc["rule_ref"] if exc else "COS-BOD-03",
                payload_json={"text": cl_text[:1000], "exception": exc},
            ))
            if any(k in nc for k in ("ton kho", "dat gap", "thiet bi", "kho")):
                actions_created.append(CaseAction(
                    organization_id=sess.org.id, case_id=case.id, action_type="task",
                    title="Kiểm tra tồn kho & đặt bổ sung thiết bị thiếu",
                    detail=first_line, department="Kỹ thuật / Kho", assignee_name="Bộ phận Kho vận",
                    required_role="lead", traffic_light="green", rule_ref="SOP Kho",
                    payload_json={"text": cl_text[:600]},
                ))
        elif any(k in nc for k in ("tam ung", "chi phi", "thanh toan", "cong tac")):
            exc = evaluate_exception("advance", cl_text, None, sess.org.settings_json)
            light = "red" if exc else "green"
            role = "ceo" if exc else "lead"
            if exc:
                has_red = True
            actions_created.append(CaseAction(
                organization_id=sess.org.id, case_id=case.id, action_type="advance_approval",
                title=f"Duyệt tạm ứng / chi phí: {first_line}",
                detail=("; ".join(exc["reasons"]) if exc else "Trong hạn mức chi Trưởng phòng"),
                department="Kế toán", assignee_name="Phòng Kế toán",
                required_role=role, traffic_light=light,
                rule_ref=exc["rule_ref"] if exc else "Quy trình Tạm ứng",
                payload_json={"text": cl_text[:800], "exception": exc},
            ))
        elif any(k in nc for k in ("lich hop", "hop ", "cuoc hop", "hen ", "ra soat")):
            actions_created.append(CaseAction(
                organization_id=sess.org.id, case_id=case.id, action_type="calendar",
                title=f"Đặt lịch họp: {first_line}",
                detail=f"{ev_date} lúc {ev_time}" + (" (Cảnh báo trùng giờ!)" if cal_conflict else " (Lịch trống)"),
                department="Điều phối", assignee_name=sess.user.full_name,
                required_role="lead", traffic_light="amber" if cal_conflict else "green",
                rule_ref="BOD-PROC-02",
                payload_json={"event_date": ev_date, "time_range": ev_time, "text": cl_text[:500]},
            ))
            if "cong no" in nc or "su co" in nc:
                actions_created.append(CaseAction(
                    organization_id=sess.org.id, case_id=case.id, action_type="task",
                    title="Chuẩn bị hồ sơ đối soát công nợ & xử lý sự cố trước họp",
                    detail=first_line, department="Kế toán & Kỹ thuật", assignee_name="Kế toán trưởng",
                    required_role="lead", traffic_light="amber", rule_ref="COS-BOD-04 · R02",
                    payload_json={"text": cl_text[:600]},
                ))
                has_amber = True
        else:
            exc = evaluate_exception("purchase", cl_text, None, sess.org.settings_json)
            light = "red" if exc else "green"
            if exc:
                has_red = True
            actions_created.append(CaseAction(
                organization_id=sess.org.id, case_id=case.id, action_type="task",
                title=f"Xử lý đầu việc #{idx}: {first_line}",
                detail=cl_text[:300], department="Nghiệp vụ", assignee_name=sess.user.full_name,
                required_role="ceo" if exc else "lead", traffic_light=light,
                rule_ref=exc["rule_ref"] if exc else "SOP Nội bộ",
                payload_json={"text": cl_text[:600]},
            ))

    if case.sender_email or source_channel in ("gmail", "mail", "telegram_personal"):
        has_amber = True
        actions_created.append(CaseAction(
            organization_id=sess.org.id, case_id=case.id, action_type="reply",
            title=f"Gửi phản hồi tới {case.sender_name}",
            detail="Gửi xác nhận tiếp nhận & kết quả phê duyệt về đúng luồng thư/tin nhắn gốc",
            department="Phản hồi", assignee_name=sess.user.full_name,
            required_role="lead", traffic_light="amber", rule_ref="Chuẩn phản hồi",
            payload_json={"to": case.sender_email},
        ))

    for act in actions_created:
        db.add(act)

    # Layer 1..4 summary
    overall_exc = evaluate_exception("quote", full_text, None, sess.org.settings_json)
    if overall_exc:
        has_red = True
    case.risk_level = "red" if has_red else ("amber" if has_amber else "green")
    case.checks_json = [
        {
            "layer": "1. Quy chế & COS-BOD-03",
            "status": "red" if overall_exc else "green",
            "detail": "; ".join(overall_exc["reasons"]) if overall_exc else "Không vượt ngưỡng ngoại lệ",
        },
        {
            "layer": "2. Khách hàng 360°",
            "status": "amber" if (matched_cust and matched_cust.debt_overdue_vnd > 0) else "green",
            "detail": (
                f"{matched_cust.name} · Công nợ quá hạn {matched_cust.debt_overdue_vnd:,.0f} đ".replace(",", ".")
                if matched_cust else "Chưa khớp hồ sơ khách hàng cụ thể"
            ),
        },
        {
            "layer": "3. Kho tri thức & SOP",
            "status": "green" if citations else "amber",
            "detail": f"Đã đối chiếu {len(citations)} căn cứ ({citations[0]['document_title']})" if citations else "Chưa có trích dẫn khớp trực tiếp",
        },
        {
            "layer": "4. Lịch họp & Điều phối",
            "status": "amber" if cal_conflict else "green",
            "detail": f"Kiểm tra ngày {ev_date} lúc {ev_time}: " + ("Có lịch trùng giờ" if cal_conflict else "Trống lịch"),
        },
    ]

    bullet_lines = "\n".join(f"- {a.title}" for a in actions_created if a.action_type != "reply")
    case.draft_reply = (
        f"Chào {case.sender_name},\n\n"
        f"Mình đã tiếp nhận nội dung \"{case.subject}\" và đưa vào xử lý theo hồ sơ {case.case_code}:\n"
        f"{bullet_lines}\n"
        + (f"\nLưu ý: Một số hạng mục vượt hạn mức COS-BOD-03 đã được trình Ban Giám đốc duyệt ngoại lệ.\n" if has_red else "")
        + "\nTrân trọng."
    )

    if settings.ai_mode == "local" or settings.openai_api_key:
        checks_summary = "; ".join(f"{c['layer']}: {c['detail']}" for c in (case.checks_json or []))
        llm_out = await orchestrate_workcase(
            db, sess, subject=case.subject, body=case.body, checks_summary=checks_summary
        )
        if llm_out:
            non_reply_count = sum(1 for a in actions_created if a.action_type != "reply")
            llm_actions = llm_out.get("actions") if isinstance(llm_out.get("actions"), list) else []
            if non_reply_count <= 1 and llm_actions:
                existing_titles = {normalize(a.title) for a in actions_created}
                for item in llm_actions[:3]:
                    if not isinstance(item, dict):
                        continue
                    a_title = str(item.get("title") or "").strip()[:140]
                    if not a_title or normalize(a_title) in existing_titles:
                        continue
                    a_type = str(item.get("action_type") or "task")
                    if a_type not in ("quote_approval", "advance_approval", "calendar", "task"):
                        a_type = "task"
                    dept = str(item.get("department") or "Nghiệp vụ").strip()[:80]
                    exc_cat = "quote" if a_type == "quote_approval" else ("advance" if a_type == "advance_approval" else "purchase")
                    exc = evaluate_exception(exc_cat, f"{a_title}\n{full_text}", None, sess.org.settings_json)
                    light = "red" if exc else "green"
                    req_role = "ceo" if exc else "lead"
                    if exc:
                        has_red = True
                        case.risk_level = "red"
                    new_act = CaseAction(
                        organization_id=sess.org.id,
                        case_id=case.id,
                        action_type=a_type,
                        title=a_title,
                        detail=("; ".join(exc["reasons"]) if exc else "AI Agent bóc tách theo ngữ cảnh"),
                        department=dept,
                        assignee_name="Ban Giám đốc" if exc else sess.user.full_name,
                        required_role=req_role,
                        traffic_light=light,
                        rule_ref=exc["rule_ref"] if exc else "AI Agent + SOP",
                        payload_json={"text": a_title, "exception": exc},
                    )
                    db.add(new_act)
                    actions_created.append(new_act)
                    existing_titles.add(normalize(a_title))
            draft_txt = str(llm_out.get("draft_reply") or "").strip()
            if len(draft_txt) >= 20:
                case.draft_reply = draft_txt[:2000]
            db.add(CaseEvent(
                organization_id=sess.org.id,
                case_id=case.id,
                actor_name=str(llm_out.get("coordinator_label") or f"Agent Điều phối ({settings.llm_model_label})"),
                event_type="agent.analyzed",
                summary=str(llm_out.get("summary") or "Đã phân tích ngữ nghĩa & soạn bản nháp phản hồi bằng Local AI Agent")[:240],
            ))

    db.add(CaseEvent(
        organization_id=sess.org.id,
        case_id=case.id,
        actor_name="AI Kiểm 4 lớp",
        event_type="case.checked",
        summary=f"Hoàn tất kiểm 4 lớp ({case.risk_level.upper()}) · Tách {len(actions_created)} hành động con",
    ))
    await db.flush()
    return case


def _case_dict(c: WorkCase, actions: list[CaseAction], events: list[CaseEvent], cust_name: str = "") -> dict:
    total = len(actions)
    done_cnt = sum(1 for a in actions if a.status in ("done", "rejected"))
    pct = round(done_cnt * 100 / total) if total else 0
    now = datetime.now(timezone.utc)
    sla_overdue = bool(c.sla_deadline_at and c.stage != "done" and c.sla_deadline_at < now)
    return {
        "id": c.id,
        "case_code": c.case_code,
        "source_channel": c.source_channel,
        "external_thread_id": c.external_thread_id,
        "sender_name": c.sender_name,
        "sender_email": c.sender_email,
        "subject": c.subject,
        "body": c.body,
        "customer_id": c.customer_id,
        "customer_name": cust_name,
        "stage": c.stage,
        "risk_level": c.risk_level,
        "checks": c.checks_json or [],
        "draft_reply": c.draft_reply,
        "citations": c.citations_json or [],
        "progress_pct": pct,
        "sla_overdue": sla_overdue,
        "sla_deadline_at": _iso(c.sla_deadline_at),
        "created_at": _iso(c.created_at),
        "actions": [
            {
                "id": a.id, "action_type": a.action_type, "title": a.title, "detail": a.detail,
                "department": a.department, "assignee_name": a.assignee_name,
                "required_role": a.required_role, "traffic_light": a.traffic_light,
                "rule_ref": a.rule_ref, "status": a.status,
                "linked_task_id": a.linked_task_id, "linked_request_id": a.linked_request_id,
                "linked_event_id": a.linked_event_id, "linked_decision_id": a.linked_decision_id,
            }
            for a in actions
        ],
        "events": [
            {"id": e.id, "actor_name": e.actor_name, "event_type": e.event_type, "summary": e.summary, "created_at": _iso(e.created_at)}
            for e in events
        ],
    }


@router.get("/cases")
async def list_cases(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(select(WorkCase).where(WorkCase.organization_id == sess.org.id).order_by(WorkCase.id.desc()).limit(30))
    ).scalars().all()
    if not rows:
        # Auto-backfill top Inbox messages so workspace is immediately actionable
        inbox_rows = (
            await db.execute(select(InboxMessage).where(InboxMessage.organization_id == sess.org.id).order_by(InboxMessage.id.desc()).limit(3))
        ).scalars().all()
        for m in inbox_rows:
            await analyze_and_build_case(
                db, sess,
                source_channel="gmail" if m.source == "mail" else m.source,
                external_thread_id=f"inbox:{m.id}",
                sender_name=m.sender_name,
                subject=m.subject,
                body=m.body,
            )
        await db.commit()
        rows = (
            await db.execute(select(WorkCase).where(WorkCase.organization_id == sess.org.id).order_by(WorkCase.id.desc()).limit(30))
        ).scalars().all()

    rows = [
        r for r in rows
        if not (r.source_channel in ("gmail", "mail") and is_promotional_email(r.sender_name, r.sender_email, r.subject, r.body))
    ]
    case_ids = [r.id for r in rows]
    acts = (
        await db.execute(select(CaseAction).where(CaseAction.case_id.in_(case_ids)).order_by(CaseAction.id))
    ).scalars().all() if case_ids else []
    evts = (
        await db.execute(select(CaseEvent).where(CaseEvent.case_id.in_(case_ids)).order_by(CaseEvent.id.desc()))
    ).scalars().all() if case_ids else []
    custs = {c.id: c.name for c in (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id))).scalars()}
    acts_by = {}
    for a in acts:
        acts_by.setdefault(a.case_id, []).append(a)
    evts_by = {}
    for e in evts:
        evts_by.setdefault(e.case_id, []).append(e)
    return {"cases": [_case_dict(r, acts_by.get(r.id, []), evts_by.get(r.id, []), custs.get(r.customer_id, "")) for r in rows]}


class CaseCreateBody(BaseModel):
    source_channel: str = "internal"
    external_thread_id: str = ""
    sender_name: str = ""
    subject: str = Field(min_length=2, max_length=300)
    body: str = Field(min_length=2, max_length=4000)


@router.post("/cases")
async def create_case(body: CaseCreateBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    c = await analyze_and_build_case(
        db, sess,
        source_channel=body.source_channel,
        external_thread_id=body.external_thread_id,
        sender_name=body.sender_name or sess.user.full_name,
        subject=body.subject,
        body=body.body,
    )
    await db.commit()
    acts = (await db.execute(select(CaseAction).where(CaseAction.case_id == c.id).order_by(CaseAction.id))).scalars().all()
    evts = (await db.execute(select(CaseEvent).where(CaseEvent.case_id == c.id).order_by(CaseEvent.id.desc()))).scalars().all()
    return {"case": _case_dict(c, acts, evts)}


@router.post("/cases/sync-now")
async def sync_cases_now(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    synced = 0
    # Sync Google Gmail if user connected
    apps = (sess.org.settings_json or {}).get("oauth_apps") or {}
    g_cfg = apps.get("google") or {}
    if g_cfg.get("client_id"):
        from ..crypto import unseal
        g = {"client_id": g_cfg.get("client_id", ""), "client_secret": unseal(g_cfg.get("client_secret_enc", ""))}
        mail_res = await google_live.fetch_gmail_messages(db, sess, g, limit=5)
        if mail_res.get("connected"):
            for em in mail_res.get("emails", []):
                body_full = (em.get("body") or em.get("snippet") or "")[:4000]
                if is_promotional_email(em["from"], _extract_email(em["from"]), em["subject"], body_full):
                    continue
                await analyze_and_build_case(
                    db, sess,
                    source_channel="gmail",
                    external_thread_id=em.get("thread_id") or f"gmail:{em['id']}",
                    sender_name=em["from"][:150],
                    sender_email=_extract_email(em["from"]),
                    subject=em["subject"][:280],
                    body=body_full,
                )
                synced += 1
    # Also convert recent InboxMessages without a WorkCase
    inbox_rows = (
        await db.execute(select(InboxMessage).where(InboxMessage.organization_id == sess.org.id).order_by(InboxMessage.id.desc()).limit(5))
    ).scalars().all()
    for m in inbox_rows:
        if m.source == "mail" and is_promotional_email(m.sender_name, "", m.subject, m.body):
            continue
        ext_id = f"inbox:{m.id}"
        exists = (await db.execute(select(WorkCase.id).where(WorkCase.organization_id == sess.org.id, WorkCase.external_thread_id == ext_id))).scalar_one_or_none()
        if not exists:
            await analyze_and_build_case(
                db, sess,
                source_channel="gmail" if m.source == "mail" else m.source,
                external_thread_id=ext_id,
                sender_name=m.sender_name,
                subject=m.subject,
                body=m.body,
            )
            synced += 1
    await db.commit()
    return {"ok": True, "synced_cases": synced}


@router.post("/cases/demo-scenario")
async def create_demo_scenario_case(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    ts = datetime.now(timezone.utc).strftime("%H:%M:%S")
    subject = f"Khẩn: Báo giá 200 Kiosk BV Bạch Mai 680 triệu (CK 12%, biên 14%) & Tạm ứng 35 triệu [{ts}]"
    body = (
        "1. Đề nghị phê duyệt báo giá dự án 200 Kiosk Bệnh viện Bạch Mai trị giá 680 triệu, "
        "chiết khấu 12% (vượt trần 3%) và biên lợi nhuận 14% (dưới 15%).\n"
        "2. Đề nghị tạm ứng 35 triệu cho đội kỹ thuật đi khảo sát hiện trường trong tuần này.\n"
        "3. Đặt lịch họp chốt phương án kỹ thuật lúc 14h ngày mai tại Phòng họp THH."
    )
    c = await analyze_and_build_case(
        db, sess,
        source_channel="internal",
        external_thread_id=f"demo:{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        sender_name=sess.user.full_name,
        subject=subject,
        body=body,
    )
    await db.commit()
    acts = (await db.execute(select(CaseAction).where(CaseAction.case_id == c.id).order_by(CaseAction.id))).scalars().all()
    evts = (await db.execute(select(CaseEvent).where(CaseEvent.case_id == c.id).order_by(CaseEvent.id.desc()))).scalars().all()
    cust = await db.get(Customer, c.customer_id) if c.customer_id else None
    return {"ok": True, "case": _case_dict(c, acts, evts, cust.name if cust else "")}


class CaseActionPatch(BaseModel):
    title: str | None = Field(default=None, max_length=240)
    detail: str | None = Field(default=None, max_length=1000)
    assignee_name: str | None = Field(default=None, max_length=120)
    department: str | None = Field(default=None, max_length=80)


@router.patch("/cases/{case_id}/actions/{action_id}")
async def patch_case_action(
    case_id: int,
    action_id: int,
    body: CaseActionPatch,
    sess: Session = Depends(get_session),
    db: AsyncSession = Depends(get_db),
):
    case = (await db.execute(select(WorkCase).where(WorkCase.id == case_id, WorkCase.organization_id == sess.org.id))).scalar_one_or_none()
    if not case:
        raise HTTPException(404, "Không tìm thấy Hồ sơ công việc")
    act = (await db.execute(select(CaseAction).where(CaseAction.id == action_id, CaseAction.case_id == case.id))).scalar_one_or_none()
    if not act:
        raise HTTPException(404, "Không tìm thấy hành động")
    if act.status in ("done", "rejected"):
        raise HTTPException(409, "Hành động đã hoàn tất hoặc bị từ chối, không thể sửa")
    if body.title is not None and body.title.strip():
        act.title = body.title.strip()[:240]
    if body.detail is not None:
        act.detail = body.detail.strip()[:1000]
    if body.assignee_name is not None and body.assignee_name.strip():
        act.assignee_name = body.assignee_name.strip()[:120]
    if body.department is not None and body.department.strip():
        act.department = body.department.strip()[:80]
    db.add(CaseEvent(
        organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
        event_type="action.edited", summary=f"Chỉnh sửa inline: {act.title[:100]}",
    ))
    await db.commit()
    return {
        "ok": True,
        "action": {
            "id": act.id, "action_type": act.action_type, "title": act.title, "detail": act.detail,
            "department": act.department, "assignee_name": act.assignee_name,
            "required_role": act.required_role, "traffic_light": act.traffic_light,
            "rule_ref": act.rule_ref, "status": act.status,
        },
    }


class ExecuteCaseBody(BaseModel):
    action_ids: list[int] = Field(default_factory=list)
    decision: str = "approve"  # approve | reject
    note: str = ""
    reply_text: str = ""
    action_edits: list[dict] = Field(default_factory=list)


@router.post("/cases/{case_id}/execute")
async def execute_case_actions(case_id: int, body: ExecuteCaseBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    case = (await db.execute(select(WorkCase).where(WorkCase.id == case_id, WorkCase.organization_id == sess.org.id))).scalar_one_or_none()
    if not case:
        raise HTTPException(404, "Không tìm thấy Hồ sơ công việc")
    actions = (await db.execute(select(CaseAction).where(CaseAction.case_id == case.id).order_by(CaseAction.id))).scalars().all()
    target_ids = set(body.action_ids) if body.action_ids else {a.id for a in actions if a.status in ("pending", "escalated")}

    edits_map = {int(e["id"]): e for e in body.action_edits if isinstance(e, dict) and str(e.get("id", "")).isdigit()}
    for a in actions:
        ed = edits_map.get(a.id)
        if ed and a.status not in ("done", "rejected"):
            if ed.get("title"):
                a.title = str(ed["title"]).strip()[:240]
            if ed.get("detail") is not None:
                a.detail = str(ed["detail"]).strip()[:1000]
            if ed.get("assignee_name"):
                a.assignee_name = str(ed["assignee_name"]).strip()[:120]
            if ed.get("department"):
                a.department = str(ed["department"]).strip()[:80]

    if body.reply_text.strip():
        case.draft_reply = body.reply_text.strip()[:4000]

    execution_log: list[dict] = []

    for a in actions:
        if a.id not in target_ids or a.status in ("done", "rejected"):
            continue
        if body.decision == "reject":
            a.status = "rejected"
            db.add(CaseEvent(
                organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
                event_type="action.rejected", summary=f"Từ chối: {a.title}",
            ))
            execution_log.append({"action_id": a.id, "title": a.title, "action_type": a.action_type, "outcome": "Đã từ chối", "status": "rejected", "link": ""})
            continue

        # Parallel split: CEO-required items escalate if user is not CEO/Admin
        if a.required_role == "ceo" and sess.role not in ("ceo", "admin"):
            if a.status != "escalated":
                exc_code = await next_exception_code(db, sess.org.id)
                code = await next_code(db, sess.org.id, CODE_PREFIX.get("quote", "BG"))
                sr = ServiceRequest(
                    organization_id=sess.org.id, request_code=code, app_key="quote",
                    title=a.title[:280], customer_id=case.customer_id,
                    payload={"text": a.detail, "case_code": case.case_code, "exception": {"code": exc_code, "reasons": [a.detail], "sla_hours": 4, "escalated_to": "ceo", "rule_ref": a.rule_ref}},
                    status="pending_approval", created_by_id=sess.user.id, assigned_role="ceo",
                )
                db.add(sr)
                await db.flush()
                db.add(ApprovalRecord(
                    organization_id=sess.org.id, request_id=sr.id, version=1, decision="pending",
                    payload_snapshot={"title": sr.title, "payload": sr.payload},
                ))
                a.linked_request_id = sr.id
                a.status = "escalated"
                db.add(CaseEvent(
                    organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
                    event_type="action.escalated", summary=f"Đẩy ngoại lệ {exc_code} lên CEO: {a.title[:100]}",
                ))
            execution_log.append({"action_id": a.id, "title": a.title, "action_type": a.action_type, "outcome": "Đã chuyển trình Ban Giám đốc (SLA 4h)", "status": "escalated", "link": "/approvals"})
            continue

        # Execute action directly
        if a.action_type == "task":
            t = WorkTask(
                organization_id=sess.org.id,
                title=f"[{case.case_code}] {a.title[:240]}",
                detail=a.detail,
                assignee_name=a.assignee_name or sess.user.full_name,
                priority="high" if a.traffic_light == "red" else "medium",
                status="todo",
                due_label="Trong 48 giờ",
                created_by_id=sess.user.id,
            )
            db.add(t)
            await db.flush()
            a.linked_task_id = t.id
            a.status = "executed"
            db.add(CaseEvent(
                organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
                event_type="action.task_created", summary=f"Đã giao việc cho {t.assignee_name}: {a.title[:100]}",
            ))
            execution_log.append({"action_id": a.id, "title": a.title, "action_type": a.action_type, "outcome": f"Đã giao việc cho {t.assignee_name}", "status": "executed", "link": "/tasks"})
        elif a.action_type == "calendar":
            ev_date = (a.payload_json or {}).get("event_date") or datetime.now(timezone.utc).strftime("%Y-%m-%d")
            ev_time = (a.payload_json or {}).get("time_range") or "14:00"
            ev = CalendarEvent(
                organization_id=sess.org.id, title=f"[{case.case_code}] {a.title[:200]}",
                event_date=ev_date, time_range=ev_time, location="Phòng họp THH / Online",
                attendees=[sess.user.full_name, a.assignee_name or "Ban điều hành"],
                note=a.detail, created_by_id=sess.user.id,
            )
            db.add(ev)
            await db.flush()
            a.linked_event_id = ev.id
            a.status = "done"
            # Best-effort real Google Calendar event
            apps = (sess.org.settings_json or {}).get("oauth_apps") or {}
            g_cfg = apps.get("google") or {}
            g_note = ""
            if g_cfg.get("client_id"):
                from ..crypto import unseal
                g = {"client_id": g_cfg.get("client_id", ""), "client_secret": unseal(g_cfg.get("client_secret_enc", ""))}
                gres = await google_live.create_google_calendar_event(db, sess, g, summary=ev.title, event_date=ev_date, start_time=ev_time, description=a.detail)
                if gres.get("created"):
                    g_note = " (đã đồng bộ Google Calendar)"
            db.add(CaseEvent(
                organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
                event_type="action.calendar_created", summary=f"Đã đặt lịch {ev_date} {ev_time}{g_note}",
            ))
            execution_log.append({"action_id": a.id, "title": a.title, "action_type": a.action_type, "outcome": f"Đã đặt lịch {ev_date} {ev_time}{g_note}", "status": "done", "link": "/calendar"})
        elif a.action_type in ("quote_approval", "advance_approval", "purchase_approval"):
            ak = "quote" if a.action_type == "quote_approval" else ("advance" if a.action_type == "advance_approval" else "purchase")
            if a.linked_request_id:
                sr = await db.get(ServiceRequest, a.linked_request_id)
                if sr:
                    sr.status = "approved"
                    ar = (await db.execute(select(ApprovalRecord).where(ApprovalRecord.request_id == sr.id))).scalar_one_or_none()
                    if ar:
                        ar.decision = "approved"
                        ar.decided_by_id = sess.user.id
                        ar.decided_at = datetime.now(timezone.utc)
                        ar.comment = body.note or f"Duyệt qua {case.case_code}"
            else:
                code = await next_code(db, sess.org.id, CODE_PREFIX.get(ak, "BG"))
                sr = ServiceRequest(
                    organization_id=sess.org.id, request_code=code, app_key=ak,
                    title=a.title[:280], customer_id=case.customer_id,
                    payload={"text": a.detail, "case_code": case.case_code},
                    status="approved", created_by_id=sess.user.id, assigned_role=sess.role,
                )
                db.add(sr)
                await db.flush()
                db.add(ApprovalRecord(
                    organization_id=sess.org.id, request_id=sr.id, version=1, decision="approved",
                    decided_by_id=sess.user.id, decided_at=datetime.now(timezone.utc),
                    comment=body.note or f"Duyệt & thực thi qua {case.case_code}",
                    payload_snapshot={"title": sr.title, "payload": sr.payload},
                ))
                a.linked_request_id = sr.id
            if a.traffic_light == "red":
                dec_code = await next_decision_code(db, sess.org.id)
                bd = BoardDecision(
                    organization_id=sess.org.id, decision_code=dec_code,
                    title=f"[{case.case_code}] {a.title[:220]}",
                    category="Ngoại lệ", exception_code=sr.request_code if a.linked_request_id else "",
                    summary=a.detail, owner_name=a.assignee_name or sess.user.full_name,
                    due_label="Trong 48 giờ", status="in_progress", decided_by_name=sess.user.full_name,
                )
                db.add(bd)
                await db.flush()
                a.linked_decision_id = bd.id
            a.status = "done"
            db.add(CaseEvent(
                organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
                event_type="action.approved", summary=f"Đã duyệt & ghi nhận: {a.title[:110]}",
            ))
            execution_log.append({
                "action_id": a.id, "title": a.title, "action_type": a.action_type,
                "outcome": "Đã duyệt & ghi nhận Quyết định BGĐ" if a.traffic_light == "red" else "Đã duyệt phiếu",
                "status": "done",
                "link": "/executive?tab=decisions" if a.traffic_light == "red" else "/approvals",
            })
        elif a.action_type == "reply":
            sent_note = "Đã ghi nhận bản phản hồi chuẩn"
            to_addr = case.sender_email or _extract_email(case.sender_name)
            if case.source_channel in ("gmail", "mail") and to_addr:
                apps = (sess.org.settings_json or {}).get("oauth_apps") or {}
                g_cfg = apps.get("google") or {}
                if g_cfg.get("client_id"):
                    from ..crypto import unseal
                    g = {"client_id": g_cfg.get("client_id", ""), "client_secret": unseal(g_cfg.get("client_secret_enc", ""))}
                    sres = await google_live.send_gmail_reply(
                        db, sess, g, to_email=to_addr, subject=case.subject,
                        body_text=case.draft_reply, thread_id=case.external_thread_id,
                    )
                    if sres.get("sent"):
                        sent_note = f"Đã gửi email thật tới {to_addr}"
            elif case.source_channel == "telegram_personal" and case.external_thread_id.startswith("tg:"):
                chat_id = case.external_thread_id.split(":", 1)[1]
                tp_cfg = ((sess.org.settings_json or {}).get("oauth_apps") or {}).get("telegram_personal") or {}
                acc = (await db.execute(select(UserConnectedAccount).where(
                    UserConnectedAccount.organization_id == sess.org.id, UserConnectedAccount.user_id == sess.user.id,
                    UserConnectedAccount.provider == "telegram_personal", UserConnectedAccount.status == "connected",
                ))).scalar_one_or_none()
                if acc and acc.access_token_enc and tp_cfg.get("api_id") and tp_cfg.get("api_hash"):
                    try:
                        await telegram_mtproto.send_message(int(tp_cfg["api_id"]), tp_cfg["api_hash"], unseal(acc.access_token_enc), chat_id, case.draft_reply)
                        sent_note = "Đã gửi tin Telegram thật"
                    except Exception:
                        pass
            a.status = "done"
            db.add(CaseEvent(
                organization_id=sess.org.id, case_id=case.id, actor_name=sess.user.full_name,
                event_type="action.reply_sent", summary=sent_note,
            ))
            execution_log.append({"action_id": a.id, "title": a.title, "action_type": a.action_type, "outcome": sent_note, "status": "done", "link": "/inbox"})

    # Recompute Case stage
    if all(a.status in ("done", "rejected") for a in actions):
        case.stage = "done"
        db.add(CaseEvent(
            organization_id=sess.org.id, case_id=case.id, actor_name="Hệ thống",
            event_type="case.closed", summary="Đóng vòng hồ sơ hoàn tất 100%",
        ))
    elif any(a.status == "executed" for a in actions):
        case.stage = "execute"
    else:
        case.stage = "approve"

    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="work_case.execute", resource_type="work_case", resource_id=case.case_code,
        metadata_json={"decision": body.decision, "action_ids": list(target_ids)},
    ))
    await db.commit()
    events = (await db.execute(select(CaseEvent).where(CaseEvent.case_id == case.id).order_by(CaseEvent.id.desc()))).scalars().all()
    cust = await db.get(Customer, case.customer_id) if case.customer_id else None
    return {"ok": True, "case": _case_dict(case, actions, events, cust.name if cust else ""), "execution_log": execution_log}


# ---------------------------------------------------------------- AI Memory & Jobs (Bộ nhớ AI & Tác vụ AI)
@router.get("/ai-memory")
async def list_ai_memory(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AiMemoryItem).where(AiMemoryItem.organization_id == sess.org.id).order_by(AiMemoryItem.id.desc()))).scalars().all()
    return {"items": [{"id": r.id, "title": r.title, "content": r.content, "project_code": r.project_code, "scope": r.scope, "created_at": _iso(r.created_at)} for r in rows]}


class MemoryCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    content: str = Field(min_length=2, max_length=2000)
    project_code: str = ""
    scope: str = "personal"


@router.post("/ai-memory")
async def create_ai_memory(body: MemoryCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = AiMemoryItem(
        organization_id=sess.org.id, user_id=sess.user.id,
        title=body.title.strip(), content=body.content.strip(),
        project_code=body.project_code.strip(), scope=body.scope,
    )
    db.add(m)
    await db.commit()
    await db.refresh(m)
    return {"item": {"id": m.id, "title": m.title, "content": m.content, "project_code": m.project_code, "scope": m.scope}}


@router.delete("/ai-memory/{item_id}")
async def delete_ai_memory(item_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(AiMemoryItem).where(AiMemoryItem.id == item_id, AiMemoryItem.organization_id == sess.org.id))).scalar_one_or_none()
    if m:
        await db.delete(m)
        await db.commit()
    return {"ok": True}


@router.get("/ai-jobs")
async def list_ai_jobs(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AiJobRun).where(AiJobRun.organization_id == sess.org.id).order_by(AiJobRun.id.desc()).limit(25))).scalars().all()
    return {"jobs": [{"id": r.id, "job_type": r.job_type, "model_label": r.model_label, "prompt": r.prompt, "status": r.status, "result_text": r.result_text, "created_at": _iso(r.created_at)} for r in rows]}


class JobCreate(BaseModel):
    job_type: str = "Phân tích dữ liệu"
    model_label: str = "RunIn Core"
    prompt: str = Field(min_length=3, max_length=1500)


@router.post("/ai-jobs")
async def run_ai_job(body: JobCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    result_text = await orchestrate_ai_job(db, sess, body.job_type, body.prompt)
    j = AiJobRun(
        organization_id=sess.org.id, user_id=sess.user.id,
        job_type=body.job_type, model_label=settings.llm_model_label,
        prompt=body.prompt.strip(), status="done", result_text=result_text,
    )
    db.add(j)
    await db.commit()
    await db.refresh(j)
    return {"job": {"id": j.id, "job_type": j.job_type, "model_label": j.model_label, "prompt": j.prompt, "status": j.status, "result_text": j.result_text, "created_at": _iso(j.created_at)}}


# ---------------------------------------------------------------- Kênh nhóm (Team Channels, Bản tin AI & DLP Bảo vệ)
DEFAULT_CHANNELS = [
    {"id": "ch-thong-bao", "group": "Thông báo", "name": "Thông báo toàn công ty", "members": 28, "agents": 1},
    {"id": "ch-bach-mai", "group": "Dự án", "name": "Dự án Kiosk Bạch Mai", "members": 6, "agents": 2},
    {"id": "ch-kinh-doanh", "group": "Phòng ban", "name": "Phòng Kinh doanh & Báo giá", "members": 8, "agents": 1},
    {"id": "ch-doi-tac", "group": "Đối tác", "name": "Kênh Đối tác Triển khai", "members": 5, "agents": 1},
]


@router.get("/inbox/channels")
async def list_channels(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    msgs = (
        await db.execute(
            select(InboxMessage).where(InboxMessage.organization_id == sess.org.id, InboxMessage.source == "channel")
            .order_by(InboxMessage.id.asc())
        )
    ).scalars().all()
    if not msgs:
        seed_msgs = [
            ("ch-bach-mai", "Đã chốt lịch lắp đặt đợt 1 gồm 04 Kiosk tại Bệnh viện Bạch Mai, cần đặt bổ sung 01 bộ trước 25/12."),
            ("ch-bach-mai", "Vấn đề: Khách hàng đề nghị chiết khấu 12%, vượt trần 10% nên đã tách ngoại lệ trình CEO."),
            ("ch-kinh-doanh", "Cam kết: Phòng Kinh doanh cập nhật đủ bảng giá và biên lợi nhuận ≥ 15% trước 17h hôm nay."),
        ]
        for ch_id, body_txt in seed_msgs:
            db.add(InboxMessage(
                organization_id=sess.org.id, source="channel", sender_name=sess.user.full_name,
                sender_title="Kênh nhóm", subject=ch_id, body=body_txt, is_unread=True, linked_project=ch_id,
            ))
        await db.commit()
        msgs = (
            await db.execute(
                select(InboxMessage).where(InboxMessage.organization_id == sess.org.id, InboxMessage.source == "channel")
                .order_by(InboxMessage.id.asc())
            )
        ).scalars().all()

    by_ch = {}
    for m in msgs:
        key = m.linked_project or "ch-bach-mai"
        by_ch.setdefault(key, []).append({
            "id": m.id, "sender_name": m.sender_name, "body": m.body,
            "is_unread": m.is_unread, "created_at": _iso(m.created_at),
        })
    return {"channels": DEFAULT_CHANNELS, "messages_by_channel": by_ch}


class ChannelMsgBody(BaseModel):
    channel_id: str = "ch-bach-mai"
    body: str = Field(min_length=1, max_length=2000)


@router.post("/inbox/channels/message")
async def post_channel_message(body: ChannelMsgBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = InboxMessage(
        organization_id=sess.org.id, source="channel",
        sender_name=sess.user.full_name, sender_title=sess.user.title or "Thành viên",
        subject=body.channel_id, body=body.body.strip(), is_unread=False, linked_project=body.channel_id,
    )
    db.add(m)
    agent_reply_msg = None
    if "@" in body.body:
        rep = await orchestrate_channel_mention(db, sess, body.channel_id, body.body)
        if rep:
            rm = InboxMessage(
                organization_id=sess.org.id, source="channel",
                sender_name=rep["agent_name"], sender_title="Trợ lý AI Local",
                subject=body.channel_id, body=rep["reply"], is_unread=False, linked_project=body.channel_id,
            )
            db.add(rm)
            await db.flush()
            agent_reply_msg = {"id": rm.id, "sender_name": rm.sender_name, "body": rm.body}
    await db.commit()
    await db.refresh(m)
    return {
        "message": {"id": m.id, "sender_name": m.sender_name, "body": m.body, "is_unread": False, "created_at": _iso(m.created_at)},
        "agent_reply": agent_reply_msg,
    }


@router.post("/inbox/channels/{channel_id}/ai-bulletin")
async def channel_ai_bulletin(channel_id: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    msgs = (
        await db.execute(
            select(InboxMessage).where(
                InboxMessage.organization_id == sess.org.id, InboxMessage.source == "channel",
                InboxMessage.linked_project == channel_id,
            ).order_by(InboxMessage.id.desc()).limit(30)
        )
    ).scalars().all()
    ai_res = await orchestrate_channel_bulletin(db, sess, msgs)
    if ai_res is not None:
        return {"channel_id": channel_id, **ai_res}
    commitments, decisions, issues = [], [], []
    for m in msgs:
        nl = normalize(m.body)
        if "quyet dinh" in nl or "da chot" in nl or "chot " in nl:
            decisions.append(m.body)
        elif "van de" in nl or "vuong" in nl or "vuot" in nl or "cham" in nl:
            issues.append(m.body)
        else:
            commitments.append(m.body)
    return {"channel_id": channel_id, "commitments": commitments, "decisions": decisions, "issues": issues}


class DlpCheckBody(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


@router.post("/inbox/channels/dlp-check")
async def channel_dlp_check(body: DlpCheckBody):
    blocked = bool(RESTRICTED.search(normalize(body.text)))
    has_money = bool(re.search(r"(\d+\s*(?:tỷ|triệu|tr|đ|vnd))", body.text.lower()))
    return {
        "blocked": blocked,
        "has_sensitive_numbers": has_money,
        "verdict": "CHẶN: Chứa từ khóa nhạy cảm / vượt quyền" if blocked else ("CẢNH BÁO: Có số liệu tài chính — áp dụng chế độ ẩn chi tiết khi chia sẻ ngoài" if has_money else "AN TOÀN: Cho phép gửi trong kênh"),
    }
