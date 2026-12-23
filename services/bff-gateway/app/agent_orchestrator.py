"""Unified Local AI Agent Orchestrator for RunIn.One.

Routes every platform workflow (Chat, WorkCase, Workflows, Routines, Listening,
Inbox Triage, Team Channels @Agent, AI Bulletin, AI Jobs) through local/configured
LLM agents with org memory, RAG grounding, live DB snapshot, and TokenUsageLog finops.
"""

from datetime import datetime, timezone
import json
import re

import httpx
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from .auth import Session
from .config import settings
from .models import (
    AgentProfile, AiJobRun, AiMemoryItem, AuditLog,
    Customer, InboxMessage, ServiceRequest, TokenUsageLog, WorkCase, WorkTask,
)
from .rag import hybrid_search
from .routers.governance import build_deterministic_guardrail
from .routers.workspace import normalize


def pick_specialist_agent(text: str) -> tuple[str, str]:
    """Select the most suitable specialist agent based on Vietnamese business keywords."""
    n = normalize(text)
    if any(k in n for k in ("bao gia", "chiet khau", "kiosk", "khach hang", "zalo", "ban hang")):
        return "sales_zalo", "Agent Kinh doanh & Zalo"
    if any(k in n for k in ("tam ung", "cong no", "hoa don", "chi phi", "thanh toan", "tai chinh")):
        return "finance_misa", "Agent Kế toán & Công nợ"
    if any(k in n for k in ("dau thau", "ho so thau", "stem", "goi thau")):
        return "tender_docs", "Agent Đấu thầu & Hồ sơ"
    if any(k in n for k in ("nhan su", "nghi phep", "noi quy", "tuyen dung")):
        return "hr_admin", "Agent Hành chính – Nhân sự"
    if any(k in n for k in ("su co", "bao mat", "cntt", "iso", "server", "he thong")):
        return "it_security", "Agent CNTT & An toàn TT"
    return "exec_brief", "Agent Điều phối & BGĐ"


async def load_org_memory(db: AsyncSession, org_id: int, limit: int = 5) -> str:
    """Load active organization memory rules from AiMemoryItem."""
    rows = (
        await db.execute(
            select(AiMemoryItem)
            .where(AiMemoryItem.organization_id == org_id)
            .order_by(AiMemoryItem.id.desc())
            .limit(limit)
        )
    ).scalars().all()
    if not rows:
        return ""
    lines = [f"- {r.title}: {r.content[:180]}" for r in rows]
    return "Quy tắc & Bộ nhớ tổ chức đang áp dụng:\n" + "\n".join(lines)


async def build_live_org_snapshot(db: AsyncSession, sess: Session) -> str:
    """Compact live database snapshot (RBAC-aware) with concrete customer figures."""
    org_id = sess.org.id
    custs = (await db.execute(select(Customer).where(Customer.organization_id == org_id).order_by(Customer.id).limit(5))).scalars().all()
    open_cases = (await db.execute(select(func.count()).select_from(WorkCase).where(WorkCase.organization_id == org_id, WorkCase.stage != "done"))).scalar_one()
    pending_req = (await db.execute(select(func.count()).select_from(ServiceRequest).where(ServiceRequest.organization_id == org_id, ServiceRequest.status == "pending"))).scalar_one()
    open_tasks = (await db.execute(select(func.count()).select_from(WorkTask).where(WorkTask.organization_id == org_id, WorkTask.status != "done"))).scalar_one()

    cust_summary = ", ".join(
        f"{c.name} (báo giá mở {c.active_quotes_vnd:,.0f}đ".replace(",", ".")
        + (f", quá hạn {c.debt_overdue_vnd:,.0f}đ".replace(",", ".") if (sess.role != "staff" and c.debt_overdue_vnd > 0) else "")
        + ")"
        for c in custs
    )
    parts = [
        f"Khách hàng ({len(custs)}): {cust_summary}" if cust_summary else "Khách hàng: 0",
        f"WorkCase đang xử lý: {open_cases}",
        f"Phiếu chờ duyệt: {pending_req}",
        f"Công việc chưa xong: {open_tasks}",
    ]
    max_snap = 900 if settings.ai_mode == "local" else 1500
    return ("DỮ LIỆU DOANH NGHIỆP THẬT HIỆN TẠI: " + " | ".join(parts))[:max_snap]


def _extract_json_obj(raw: str) -> dict | None:
    m = re.search(r"\{[\s\S]*\}", raw or "")
    if not m:
        return None
    try:
        obj = json.loads(m.group(0))
        return obj if isinstance(obj, dict) else None
    except Exception:
        return None


async def call_local_agent(
    db: AsyncSession,
    sess: Session,
    *,
    agent_key: str,
    system_role: str,
    user_prompt: str,
    max_tokens: int = 380,
    temperature: float = 0.15,
    timeout: int = 45,
    include_memory: bool = True,
    include_rag: bool = False,
    rag_query: str = "",
    expect_json: bool = False,
    prefer_local: bool = False,
) -> dict:
    """Invoke a configured Agent via LiteLLM (Hybrid/Local/Cloud) and log TokenUsageLog."""
    if settings.ai_mode not in ("local", "hybrid") and not settings.openai_api_key:
        return {"ok": False, "error": "AI chưa bật"}

    ag = (
        await db.execute(
            select(AgentProfile).where(
                AgentProfile.organization_id == sess.org.id,
                AgentProfile.agent_key == agent_key,
            )
        )
    ).scalar_one_or_none()
    ag_name = ag.name if ag else agent_key
    ag_prompt = (ag.system_prompt or "").strip() if ag else ""

    mem_txt = await load_org_memory(db, sess.org.id) if include_memory else ""
    citations = []
    rag_txt = ""
    if include_rag and (rag_query or user_prompt):
        rag_res = await hybrid_search(db, sess, (rag_query or user_prompt)[:300], limit=2)
        citations = rag_res.get("citations", [])
        if citations:
            rag_txt = "Tài liệu nội bộ:\n" + "\n".join(
                f"[{c['n']}] {c['document_title']} ({c['section_title']}): {c['excerpt'][:220]}"
                for c in citations
            )

    sys_parts = [f"Bạn là {ag_name} của {sess.org.name}. {system_role}"]
    if ag_prompt:
        sys_parts.append(ag_prompt)
    if mem_txt:
        sys_parts.append(mem_txt)
    if rag_txt:
        sys_parts.append(rag_txt)

    guard_txt = build_deterministic_guardrail(user_prompt, sess.org.settings_json)
    if guard_txt:
        sys_parts.append(
            guard_txt
            + "\nBẮT BUỘC dùng đúng kết luận toán học/ngưỡng ở trên, KHÔNG được tự đảo ngược so sánh số học (> hoặc <). "
            + "Lưu ý: công nợ = 0 đ nghĩa là không có nợ quá hạn (tốt), không phải thiếu số dư."
        )

    use_cloud = (
        settings.ai_mode in ("cloud", "hybrid")
        and bool(settings.openai_api_key)
        and not prefer_local
    )
    model_alias = "runin-cloud" if use_cloud else "runin-local"
    route = "cloud" if use_cloud else "local"
    model_label = settings.cloud_model_label if use_cloud else settings.local_model_label

    try:
        async with httpx.AsyncClient(timeout=timeout) as cl:
            r = await cl.post(
                settings.litellm_url + "/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                json={
                    "model": model_alias,
                    "messages": [
                        {"role": "system", "content": "\n\n".join(sys_parts)},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                },
            )
            if r.status_code != 200 and use_cloud and settings.local_llm_url:
                model_alias = "runin-local"
                route = "local"
                model_label = settings.local_model_label
                r = await cl.post(
                    settings.litellm_url + "/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                    json={
                        "model": model_alias,
                        "messages": [
                            {"role": "system", "content": "\n\n".join(sys_parts)},
                            {"role": "user", "content": user_prompt},
                        ],
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    },
                )
        if r.status_code != 200:
            return {"ok": False, "error": f"LLM HTTP {r.status_code}", "agent_name": ag_name}
        data = r.json()
        content = (((data.get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
        usage = data.get("usage") or {}
        p_tok = int(usage.get("prompt_tokens") or 0)
        c_tok = int(usage.get("completion_tokens") or 0)
        cost = 0 if route == "local" else round(p_tok * 0.15 + c_tok * 0.60)
        db.add(TokenUsageLog(
            organization_id=sess.org.id,
            user_id=sess.user.id,
            department=sess.user.department,
            agent_key=agent_key,
            model=model_label[:48],
            route_type=route,
            prompt_tokens=p_tok,
            completion_tokens=c_tok,
            cost_usd_micros=cost,
        ))
        parsed = _extract_json_obj(content) if expect_json else None
        return {
            "ok": True,
            "agent_key": agent_key,
            "agent_name": ag_name,
            "content": content,
            "json": parsed,
            "citations": citations,
            "tokens": p_tok + c_tok,
        }
    except Exception as e:
        return {"ok": False, "error": str(e)[:120], "agent_name": ag_name}


async def orchestrate_workcase(
    db: AsyncSession,
    sess: Session,
    *,
    subject: str,
    body: str,
    checks_summary: str,
) -> dict | None:
    """Coordinator Agent analyzes WorkCase semantics, assigns specialists & drafts reply."""
    spec_key, spec_name = pick_specialist_agent(f"{subject} {body}")
    prompt = (
        "Phân tích yêu cầu sau và chỉ trả về JSON thuần (không markdown):\n"
        '{"summary":"tóm tắt 1 câu ngắn gọn","draft_reply":"thư phản hồi tiếng Việt lịch sự 3-4 dòng",'
        '"actions":[{"action_type":"quote_approval|advance_approval|calendar|task","title":"tên đầu việc ngắn","department":"phòng ban"}]}\n\n'
        f"Tiêu đề: {subject[:220]}\nNội dung: {body[:1100]}\nKiểm tra 4 lớp: {checks_summary[:400]}"
    )
    res = await call_local_agent(
        db, sess,
        agent_key=spec_key,
        system_role="Bạn đóng vai Agent Điều phối WorkCase, bóc tách đầu việc đa phòng ban và soạn phản hồi chuẩn mực.",
        user_prompt=prompt,
        max_tokens=420,
        temperature=0.1,
        timeout=45,
        include_memory=True,
        include_rag=False,
        expect_json=True,
    )
    if not res.get("ok") or not res.get("json"):
        return None
    out = dict(res["json"])
    out["coordinator_label"] = f"{spec_name} ({settings.llm_model_label})"
    return out


async def orchestrate_workflow(db: AsyncSession, sess: Session, wf) -> dict:
    """Execute workflow steps using assigned Local AI Agent + live org snapshot + RAG."""
    snapshot = await build_live_org_snapshot(db, sess)
    steps_txt = " -> ".join(f"{i + 1}. {s}" for i, s in enumerate(wf.steps_json or []))
    prompt = (
        f"Thực thi quy trình tự động: {wf.name}\n"
        f"Điều kiện kích hoạt: {wf.trigger_label}\n"
        f"Các bước: {steps_txt}\n\n"
        f"{snapshot}\n\n"
        "Hãy trình bày kết quả thực thi ngắn gọn từng bước bằng tiếng Việt (tối đa 6 dòng), và nếu cần tạo 1 việc tiếp theo thì nêu rõ ở dòng cuối bắt đầu bằng 'VIỆC CẦN LÀM:'."
    )
    res = await call_local_agent(
        db, sess,
        agent_key=wf.agent_key or "sales_zalo",
        system_role="Thực thi quy trình nghiệp vụ dựa trên dữ liệu thật của doanh nghiệp, không bịa số liệu.",
        user_prompt=prompt,
        max_tokens=360,
        temperature=0.15,
        timeout=50,
        include_memory=True,
        include_rag=True,
        rag_query=wf.name,
    )
    agent_name = res.get("agent_name") or (wf.agent_key or "Agent")
    summary = res.get("content") if res.get("ok") and res.get("content") else (
        f"Đã chạy quy trình '{wf.name}' ({steps_txt}) trên dữ liệu tổ chức hiện tại.\n{snapshot}"
    )

    created_task_id = None
    for ln in summary.splitlines():
        if "VIỆC CẦN LÀM:" in ln.upper():
            task_title = ln.split(":", 1)[1].strip()[:180]
            if len(task_title) >= 4:
                t = WorkTask(
                    organization_id=sess.org.id,
                    title=f"[Workflow] {task_title}",
                    assignee_name=sess.user.full_name,
                    priority="medium",
                    due_label="Trong 48 giờ",
                    status="todo",
                    created_by_id=sess.user.id,
                )
                db.add(t)
                await db.flush()
                created_task_id = t.id
            break

    job = AiJobRun(
        organization_id=sess.org.id,
        user_id=sess.user.id,
        job_type=f"Workflow · {wf.name}"[:48],
        model_label=settings.llm_model_label[:48],
        prompt=steps_txt[:500],
        status="done",
        result_text=summary[:2000],
    )
    db.add(job)
    wf.run_count += 1
    wf.last_run_at = datetime.now(timezone.utc)
    db.add(AuditLog(
        organization_id=sess.org.id,
        actor_user_id=sess.user.id,
        actor_role=sess.role,
        action="workflow.run",
        resource_type="workflow",
        resource_id=str(wf.id),
        metadata_json={"name": wf.name, "agent": wf.agent_key, "created_task_id": created_task_id},
    ))
    await db.commit()
    await db.refresh(job)
    trace = [
        {"agent": "Agent Điều phối dữ liệu", "step": "Đọc ngữ cảnh doanh nghiệp & Kho tri thức", "detail": snapshot[:140]},
        {"agent": agent_name, "step": f"Thực thi {len(wf.steps_json or [])} bước quy trình", "detail": (summary.splitlines()[0] if summary else wf.name)[:140]},
    ]
    if created_task_id:
        trace.append({"agent": "Agent Giao việc", "step": f"Tạo công việc WorkTask #{created_task_id}", "detail": "Đã lưu vào bảng Công việc & ghi vết AuditLog"})
    trace.append({"agent": "Agent Kiểm soát", "step": "Lưu nhật ký AiJobRun & FinOps", "detail": f"Hoàn tất lượt chạy #{wf.run_count}"})

    return {
        "ok": True,
        "run_count": wf.run_count,
        "last_run_at": wf.last_run_at.isoformat() if wf.last_run_at else None,
        "agent_name": agent_name,
        "summary": summary,
        "job_id": job.id,
        "created_task_id": created_task_id,
        "trace": trace,
    }


async def orchestrate_routine(db: AsyncSession, sess: Session, rt) -> dict:
    """Execute routine prompt using assigned Local AI Agent and deliver report to Inbox."""
    snapshot = await build_live_org_snapshot(db, sess)
    prompt = (
        f"Lịch tự động: {rt.name} ({rt.schedule_label})\n"
        f"Yêu cầu: {rt.prompt}\n\n"
        f"{snapshot}\n\n"
        "Hãy viết báo cáo tổng hợp ngắn gọn, rõ số liệu, tiếng Việt (4-6 dòng) để gửi vào Hộp thư."
    )
    res = await call_local_agent(
        db, sess,
        agent_key=rt.agent_key or "exec_brief",
        system_role="Tổng hợp báo cáo điều hành định kỳ chính xác từ dữ liệu thực tế.",
        user_prompt=prompt,
        max_tokens=260 if settings.ai_mode == "local" else 360,
        temperature=0.15,
        timeout=50,
        include_memory=True,
        include_rag=True,
        rag_query=rt.prompt,
    )
    agent_name = res.get("agent_name") or (rt.agent_key or "Agent")
    summary = res.get("content") if res.get("ok") and res.get("content") else (
        f"Báo cáo lịch '{rt.name}':\n{snapshot}"
    )

    msg = InboxMessage(
        organization_id=sess.org.id,
        source="internal",
        sender_name=f"AI Agent · {agent_name}",
        sender_title=rt.schedule_label,
        subject=f"[Báo cáo tự động] {rt.name}",
        body=summary[:3500],
        is_unread=True,
        linked_project="",
    )
    db.add(msg)
    job = AiJobRun(
        organization_id=sess.org.id,
        user_id=sess.user.id,
        job_type=f"Routine · {rt.name}"[:48],
        model_label=settings.llm_model_label[:48],
        prompt=rt.prompt[:500],
        status="done",
        result_text=summary[:2000],
    )
    db.add(job)
    rt.last_run_at = datetime.now(timezone.utc)
    rt.last_status = "completed"
    db.add(AuditLog(
        organization_id=sess.org.id,
        actor_user_id=sess.user.id,
        actor_role=sess.role,
        action="routine.run",
        resource_type="routine",
        resource_id=str(rt.id),
        metadata_json={"name": rt.name, "agent": rt.agent_key},
    ))
    await db.commit()
    await db.refresh(msg)
    await db.refresh(job)
    trace = [
        {"agent": "Agent Giám sát dữ liệu", "step": "Quét công nợ, hồ sơ WorkCase & phiếu tồn đọng", "detail": snapshot[:140]},
        {"agent": agent_name, "step": f"Tổng hợp báo cáo: {rt.name}", "detail": (summary.splitlines()[0] if summary else rt.name)[:140]},
        {"agent": "Agent Phân phối", "step": f"Gửi [Báo cáo tự động] vào Hộp thư (#{msg.id})", "detail": "Sẵn sàng xem trực tiếp tại /inbox"},
    ]

    return {
        "ok": True,
        "last_status": rt.last_status,
        "last_run_at": rt.last_run_at.isoformat() if rt.last_run_at else None,
        "agent_name": agent_name,
        "summary": summary,
        "job_id": job.id,
        "inbox_message_id": msg.id,
        "trace": trace,
    }


async def orchestrate_inbox_summary(db: AsyncSession, sess: Session, msg: InboxMessage, exc_note: str) -> dict | None:
    """Summarize an InboxMessage with Local AI Agent."""
    spec_key, _ = pick_specialist_agent(f"{msg.subject} {msg.body}")
    prompt = (
        "Tóm tắt thư sau bằng tiếng Việt và chỉ trả về JSON thuần:\n"
        '{"summary":"tóm tắt 1-2 câu trọng tâm","suggested_action":"đề xuất bước xử lý tiếp theo 1 câu"}\n\n'
        f"Người gửi: {msg.sender_name}\nTiêu đề: {msg.subject[:200]}\nNội dung: {msg.body[:900]}\n"
        + (f"Cảnh báo quy chế: {exc_note}" if exc_note else "")
    )
    res = await call_local_agent(
        db, sess, agent_key=spec_key,
        system_role="Tóm tắt thư nghiệp vụ chính xác và gợi ý hành động tiếp theo.",
        user_prompt=prompt, max_tokens=200 if settings.ai_mode == "local" else 240, temperature=0.1, timeout=35,
        include_memory=False, expect_json=True,
    )
    if not res.get("ok") or not res.get("json"):
        return None
    await db.commit()
    return res["json"]


async def orchestrate_inbox_triage_task(db: AsyncSession, sess: Session, msg: InboxMessage) -> dict | None:
    """Extract clean task title and priority from an InboxMessage."""
    spec_key, _ = pick_specialist_agent(f"{msg.subject} {msg.body}")
    prompt = (
        "Chuyển thư sau thành 1 đầu việc cụ thể và chỉ trả về JSON thuần:\n"
        '{"title":"tên đầu việc ngắn gọn <= 90 ký tự","priority":"high|medium|low"}\n\n'
        f"Tiêu đề: {msg.subject[:200]}\nNội dung: {msg.body[:700]}"
    )
    res = await call_local_agent(
        db, sess, agent_key=spec_key,
        system_role="Rút trích đầu việc rõ ràng từ email/tin nhắn.",
        user_prompt=prompt, max_tokens=150, temperature=0.1, timeout=30,
        include_memory=False, expect_json=True,
    )
    if not res.get("ok") or not res.get("json"):
        return None
    return res["json"]


async def orchestrate_channel_bulletin(db: AsyncSession, sess: Session, msgs: list[InboxMessage]) -> dict | None:
    """Classify recent channel messages into decisions, commitments, and issues."""
    if not msgs:
        return {"decisions": [], "commitments": [], "issues": []}
    joined = "\n".join(f"- {m.sender_name}: {m.body[:220]}" for m in msgs[:12])
    prompt = (
        "Phân loại các tin nhắn nhóm sau và chỉ trả về JSON thuần:\n"
        '{"decisions":["..."],"commitments":["..."],"issues":["..."]}\n\n'
        f"Tin nhắn:\n{joined}"
    )
    res = await call_local_agent(
        db, sess, agent_key="exec_brief",
        system_role="Tổng hợp Bản tin AI cho kênh nhóm: tách Quyết định, Cam kết, và Vấn đề.",
        user_prompt=prompt, max_tokens=220 if settings.ai_mode == "local" else 320, temperature=0.1, timeout=40,
        include_memory=False, expect_json=True,
    )
    if not res.get("ok") or not res.get("json"):
        return None
    await db.commit()
    j = res["json"]
    return {
        "decisions": [str(x) for x in (j.get("decisions") or [])][:5],
        "commitments": [str(x) for x in (j.get("commitments") or [])][:5],
        "issues": [str(x) for x in (j.get("issues") or [])][:5],
    }


async def orchestrate_channel_mention(db: AsyncSession, sess: Session, channel_id: str, body_text: str) -> dict | None:
    """Respond to @mention in Team Channels using specialist Local Agent + RAG + Snapshot."""
    spec_key, _ = pick_specialist_agent(body_text)
    snapshot = await build_live_org_snapshot(db, sess)
    prompt = (
        f"Kênh nhóm: {channel_id}\n{snapshot}\n"
        f"Thành viên {sess.user.full_name} vừa nhắn: {body_text[:600]}\n\n"
        "TRẢ LỜI NGAY BẰNG SỐ LIỆU THẬT TỪ DỮ LIỆU & TÀI LIỆU BÊN DƯỚI "
        "(tuyệt đối KHÔNG nói 'tôi sẽ kiểm tra sau' hay 'đang kiểm tra'). "
        "Nêu rõ số liệu khách hàng, điều kiện quy chế COS-BOD-03 và hành động đề xuất trong 3-4 câu ngắn gọn."
    )
    res = await call_local_agent(
        db, sess, agent_key=spec_key,
        system_role="Trợ lý AI tham gia kênh nhóm dự án, trả lời ngắn gọn, bám sát tài liệu và dữ liệu thật.",
        user_prompt=prompt, max_tokens=240, temperature=0.2, timeout=40,
        include_memory=True, include_rag=True, rag_query=body_text,
    )
    if not res.get("ok") or not res.get("content"):
        return None
    return {"agent_name": f"AI Agent · {res['agent_name']}", "reply": res["content"]}


async def orchestrate_ai_job(db: AsyncSession, sess: Session, job_type: str, prompt_text: str) -> str:
    """Run an ad-hoc AI Job using specialist Local Agent + RAG + Live Snapshot."""
    spec_key, _ = pick_specialist_agent(f"{job_type} {prompt_text}")
    snapshot = await build_live_org_snapshot(db, sess)
    prompt = (
        f"Loại tác vụ: {job_type}\n{snapshot}\n\n"
        f"Yêu cầu: {prompt_text}\n"
        "Hãy phân tích và trả lời chi tiết bằng tiếng Việt, trích dẫn [1], [2] nếu dùng tài liệu."
    )
    res = await call_local_agent(
        db, sess, agent_key=spec_key,
        system_role="Thực hiện tác vụ phân tích chuyên sâu trên dữ liệu nội bộ.",
        user_prompt=prompt, max_tokens=400, temperature=0.15, timeout=50,
        include_memory=True, include_rag=True, rag_query=prompt_text,
    )
    if res.get("ok") and res.get("content"):
        cits = res.get("citations") or []
        txt = res["content"]
        if cits:
            txt += "\n\nCăn cứ trích dẫn: " + " · ".join(f"[{c['n']}] {c['document_title']}" for c in cits)
        return txt
    rag_res = await hybrid_search(db, sess, prompt_text, limit=3)
    cits = rag_res.get("citations", [])
    fallback = rag_res.get("grounded_answer") or "Đã chạy tác vụ phân tích trên dữ liệu tổ chức."
    if cits:
        fallback += "\n\nCăn cứ trích dẫn: " + " · ".join(f"[{c['n']}] {c['document_title']}" for c in cits)
    return fallback
