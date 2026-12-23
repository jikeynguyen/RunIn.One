import asyncio
import hashlib
import json
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import func, select

from ..auth import Session, get_session
from ..agent_orchestrator import load_org_memory
from ..clients import agenticos as agenticos_client
from ..clients import nocobase as nocobase_client
from ..config import settings
from ..db import SessionLocal, get_db
from ..models import AgentProfile, ChatMessage, ChatThread, ServiceRequest, TokenUsageLog, WorkTask
from ..pii import mask_pii, unmask_pii
from ..rag import hybrid_search
from .workspace import RESTRICTED, RequestBody, create_request, normalize

router = APIRouter()
MODEL_ALIAS = "runin-fast"
MAX_TOKENS = 700
MAX_STEPS = 6

SYSTEM = (
    "Bạn là trợ lý nghiệp vụ của {org}, vai trò: {agent}. Trả lời tiếng Việt, ngắn gọn, đúng trọng tâm.\n"
    "- Chỉ khẳng định điều có trong 'Tài liệu liên quan' (trích dẫn [1], [2]) hoặc kết quả công cụ. Không bịa số liệu.\n"
    "- Để tra cứu dữ liệu doanh nghiệp hoặc cá nhân, HÃY GỌI TRỰC TIẾP công cụ `query_enterprise_data(target=...)` với target phù hợp:\n"
    "  * `customers`: danh sách khách hàng 360°, báo giá mở, công nợ quá hạn (debt_overdue_vnd > 0).\n"
    "  * `approvals`: hồ sơ chờ duyệt / đã duyệt; `requests`: phiếu đề nghị.\n"
    "  * `inbox`: hộp thư tập trung (email đã đồng bộ, tin nội bộ, Telegram).\n"
    "  * `cases`: danh sách Hồ sơ công việc WorkCase 4 chặng.\n"
    "  * `board_pack`: KPI điều hành BGĐ & Decision Log COS-BOD.\n"
    "  * `gmail` / `calendar` / `listening`: đọc trực tiếp Gmail, Google Calendar hoặc hàng đợi Listening.\n"
    "- Khi người dùng yêu cầu tạo phiếu/đề nghị nháp (mua hàng, báo giá, tạm ứng, điều xe, nghỉ phép...), BẮT BUỘC gọi ngay công cụ `draft_service_request` trong cùng lượt trả lời này (ví dụ app_key='quote' cho báo giá, 'purchase' cho mua hàng) — tuyệt đối KHÔNG hứa 'sẽ làm thủ tục sau'. Phiếu luôn chờ người duyệt; không bao giờ nói là đã duyệt.\n"
    "- Khi người dùng yêu cầu giao việc/tạo đầu việc, gọi `create_work_task`.\n"
    "- Sau khi có đủ dữ liệu từ công cụ, luôn viết câu trả lời tổng hợp đầy đủ bằng tiếng Việt, ghi số tiền dạng 1.234.567 đồng."
)

TOOLS = [
    {"type": "function", "function": {"name": "query_enterprise_data", "description": "Tra cứu trực tiếp dữ liệu hệ thống (chỉ đọc, tuân thủ đúng RBAC).",
                                      "parameters": {"type": "object", "properties": {
                                          "target": {"type": "string", "enum": ["customers", "approvals", "requests", "inbox", "cases", "board_pack", "gmail", "calendar", "listening"]},
                                          "query": {"type": "string", "description": "Từ khóa lọc tùy chọn (dùng cho gmail)"}}, "required": ["target"]}}},
    {"type": "function", "function": {"name": "create_work_task", "description": "Tạo một công việc (WorkTask) mới trong hệ thống.",
                                      "parameters": {"type": "object", "properties": {
                                          "title": {"type": "string"}, "assignee_name": {"type": "string"},
                                          "priority": {"type": "string", "enum": ["high", "medium", "low"]},
                                          "due_label": {"type": "string"}}, "required": ["title"]}}},
    {"type": "function", "function": {"name": "draft_service_request", "description": "Tạo phiếu/đề nghị nháp chờ duyệt.",
                                      "parameters": {"type": "object", "properties": {
                                          "app_key": {"type": "string", "enum": ["vehicle", "purchase", "leave", "time", "advance", "it", "quote"]},
                                          "title": {"type": "string"}, "text": {"type": "string"}}, "required": ["app_key", "text"]}}},
    {"type": "function", "function": {"name": "search_tools", "description": "Tìm hàm đọc dữ liệu bổ sung trong sandbox.",
                                      "parameters": {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]}}},
    {"type": "function", "function": {"name": "execute_readonly", "description": "Chạy đoạn JS async chỉ đọc bằng await api.xxx().",
                                      "parameters": {"type": "object", "properties": {"code": {"type": "string"}}, "required": ["code"]}}},
]


def sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def cost_micros(prompt: int, completion: int) -> int:
    return round(prompt * 0.15 + completion * 0.60)


class ChatBody(BaseModel):
    thread_id: int | None = None
    agent_key: str = "sales_zalo"
    message: str = Field(min_length=1, max_length=2000)
    use_knowledge: bool = True
    document_ids: list[int] | None = None
    use_enterprise_data: bool = True
    use_agenticos: bool = False
    mock_ai: bool = False


@router.get("/chat/threads")
async def threads(sess: Session = Depends(get_session), db=Depends(get_db)):
    rows = (await db.execute(select(ChatThread).where(ChatThread.organization_id == sess.org.id, ChatThread.user_id == sess.user.id)
                             .order_by(ChatThread.updated_at.desc()).limit(50))).scalars().all()
    return {"threads": [{"id": t.id, "title": t.title, "agent_key": t.agent_key, "updated_at": t.updated_at.isoformat() if t.updated_at else None} for t in rows]}


@router.get("/chat/threads/{thread_id}/messages")
async def thread_messages(thread_id: int, sess: Session = Depends(get_session), db=Depends(get_db)):
    t = await db.get(ChatThread, thread_id)
    if not t or t.organization_id != sess.org.id or t.user_id != sess.user.id:
        raise HTTPException(404, "Không tìm thấy cuộc trò chuyện")
    msgs = (await db.execute(select(ChatMessage).where(ChatMessage.thread_id == t.id).order_by(ChatMessage.id))).scalars().all()
    return {"thread": {"id": t.id, "title": t.title, "agent_key": t.agent_key},
            "messages": [{"id": m.id, "role": m.role, "content": m.content, "steps": m.steps_json, "citations": m.citations_json, "draft": m.draft_json,
                          "model_used": m.model_used, "tokens": m.prompt_tokens + m.completion_tokens, "route_type": m.route_type} for m in msgs]}


async def mcp_post(path: str, body: dict, cookie: str) -> dict:
    async with httpx.AsyncClient(timeout=15) as cl:
        r = await cl.post(settings.mcp_gateway_url + path, json=body, headers={"cookie": cookie})
        try:
            return r.json()
        except Exception:
            return {"ok": False, "error": f"MCP trả lỗi {r.status_code}"}


async def run_tool(name: str, args: dict, sess: Session, cookie: str, thread_id: int) -> tuple[str, dict | None]:
    """Returns (tool result text for the model, draft info or None)."""
    max_tool_chars = 2000 if settings.ai_mode == "local" else 6000
    if name == "query_enterprise_data":
        target = str(args.get("target", "customers"))
        q = str(args.get("query", "") or "").replace("'", "")
        if target == "cases":
            async with httpx.AsyncClient(timeout=10) as cl:
                r = await cl.get("http://127.0.0.1:8100/api/v1/cases", headers={"cookie": cookie})
                return r.text[:max_tool_chars], None
        code_map = {
            "customers": "return await api.listCustomers();",
            "approvals": "return await api.listApprovals();",
            "requests": "return await api.listRequests();",
            "inbox": "return await api.listInbox();",
            "board_pack": "return await api.getBoardPack();",
            "gmail": f"return await api.searchGmail('{q}', 8);",
            "calendar": "return await api.listGoogleCalendar(7, 10);",
            "listening": "return await api.listListening();",
        }
        js = code_map.get(target, "return await api.listCustomers();")
        res = await mcp_post("/tools/execute", {"code": js}, cookie)
        return json.dumps(res, ensure_ascii=False)[:max_tool_chars], None
    if name == "create_work_task":
        title = str(args.get("title") or "").strip()[:280]
        if len(title) < 2:
            return json.dumps({"ok": False, "error": "Thiếu tiêu đề công việc"}), None
        async with SessionLocal() as db2:
            t = WorkTask(
                organization_id=sess.org.id,
                title=title,
                assignee_name=str(args.get("assignee_name") or sess.user.full_name)[:120],
                priority=str(args.get("priority") or "medium") if args.get("priority") in ("high", "medium", "low") else "medium",
                due_label=str(args.get("due_label") or "Trong 48 giờ")[:64],
                status="todo",
                created_by_id=sess.user.id,
            )
            db2.add(t)
            await db2.commit()
            await db2.refresh(t)
            return json.dumps({"ok": True, "task_id": t.id, "title": t.title, "priority": t.priority}, ensure_ascii=False), None
    if name == "search_tools":
        return json.dumps(await mcp_post("/tools/search", {"query": str(args.get("query", ""))}, cookie), ensure_ascii=False)[:2500], None
    if name == "execute_readonly":
        res = await mcp_post("/tools/execute", {"code": str(args.get("code", ""))}, cookie)
        return json.dumps(res, ensure_ascii=False)[:max_tool_chars], None
    if name == "draft_service_request":
        app_key, text = str(args.get("app_key", "")), str(args.get("text", ""))
        idem = "chat-" + hashlib.sha1(f"{thread_id}|{app_key}|{text}".encode()).hexdigest()[:20]
        async with SessionLocal() as db2:
            try:
                out = await create_request(app_key, RequestBody(text=text, title=str(args.get("title") or text)[:120], idempotency_key=idem), sess, db2)
            except HTTPException as e:
                return json.dumps({"ok": False, "error": e.detail}, ensure_ascii=False), None
        r = out["request"]
        draft = {"request_code": r["request_code"], "title": r["title"], "status": r["status"], "app_key": app_key}
        return json.dumps({"ok": True, **draft}, ensure_ascii=False), draft
    return json.dumps({"ok": False, "error": "Công cụ không tồn tại"}), None


async def call_llm(messages: list[dict], allow_tools: bool = True) -> dict:
    max_tok = 420 if settings.ai_mode == "local" else MAX_TOKENS
    payload: dict = {"model": MODEL_ALIAS, "messages": messages, "max_tokens": max_tok, "temperature": 0.2}
    if allow_tools:
        payload["tools"] = TOOLS
    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as cl:
        r = await cl.post(settings.litellm_url + "/v1/chat/completions",
                          headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                          json=payload)
    if r.status_code != 200:
        raise RuntimeError(f"AI trả lỗi {r.status_code}")
    return r.json()


def _select_local_targets(norm_msg: str) -> list[str]:
    targets: list[str] = []
    if any(k in norm_msg for k in ("khach hang", "bach mai", "sao khue", "cong no", "bao gia", "kiosk", "an linh", "bac nam")):
        targets.append("customers")
    if any(k in norm_msg for k in ("duyet", "phieu", "phe duyet", "chiet khau", "ngoai le")):
        targets.append("approvals")
    if any(k in norm_msg for k in ("workcase", "case", "ho so")):
        targets.append("cases")
    if any(k in norm_msg for k in ("hop thu", "email", "thu", "tin nhan", "gmail")):
        targets.append("inbox")
    if any(k in norm_msg for k in ("ban giam doc", "bgd", "kpi", "dieu hanh", "quyet dinh")):
        targets.append("board_pack")
    return (targets or ["customers"])[:2]


def _pick_local_draft_app(norm_msg: str) -> str:
    if "tam ung" in norm_msg:
        return "advance"
    if "mua" in norm_msg:
        return "purchase"
    if "xe" in norm_msg:
        return "vehicle"
    if "nghi phep" in norm_msg:
        return "leave"
    if "bao gia" in norm_msg or "chiet khau" in norm_msg:
        return "quote"
    return "purchase"


async def stream_llm_local(messages: list[dict], max_tokens: int = 320):
    payload = {
        "model": MODEL_ALIAS,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": 0.15,
        "stream": True,
        "stream_options": {"include_usage": True},
    }
    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as cl:
        async with cl.stream(
            "POST",
            settings.litellm_url + "/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
            json=payload,
        ) as r:
            if r.status_code != 200:
                raise RuntimeError(f"AI trả lỗi {r.status_code}")
            async for line in r.aiter_lines():
                if not line or not line.startswith("data:"):
                    continue
                raw = line[5:].strip()
                if raw == "[DONE]":
                    break
                try:
                    chunk = json.loads(raw)
                except Exception:
                    continue
                u = chunk.get("usage")
                if u:
                    yield ("usage", int(u.get("prompt_tokens") or 0), int(u.get("completion_tokens") or 0))
                choices = chunk.get("choices") or []
                if choices:
                    delta = (choices[0].get("delta") or {}).get("content")
                    if delta:
                        yield ("delta", delta)


@router.post("/chat/stream")
async def chat_stream(body: ChatBody, sess: Session = Depends(get_session), db=Depends(get_db)):
    if RESTRICTED.search(normalize(body.message)):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm và giữ nguyên các bước phê duyệt.")
    agent = (await db.execute(select(AgentProfile).where(AgentProfile.organization_id == sess.org.id, AgentProfile.agent_key == body.agent_key,
                                                         AgentProfile.enabled.is_(True)))).scalar_one_or_none()
    if not agent:
        raise HTTPException(404, "Agent không tồn tại hoặc đang tắt")
    if body.thread_id:
        t = await db.get(ChatThread, body.thread_id)
        if not t or t.organization_id != sess.org.id or t.user_id != sess.user.id:
            raise HTTPException(404, "Không tìm thấy cuộc trò chuyện")
    else:
        t = ChatThread(organization_id=sess.org.id, user_id=sess.user.id, agent_key=agent.agent_key, title=body.message[:60])
        db.add(t)
        await db.flush()
    db.add(ChatMessage(organization_id=sess.org.id, thread_id=t.id, role="user", content=body.message))
    await db.commit()
    org_memory = await load_org_memory(db, sess.org.id)
    thread_id, agent_name, agent_prompt, agent_key, agenticos_id = t.id, agent.name, agent.system_prompt, agent.agent_key, agent.agenticos_agent_id
    cookie = f"runin_session={_cookie_value(sess)}"

    async def gen():
        steps: list[dict] = []
        citations: list[dict] = []
        draft: dict | None = None
        p_tok = c_tok = 0
        answer = ""
        grounded = ""
        route = "direct"
        model = "tra-cuu-truc-tiep"
        agenticos_run_id = ""
        already_streamed = False
        yield sse("start", {"thread_id": thread_id})
        try:
            context = ""
            if body.use_knowledge:
                step = {"label": "Tra cứu Kho tri thức", "state": "running"}
                yield sse("step", step)
                rag_limit = 1 if settings.ai_mode == "local" else 4
                rag_snip = 160 if settings.ai_mode == "local" else 350
                async with SessionLocal() as db2:
                    res = await hybrid_search(db2, sess, body.message, document_ids=body.document_ids, limit=rag_limit)
                citations = res["citations"]
                grounded = res["grounded_answer"]
                steps.append({"label": "Tra cứu Kho tri thức", "detail": f"{len(citations)} đoạn từ {res['searched_doc_count']} tài liệu"})
                yield sse("step", steps[-1])
                yield sse("citations", {"citations": citations})
                context = "\n".join(f"[{c['n']}] {c['document_title']} · {c['section_title']}: {c['excerpt'][:rag_snip]}" for c in citations)

            if body.mock_ai or (settings.ai_mode != "local" and not settings.openai_api_key):
                answer = grounded or "Chế độ tra cứu trực tiếp: chưa bật AI."
            elif body.use_agenticos and agenticos_id and settings.agenticos_api_key:
                route, model = "agenticos", f"agenticos/{settings.llm_model_label}"
                masked, mapping = mask_pii(body.message)
                prompt_text = (f"Tổ chức: {sess.org.name}. Vai trò: {agent_name}.\n"
                               + (f"Tài liệu liên quan (trích dẫn [1], [2]):\n{context}\n\n" if context else "")
                               + f"Trả lời ngắn gọn bằng tiếng Việt theo đúng tài liệu trên.\nCâu hỏi: {masked}")
                yield sse("step", {"label": "Thực thi qua AgenticOS Runtime", "state": "running"})
                ag_res = await agenticos_client.run_agent(agenticos_id, prompt_text)
                agenticos_run_id = str(ag_res.get("run_id") or "")
                raw_out = str(ag_res.get("output") or ag_res.get("answer") or ag_res.get("response") or "")
                answer = unmask_pii(raw_out, mapping) or grounded or "AgenticOS chưa trả về nội dung."
                usage = ag_res.get("usage") or {}
                p_tok = int(ag_res.get("input_tokens") or usage.get("input_tokens") or usage.get("prompt_tokens") or 0)
                c_tok = int(ag_res.get("output_tokens") or usage.get("output_tokens") or usage.get("completion_tokens") or 0)
                steps.append({"label": "Thực thi qua AgenticOS Runtime", "detail": f"Run {agenticos_run_id[:8]}" if agenticos_run_id else ""})
                yield sse("step", steps[-1])
            elif is_local := (settings.ai_mode == "local"):
                route = "local"
                model = settings.llm_model_label
                masked, mapping = mask_pii(body.message)
                nm = normalize(body.message)
                tool_snippets: list[str] = []

                if body.use_enterprise_data:
                    for tgt in _select_local_targets(nm):
                        yield sse("step", {"label": f"Tra cứu dữ liệu ({tgt})", "state": "running"})
                        res_txt, _ = await run_tool("query_enterprise_data", {"target": tgt}, sess, cookie, thread_id)
                        step_obj = {"label": f"Tra cứu dữ liệu ({tgt})", "detail": "đã tải dữ liệu thật"}
                        steps.append(step_obj)
                        yield sse("step", step_obj)
                        tool_snippets.append(f"[{tgt}]: {res_txt[:550]}")

                if any(k in nm for k in ("tao phieu", "lap phieu", "phieu nhap", "de nghi", "xin duyet", "tao de nghi", "lap de nghi")):
                    app_key = _pick_local_draft_app(nm)
                    res_txt, d = await run_tool(
                        "draft_service_request",
                        {"app_key": app_key, "title": body.message[:110], "text": body.message},
                        sess, cookie, thread_id,
                    )
                    if not d and app_key != "purchase":
                        res_txt, d = await run_tool(
                            "draft_service_request",
                            {"app_key": "purchase", "title": body.message[:110], "text": body.message},
                            sess, cookie, thread_id,
                        )
                    step_obj = {"label": "Tạo phiếu nháp chờ duyệt", "detail": d["request_code"] if d else "lỗi"}
                    steps.append(step_obj)
                    yield sse("step", step_obj)
                    if d:
                        draft = d
                        yield sse("draft", d)
                        tool_snippets.append(f"[phiếu nháp vừa tạo]: {json.dumps(d, ensure_ascii=False)}")

                if any(k in nm for k in ("tao viec", "giao viec", "tao cong viec", "them viec")):
                    res_txt, _ = await run_tool(
                        "create_work_task",
                        {"title": body.message[:140], "assignee_name": sess.user.full_name, "priority": "medium"},
                        sess, cookie, thread_id,
                    )
                    step_obj = {"label": "Tạo công việc mới", "detail": "đã lưu WorkTask"}
                    steps.append(step_obj)
                    yield sse("step", step_obj)
                    tool_snippets.append(f"[công việc vừa tạo]: {res_txt[:300]}")

                mem_short = "\n".join(org_memory.splitlines()[:4]) if org_memory else ""
                sys_local = (
                    f"Bạn là {agent_name} của {sess.org.name}. "
                    "Dựa đúng vào dữ liệu thật và kết quả công cụ dưới đây, trả lời trực tiếp bằng tiếng Việt ngắn gọn (3-5 câu), "
                    "nêu rõ số liệu thật, trích dẫn [1] nếu dùng tài liệu, và xác nhận mã phiếu nháp đã tạo (nếu có). Không nói sẽ kiểm tra sau."
                )
                if mem_short:
                    sys_local += "\n" + mem_short
                user_local = ""
                if context:
                    user_local += f"Tài liệu liên quan:\n{context}\n\n"
                if tool_snippets:
                    user_local += "Dữ liệu công cụ vừa chạy:\n" + "\n".join(tool_snippets) + "\n\n"
                user_local += f"Câu hỏi: {masked}"

                yield sse("step", {"label": "Soạn câu trả lời", "state": "running"})
                chunks: list[str] = []
                async for ev in stream_llm_local([{"role": "system", "content": sys_local}, {"role": "user", "content": user_local}], max_tokens=320):
                    if ev[0] == "delta":
                        txt_piece = unmask_pii(ev[1], mapping)
                        chunks.append(txt_piece)
                        yield sse("delta", {"text": txt_piece})
                    elif ev[0] == "usage":
                        p_tok, c_tok = ev[1], ev[2]
                answer = "".join(chunks).strip()
                if not answer:
                    answer = grounded or "Đã hoàn tất tra cứu dữ liệu."
                else:
                    already_streamed = True
            else:
                is_local = False
                route = "cloud"
                model = settings.llm_model_label
                masked, mapping = mask_pii(body.message)
                sys_content = SYSTEM.format(org=sess.org.name, agent=agent_name)
                if agent_prompt:
                    sys_content += "\n" + agent_prompt
                if org_memory:
                    sys_content += "\n\n" + org_memory
                msgs = [{"role": "system", "content": sys_content},
                        {"role": "user", "content": (f"Tài liệu liên quan:\n{context}\n\n" if context else "") + f"Câu hỏi: {masked}"}]
                tools_used = 0
                search_calls = 0
                for step_idx in range(MAX_STEPS):
                    steps.append({"label": "Soạn câu trả lời", "detail": ""})
                    yield sse("step", {"label": "Soạn câu trả lời", "state": "running"})
                    allow_tools = step_idx < MAX_STEPS - 1 and tools_used < 6
                    data = await call_llm(msgs, allow_tools=allow_tools)
                    steps.pop()
                    u = data.get("usage", {})
                    p_tok += u.get("prompt_tokens", 0)
                    c_tok += u.get("completion_tokens", 0)
                    msg = data["choices"][0]["message"]
                    calls = msg.get("tool_calls") or []
                    if not calls:
                        answer = unmask_pii(msg.get("content") or "", mapping)
                        break
                    msgs.append({"role": "assistant", "content": msg.get("content"), "tool_calls": calls})
                    for call in calls:
                        name = call["function"]["name"]
                        if name != "search_tools":
                            tools_used += 1
                        try:
                            args = json.loads(call["function"].get("arguments") or "{}")
                        except Exception:
                            args = {}
                        label = {"query_enterprise_data": f"Tra cứu dữ liệu ({args.get('target', '')})",
                                 "create_work_task": "Tạo công việc mới",
                                 "search_tools": "Tìm hàm truy vấn dữ liệu",
                                 "execute_readonly": "Truy vấn dữ liệu (chỉ đọc)",
                                 "draft_service_request": "Tạo phiếu nháp chờ duyệt"}.get(name, name)
                        if name == "search_tools":
                            search_calls += 1
                            if search_calls > 1:
                                result, d = json.dumps({
                                    "ok": True,
                                    "note": "Danh sách hàm đã được cung cấp ở lượt trước (api.searchGmail, api.listInbox, api.listCustomers, api.listApprovals, api.getBoardPack, api.searchKnowledge). Hãy gọi ngay execute_readonly hoặc tổng hợp câu trả lời.",
                                }, ensure_ascii=False), None
                            elif not body.use_enterprise_data:
                                result, d = json.dumps({"ok": False, "error": "Người dùng đã tắt dữ liệu doanh nghiệp"}), None
                            else:
                                result, d = await run_tool(name, args, sess, cookie, thread_id)
                        elif name != "draft_service_request" and not body.use_enterprise_data:
                            result, d = json.dumps({"ok": False, "error": "Người dùng đã tắt dữ liệu doanh nghiệp"}), None
                        else:
                            result, d = await run_tool(name, args, sess, cookie, thread_id)
                        detail = ""
                        try:
                            rj = json.loads(result)
                            if rj.get("ok") is False:
                                detail = "lỗi: " + str(rj.get("error", ""))[:120]
                        except Exception:
                            pass
                        steps.append({"label": label, "detail": detail})
                        yield sse("step", steps[-1])
                        if d:
                            draft = d
                            yield sse("draft", d)
                        msgs.append({"role": "tool", "tool_call_id": call["id"], "content": result})
                if not answer:
                    answer = "Mình chưa tổng hợp được câu trả lời trong giới hạn bước cho phép. Bạn thử hỏi cụ thể hơn."
        except Exception as e:
            answer = (grounded + "\n\n" if grounded else "") + "Dịch vụ AI tạm thời không phản hồi nên mình chỉ hiển thị căn cứ tìm được. (" + str(e)[:80] + ")"
            route, model = "direct", "tra-cuu-truc-tiep"

        if not already_streamed:
            for i in range(0, len(answer), 48):
                yield sse("delta", {"text": answer[i:i + 48]})
                await asyncio.sleep(0)
        cost = 0 if route == "local" else cost_micros(p_tok, c_tok)
        async with SessionLocal() as db3:
            m = ChatMessage(organization_id=sess.org.id, thread_id=thread_id, role="assistant", content=answer, steps_json=steps,
                            citations_json=citations, draft_json=draft, model_used=model, prompt_tokens=p_tok, completion_tokens=c_tok,
                            cost_usd_micros=cost, route_type=route)
            db3.add(m)
            db3.add(TokenUsageLog(organization_id=sess.org.id, user_id=sess.user.id, department=sess.user.department, agent_key=agent_key,
                                  model=model, route_type=route, prompt_tokens=p_tok, completion_tokens=c_tok, cost_usd_micros=cost))
            th = await db3.get(ChatThread, thread_id)
            th.updated_at = datetime.now(timezone.utc)
            await db3.commit()
            mid = m.id
        yield sse("done", {"thread_id": thread_id, "message_id": mid, "model_used": model, "prompt_tokens": p_tok,
                            "completion_tokens": c_tok, "cost_usd_micros": cost, "route_type": route,
                            "agenticos_run_id": agenticos_run_id})

    return StreamingResponse(gen(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


def _cookie_value(sess: Session) -> str:
    from ..auth import make_token
    return make_token(sess.user.id, sess.org.id)


# ---------------------------------------------------------------- monitoring
@router.get("/monitoring/summary")
async def monitoring(sess: Session = Depends(get_session), db=Depends(get_db)):
    q = select(TokenUsageLog).where(TokenUsageLog.organization_id == sess.org.id)
    if sess.role == "staff":
        q = q.where(TokenUsageLog.user_id == sess.user.id)
    logs = (await db.execute(q)).scalars().all()
    rq = select(ServiceRequest.status, func.count()).where(ServiceRequest.organization_id == sess.org.id)
    if sess.role == "staff":
        rq = rq.where(ServiceRequest.created_by_id == sess.user.id)
    by_status = {s: n for s, n in (await db.execute(rq.group_by(ServiceRequest.status))).all()}

    def agg(key):
        out: dict[str, dict] = {}
        for l in logs:
            k = getattr(l, key) or "Khác"
            o = out.setdefault(k, {"name": k, "calls": 0, "tokens": 0, "cost_usd": 0.0})
            o["calls"] += 1
            o["tokens"] += l.prompt_tokens + l.completion_tokens
            o["cost_usd"] = round(o["cost_usd"] + l.cost_usd_micros / 1e6, 6)
        return sorted(out.values(), key=lambda x: -x["calls"])

    adapters = [{"id": "misa_amis", "name": "MISA AMIS", "status": "standby_internal_ledger"}, {"id": "eshop_inventory", "name": "eShop & Kho", "status": "standby_internal_ledger"},
                {"id": "zalo_oa", "name": "Zalo OA", "status": "standby_internal_ledger"}, {"id": "zalo_personal", "name": "Zalo cá nhân", "status": "standby_internal_ledger"}]
    mcp_ok = False
    try:
        async with httpx.AsyncClient(timeout=3) as cl:
            r = await cl.get(settings.mcp_gateway_url + "/adapters")
            adapters, mcp_ok = r.json()["adapters"], True
    except Exception:
        pass
    nb_ok = await nocobase_client.check_health()
    nb_counts = await nocobase_client.get_summary() if nb_ok else {}
    ag_ok = await agenticos_client.check_health()
    litellm_ok = False
    try:
        async with httpx.AsyncClient(timeout=3) as cl:
            litellm_ok = (await cl.get(settings.litellm_url + "/health/liveliness")).status_code == 200
    except Exception:
        pass
    ollama_info = None
    if settings.local_llm_url:
        ollama_ok, ollama_models = False, []
        try:
            async with httpx.AsyncClient(timeout=3) as cl:
                or_res = await cl.get(settings.local_llm_url.rstrip("/") + "/api/tags")
                if or_res.status_code == 200:
                    ollama_ok = True
                    ollama_models = [m.get("name", "") for m in (or_res.json().get("models") or []) if m.get("name")]
        except Exception:
            pass
        ollama_info = {"online": ollama_ok, "models": ollama_models, "url": settings.local_llm_url}
    synced_agents = (await db.execute(select(func.count()).select_from(AgentProfile).where(
        AgentProfile.organization_id == sess.org.id, AgentProfile.agenticos_agent_id != ""))).scalar_one()
    cores_dict = {
        "nocobase": {"online": nb_ok, "url": settings.nocobase_public_url, "counts": nb_counts},
        "agenticos": {"online": ag_ok, "url": settings.agenticos_public_url, "synced_agents": synced_agents},
        "litellm": {"online": litellm_ok, "model": settings.llm_model_label, "mode": settings.ai_mode},
    }
    if ollama_info is not None:
        cores_dict["ollama"] = ollama_info
    return {"requests_by_status": by_status,
            "usage": {"total_calls": len(logs), "direct_calls": sum(1 for l in logs if l.route_type == "direct"),
                      "cloud_calls": sum(1 for l in logs if l.route_type in ("cloud", "agenticos")), "local_calls": sum(1 for l in logs if l.route_type == "local"),
                      "prompt_tokens": sum(l.prompt_tokens for l in logs), "completion_tokens": sum(l.completion_tokens for l in logs),
                      "cost_usd": round(sum(l.cost_usd_micros for l in logs) / 1e6, 6)},
            "by_department": agg("department"), "by_agent": agg("agent_key"), "mcp": {"online": mcp_ok, "mode": "code-mode-readonly-sandbox"}, "mcp_adapters": adapters,
            "cores": cores_dict,
            "scope": "own" if sess.role == "staff" else "org"}
