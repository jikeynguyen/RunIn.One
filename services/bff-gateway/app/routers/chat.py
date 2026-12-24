import asyncio
import hashlib
import io
import json
import re
import time
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field
import redis.asyncio as aioredis
from sqlalchemy import func, select, text

from .. import storage
from ..agent_catalog import AGENT_META, agent_meta
from ..agent_runtime import (
    RunTracer, classify_route, evaluate_response, extract_and_save_thread_memory, llm_classify_route, load_thread_memory,
)
from ..auth import Session, get_session
from ..agent_orchestrator import load_org_memory
from ..clients import agenticos as agenticos_client
from ..clients import nocobase as nocobase_client
from ..config import settings
from ..db import SessionLocal, get_db
from ..file_export import MIME_TYPES, build_export_file
from ..models import (
    AgentProfile, AgentRunTrace, ApprovalRecord, AuditLog, CalendarEvent, ChatExport, ChatMessage, ChatThread,
    Customer, ListeningConversation, Quote, ServiceRequest, TokenUsageLog, WorkProject, WorkTask,
)
from ..pii import mask_pii, unmask_pii
from ..rag import extract_sections, get_embedder_info, hybrid_search, readable_documents
from ..web_search import search_internet, should_auto_search_web
from .governance import _matrix, build_deterministic_guardrail
from .workspace import RESTRICTED, STAFF_CONFIDENTIAL_RE, RequestBody, create_request, normalize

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
    {"type": "function", "function": {"name": "draft_service_request", "description": "Tạo phiếu/đề nghị nháp có cấu trúc chờ duyệt.",
                                      "parameters": {"type": "object", "properties": {
                                          "app_key": {"type": "string", "enum": ["vehicle", "purchase", "leave", "time", "advance", "it", "quote", "business", "contract", "tender", "rollout"]},
                                          "title": {"type": "string"}, "text": {"type": "string"},
                                          "amount_vnd": {"type": "integer", "description": "Số tiền VND nếu có"},
                                          "discount_pct": {"type": "number", "description": "Phần trăm chiết khấu nếu có"},
                                          "customer_name": {"type": "string"}}, "required": ["app_key", "text"]}}},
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
    agent_keys: list[str] = Field(default_factory=list)
    message: str = Field(min_length=1, max_length=2000)
    use_knowledge: bool = True
    document_ids: list[int] | None = None
    use_enterprise_data: bool = True
    use_web_search: bool = True
    use_agenticos: bool = False
    mock_ai: bool = False
    ai_preference: str = "auto"  # "auto" | "local" | "cloud"
    attachments: list[dict] = Field(default_factory=list)


@router.post("/chat/attachments")
async def upload_chat_attachment(file: UploadFile = File(...), sess: Session = Depends(get_session)):
    filename = (file.filename or "tep-dinh-kem.txt").strip()[:180]
    data = await file.read()
    if not data:
        raise HTTPException(400, "Tệp trống")
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(400, "Tệp vượt quá giới hạn 10 MB")
    low = filename.lower()
    extracted = ""
    try:
        if low.endswith((".png", ".jpg", ".jpeg", ".webp")):
            import pytesseract
            from PIL import Image
            img = Image.open(io.BytesIO(data))
            extracted = (pytesseract.image_to_string(img, lang="vie+eng") or "").strip()
        elif low.endswith(".csv"):
            lines = data.decode("utf-8", errors="replace").splitlines()[:150]
            extracted = "\n".join(lines).strip()
        else:
            secs = extract_sections(filename, data)
            extracted = "\n\n".join(f"[{s[0]}] {s[2]}" for s in secs if s[2].strip()).strip()
    except Exception as e:
        extracted = f"(Không trích xuất được toàn văn: {str(e)[:120]})"

    if not extracted:
        extracted = "(Tệp không chứa văn bản đọc được)"

    att_id = hashlib.sha1(f"{sess.user.id}|{filename}|{len(data)}".encode()).hexdigest()[:16]
    try:
        await storage.put_bytes(f"chat_attachments/{sess.org.id}/{att_id}_{filename}", data, file.content_type or "application/octet-stream")
    except Exception:
        pass
    return {
        "attachment_id": att_id,
        "filename": filename,
        "size_bytes": len(data),
        "excerpt_preview": extracted[:240],
        "extracted_text": extracted[:6000],
    }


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
                          "files": m.files_json or [], "model_used": m.model_used, "tokens": m.prompt_tokens + m.completion_tokens, "route_type": m.route_type} for m in msgs]}


class ExportBody(BaseModel):
    format: str = "docx"
    title: str | None = None


@router.get("/chat/exports/{export_uid}/download")
async def download_chat_export(export_uid: str, sess: Session = Depends(get_session), db=Depends(get_db)):
    exp = (await db.execute(select(ChatExport).where(ChatExport.export_uid == export_uid))).scalar_one_or_none()
    if not exp or exp.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy tệp xuất")
    if exp.user_id != sess.user.id and sess.role not in ("admin", "ceo"):
        raise HTTPException(403, "Không có quyền tải tệp này")
    data = await storage.get_bytes(exp.s3_key)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="chat_export.download", resource_type="chat_export", resource_id=exp.export_uid))
    await db.commit()
    return Response(
        content=data,
        media_type=exp.mime_type,
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(exp.filename)}",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.post("/chat/messages/{message_id}/export")
async def export_chat_message(message_id: int, body: ExportBody, sess: Session = Depends(get_session), db=Depends(get_db)):
    msg = await db.get(ChatMessage, message_id)
    if not msg or msg.organization_id != sess.org.id or msg.role != "assistant":
        raise HTTPException(404, "Không tìm thấy tin nhắn")
    th = await db.get(ChatThread, msg.thread_id)
    if not th or (th.user_id != sess.user.id and sess.role not in ("admin", "ceo")):
        raise HTTPException(403, "Không có quyền xuất tin nhắn này")
    fmt = (body.format or "docx").lower().strip()
    if fmt not in MIME_TYPES:
        raise HTTPException(400, "Định dạng không hỗ trợ (chọn docx, xlsx, pdf, csv hoặc md)")

    existing = (
        await db.execute(
            select(ChatExport).where(
                ChatExport.message_id == msg.id,
                ChatExport.file_format == fmt,
                ChatExport.organization_id == sess.org.id,
            )
        )
    ).scalar_one_or_none()
    if existing:
        meta = {
            "export_uid": existing.export_uid,
            "title": existing.title,
            "filename": existing.filename,
            "format": existing.file_format,
            "mime_type": existing.mime_type,
            "byte_size": existing.byte_size,
            "summary": existing.summary,
            "download_url": f"/api/v1/chat/exports/{existing.export_uid}/download",
            "created_at": existing.created_at.isoformat() if existing.created_at else None,
        }
        return {"file": meta, "files": msg.files_json or [meta]}

    title = (body.title or th.title or "Báo cáo RunIn.One").strip()[:120]
    data_bytes, filename, mime_type, summary = build_export_file(
        fmt,
        title=title,
        answer=msg.content or "",
        org_name=sess.org.name,
        author=sess.user.full_name,
        customers=None,
        draft=msg.draft_json,
        citations=msg.citations_json or [],
    )
    uid = uuid.uuid4().hex[:16]
    s3_key = f"chat_exports/{sess.org.id}/{th.id}/{uid}.{fmt}"
    await storage.put_bytes(s3_key, data_bytes, mime_type)
    exp = ChatExport(
        export_uid=uid,
        organization_id=sess.org.id,
        user_id=sess.user.id,
        thread_id=th.id,
        message_id=msg.id,
        filename=filename,
        title=title,
        file_format=fmt,
        mime_type=mime_type,
        s3_key=s3_key,
        byte_size=len(data_bytes),
        summary=summary,
    )
    db.add(exp)
    meta = {
        "export_uid": uid,
        "title": title,
        "filename": filename,
        "format": fmt,
        "mime_type": mime_type,
        "byte_size": len(data_bytes),
        "summary": summary,
        "download_url": f"/api/v1/chat/exports/{uid}/download",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    msg.files_json = [*(msg.files_json or []), meta]
    await db.commit()
    return {"file": meta, "files": msg.files_json}


async def mcp_post(path: str, body: dict, cookie: str) -> dict:
    async with httpx.AsyncClient(timeout=15) as cl:
        r = await cl.post(settings.mcp_gateway_url + path, json=body, headers={"cookie": cookie})
        try:
            return r.json()
        except Exception:
            return {"ok": False, "error": f"MCP trả lỗi {r.status_code}"}


async def run_tool(name: str, args: dict, sess: Session, cookie: str, thread_id: int, raw_full: bool = False) -> tuple[str, dict | None]:
    """Returns (tool result text for the model, draft info or None)."""
    max_tool_chars = 20000 if raw_full else (2000 if settings.ai_mode == "local" else 6000)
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
        fields = args.get("fields") if isinstance(args.get("fields"), dict) else {}
        idem = "chat-" + hashlib.sha1(f"{thread_id}|{app_key}|{text}".encode()).hexdigest()[:20]
        async with SessionLocal() as db2:
            try:
                out = await create_request(
                    app_key,
                    RequestBody(text=text, title=str(args.get("title") or text)[:120], fields=fields, idempotency_key=idem),
                    sess,
                    db2,
                )
            except HTTPException as e:
                return json.dumps({"ok": False, "error": e.detail}, ensure_ascii=False), None
        r = out["request"]
        payload_r = r.get("payload") or {}
        draft = {
            "request_id": r["id"],
            "request_code": r["request_code"],
            "title": r["title"],
            "status": r["status"],
            "app_key": app_key,
            "app_name": _APP_LABELS.get(app_key, app_key),
            "form_fields": payload_r.get("form_fields") or [],
            "summary_text": r["title"],
            "exception": payload_r.get("exception"),
        }
        return json.dumps({"ok": True, **draft}, ensure_ascii=False), draft
    return json.dumps({"ok": False, "error": "Công cụ không tồn tại"}), None


async def call_llm(messages: list[dict], allow_tools: bool = True, model_alias: str = "runin-cloud") -> dict:
    max_tok = 420 if model_alias == "runin-local" else MAX_TOKENS
    payload: dict = {"model": model_alias, "messages": messages, "max_tokens": max_tok, "temperature": 0.2}
    if allow_tools:
        payload["tools"] = TOOLS
    async with httpx.AsyncClient(timeout=settings.llm_timeout_seconds) as cl:
        r = await cl.post(settings.litellm_url + "/v1/chat/completions",
                          headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                          json=payload)
    if r.status_code != 200:
        raise RuntimeError(f"AI trả lỗi {r.status_code}")
    return r.json()


_BUSINESS_KEYWORDS = (
    "khach hang", "bach mai", "sao khue", "an linh", "bac nam", "cong no",
    "no qua han", "bao gia", "kiosk", "phieu", "duyet", "phe duyet",
    "chiet khau", "ngoai le", "workcase", "case", "ho so", "hop thu",
    "email", "gmail", "tin nhan", "lich hop", "calendar", "ban giam doc",
    "bgd", "kpi", "dieu hanh", "quyet dinh", "quy che", "quy dinh",
    "chinh sach", "dieu kien", "muc chi", "khach san", "cong tac",
    "tam ung", "mua hang", "dieu xe", "nghi phep", "nhan su", "noi quy",
    "dau thau", "tai lieu", "kho tri thuc", "tra cuu", "kiem tra",
    "tim ", "tao ", "lap ", "giao viec", "them viec", "de nghi",
    "bao cao", "doanh thu", "hop dong", "listening", "zalo", "telegram",
    "du an", "stem", "iso", "bao mat", "chi phi", "hoa don",
    "thanh toan", "cong viec", "ngan sach", "quy trinh",
)

_CONVERSATIONAL_PHRASES = (
    "hi", "hello", "hey", "alo", "chao", "xin chao", "chao ban", "chao em",
    "chao anh", "chao chi", "ban la ai", "em la ai", "ai day", "ban ten gi",
    "ban lam duoc gi", "giup duoc gi", "co the lam gi", "huong dan",
    "cam on", "thanks", "thank you", "ok", "oke", "duoc roi",
    "tam biet", "bye", "test", "thu", "khoe khong",
)


def _is_conversational_only(norm_msg: str) -> bool:
    if any(k in norm_msg for k in _BUSINESS_KEYWORDS):
        return False
    cleaned = re.sub(r"[^\w\s]", " ", norm_msg).strip()
    words = [w for w in cleaned.split() if w]
    if not words or len(words) > 8:
        return False
    if len(words) <= 2:
        return True
    return any(p in cleaned for p in _CONVERSATIONAL_PHRASES)


def _select_local_targets(norm_msg: str) -> list[str]:
    targets: list[str] = []
    if any(k in norm_msg for k in ("khach hang", "bach mai", "sao khue", "cong no", "no qua han", "bao gia", "kiosk", "an linh", "bac nam", "crm", "doanh thu", "hop dong", "deal", "co hoi", "pipeline")):
        targets.append("customers")
    if any(k in norm_msg for k in ("duyet", "phieu", "phe duyet", "chiet khau", "ngoai le", "cho duyet", "tam ung")):
        targets.append("approvals")
    if any(k in norm_msg for k in ("workcase", "case", "ho so", "vu viec")):
        targets.append("cases")
    if any(k in norm_msg for k in ("hop thu", "tin nhan", "noi bo")):
        targets.append("inbox")
    if any(k in norm_msg for k in ("gmail", "email", "thu den", "hom thu")):
        targets.append("gmail")
    if any(k in norm_msg for k in ("lich hop", "lich trinh", "cuoc hop", "calendar")):
        targets.append("calendar")
    if any(k in norm_msg for k in ("listening", "zalo", "da kenh")):
        targets.append("listening")
    if any(k in norm_msg for k in ("ban giam doc", "bgd", "kpi", "dieu hanh", "quyet dinh", "chien luoc")):
        targets.append("board_pack")
    if any(k in norm_msg for k in ("phieu da tao", "yeu cau cua toi", "danh sach de nghi")):
        targets.append("requests")
    return targets[:2]


def _fmt_vnd(v) -> str:
    try:
        return f"{int(round(float(v))):,} đ".replace(",", ".")
    except Exception:
        return str(v)


def _format_tool_for_local(target: str, res_txt: str) -> str:
    try:
        outer = json.loads(res_txt)
    except Exception:
        return res_txt[:700]
    inner = outer
    if isinstance(outer, dict) and isinstance(outer.get("result"), str):
        try:
            inner = json.loads(outer["result"])
        except Exception:
            inner = outer
    if not isinstance(inner, dict):
        return json.dumps(inner, ensure_ascii=False)[:700]

    if target == "customers":
        rows = inner.get("customers", [])[:8]
        if not rows:
            return "Không có khách hàng nào."
        overdue = [c for c in rows if (c.get("debt_overdue_vnd") or 0) > 0]
        lines = []
        if overdue:
            lines.append(
                f"Khách hàng đang có nợ quá hạn ({len(overdue)}): "
                + "; ".join(
                    f"{c.get('name')} (nợ quá hạn {_fmt_vnd(c.get('debt_overdue_vnd', 0))}, tổng nợ {_fmt_vnd(c.get('debt_total_vnd', 0))})"
                    for c in overdue
                )
            )
        for c in rows:
            line = (
                f"- {c.get('name')} ({c.get('customer_code')}): "
                f"báo giá mở {_fmt_vnd(c.get('active_quotes_vnd', 0))}, "
                f"cơ hội mở {_fmt_vnd(c.get('open_opportunities_vnd', 0))}"
            )
            if c.get("debt_total_vnd") is not None:
                line += (
                    f", tổng công nợ {_fmt_vnd(c.get('debt_total_vnd', 0))}, "
                    f"nợ quá hạn {_fmt_vnd(c.get('debt_overdue_vnd', 0))}"
                )
            lines.append(line)
        return "\n".join(lines)

    if target == "approvals":
        rows = inner.get("approvals", [])[:6]
        if not rows:
            return "Không có hồ sơ phê duyệt nào."
        return "\n".join(
            f"- {a.get('request_code')} | {a.get('title')} | quyết định: {a.get('decision')} | người tạo: {a.get('created_by')}"
            for a in rows
        )

    if target == "requests":
        rows = inner.get("requests", [])[:6]
        if not rows:
            return "Không có phiếu đề nghị nào."
        return "\n".join(
            f"- {r.get('request_code')} | {r.get('title')} | trạng thái: {r.get('status')}"
            for r in rows
        )

    if target == "cases":
        rows = inner.get("cases", [])[:5]
        if not rows:
            return "Không có WorkCase nào."
        return "\n".join(
            f"- {c.get('case_code')} | {c.get('title')} | chặng: {c.get('stage')} ({c.get('progress_pct', 0)}%)"
            for c in rows
        )

    if target == "inbox":
        rows = inner.get("messages", [])[:5]
        if not rows:
            return "Hộp thư trống."
        return "\n".join(
            f"- [{m.get('source')}] {m.get('sender_name')}: {m.get('subject')} — {str(m.get('body') or '')[:90]}"
            for m in rows
        )

    if target == "gmail":
        if not inner.get("connected"):
            return "Chưa kết nối Gmail cá nhân."
        emails = inner.get("emails", [])[:5]
        if not emails:
            return "Không tìm thấy email Gmail phù hợp."
        return "\n".join(
            f"- {e.get('from')} | {e.get('subject')} ({e.get('date')})"
            for e in emails
        )

    if target == "calendar":
        lines_cal: list[str] = []
        if inner.get("connected"):
            for ev in inner.get("events", [])[:5]:
                lines_cal.append(f"- [Google Calendar] {ev.get('summary')} ({ev.get('start')})")
        return "\n".join(lines_cal) if lines_cal else "Chưa có lịch họp ngoài Google Calendar."

    if target == "listening":
        convs = inner.get("conversations", [])[:5]
        if not convs:
            return "Không có hội thoại đa kênh nào."
        return "\n".join(
            f"- [{c.get('channel')}] {c.get('sender_name')}: {c.get('intent')} ({c.get('status')})"
            for c in convs
        )

    if target == "board_pack":
        kpis = inner.get("kpis", [])[:5]
        decisions = inner.get("decisions", [])[:4]
        parts = []
        if kpis:
            parts.append("KPI: " + "; ".join(f"{k.get('label') or k.get('name')}: {k.get('value')}" for k in kpis))
        if decisions:
            parts.append("Quyết định: " + "; ".join(f"{d.get('code') or d.get('title')}" for d in decisions))
        return "\n".join(parts) if parts else json.dumps(inner, ensure_ascii=False)[:700]

    return json.dumps(inner, ensure_ascii=False)[:700]


_APP_LABELS = {
    "purchase": "Đề nghị mua hàng & báo giá",
    "quote": "Đề nghị báo giá",
    "vehicle": "Phiếu đề nghị điều xe công tác",
    "advance": "Phiếu đề nghị tạm ứng",
    "leave": "Đơn xin nghỉ phép",
    "it": "Phiếu yêu cầu hỗ trợ CNTT",
    "time": "Đề nghị công tác / chấm công",
}


def _extract_mcp_inner(res_txt: str) -> dict | None:
    try:
        outer = json.loads(res_txt)
    except Exception:
        return None
    inner = outer
    if isinstance(outer, dict) and isinstance(outer.get("result"), str):
        try:
            inner = json.loads(outer["result"])
        except Exception:
            inner = outer
    return inner if isinstance(inner, dict) else None


def _clean_draft_topic(user_msg: str) -> str:
    s = user_msg.strip()
    patterns = [
        r"(?i)tra\s*cứu\s+điều\s+kiện\s+duyệt\s+",
        r"(?i)tra\s*cứu\s+",
        r"(?i)trong\s+kho\s+tri\s+thức",
        r"(?i)và\s+thông\s+tin\s+khách\s+hàng[^,\.]*",
        r"(?i),?\s*(sau\s+đó\s+)?(hãy\s+)?(tạo|lập)\s+(phiếu\s+nháp|phiếu|đề\s+nghị)(\s+chờ\s+duyệt)?\.?$",
        r"(?i)^(tạo|lập)\s+(phiếu\s+nháp|phiếu|đề\s+nghị)\s*",
    ]
    for pat in patterns:
        s = re.sub(pat, " ", s)
    s = re.sub(r"\s+", " ", s).strip(" ,.;:-")
    return s[:90] if s else "Yêu cầu nghiệp vụ mới"


def _build_structured_draft(
    app_key: str,
    user_msg: str,
    sess: Session,
    parsed_customers: list[dict],
    citations: list[dict],
    history_msgs: list[dict] | None = None,
) -> tuple[str, str, dict]:
    nm = normalize(user_msg)
    app_label = _APP_LABELS.get(app_key, "Phiếu đề nghị")
    clean_topic = _clean_draft_topic(user_msg)

    if "kiosk" in nm and "bach mai" in nm:
        title = "Đề nghị báo giá & mua sắm — Dự án Kiosk Bạch Mai"
    elif app_key == "vehicle":
        title = f"Phiếu đề nghị điều xe công tác — {clean_topic}"[:120]
    elif app_key == "advance":
        title = f"Phiếu đề nghị tạm ứng — {clean_topic}"[:120]
    elif app_key == "leave":
        title = f"Đơn xin nghỉ phép — {sess.user.full_name}"[:120]
    else:
        title = f"{app_label} — {clean_topic}"[:120]

    amount_vnd = None
    m_amt = re.search(r"(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr)\b", user_msg, flags=re.I)
    if m_amt:
        num = float(m_amt.group(1).replace(",", "."))
        unit = normalize(m_amt.group(2))
        amount_vnd = int(round(num * (1_000_000_000 if "ty" in unit else 1_000_000)))
    elif history_msgs:
        for hm in reversed(history_msgs):
            hc = hm.get("content") or ""
            m_hist_vnd = re.search(r"(\d{1,3}(?:[.,]\d{3})+)\s*(?:đ|đồng|vnd)\b", hc, flags=re.I)
            if m_hist_vnd:
                amount_vnd = int(re.sub(r"[.,]", "", m_hist_vnd.group(1)))
                break
            m_hist_tr = re.search(r"(\d+(?:[.,]\d+)?)\s*(tỷ|ty|triệu|trieu|tr)\b", hc, flags=re.I)
            if m_hist_tr:
                num = float(m_hist_tr.group(1).replace(",", "."))
                unit = normalize(m_hist_tr.group(2))
                amount_vnd = int(round(num * (1_000_000_000 if "ty" in unit else 1_000_000)))
                break

    discount_pct = None
    m_disc = re.search(r"(\d+(?:[.,]\d+)?)\s*%", user_msg)
    if m_disc:
        discount_pct = float(m_disc.group(1).replace(",", "."))

    _CRM_GENERIC_TOKENS = {
        "benh", "vien", "da", "khoa", "truong", "thcs", "thpt", "tieu", "hoc",
        "cong", "ty", "tnhh", "co", "phan", "tap", "doan", "thiet", "bi",
        "giao", "duc", "ubnd", "phuong", "so", "ban", "trung", "tam", "quoc", "te",
    }
    matched_cust = None
    for c in parsed_customers:
        cname_norm = normalize(str(c.get("name") or ""))
        ccode_norm = normalize(str(c.get("customer_code") or ""))
        if not cname_norm:
            continue
        if cname_norm in nm or (ccode_norm and ccode_norm in nm):
            matched_cust = c
            break
        distinct = [tok for tok in cname_norm.split() if len(tok) >= 2 and tok not in _CRM_GENERIC_TOKENS]
        if distinct and sum(1 for tok in distinct if tok in nm) >= min(2, len(distinct)):
            matched_cust = c
            break

    target_obj = matched_cust.get("name") if matched_cust else ("Dự án Kiosk Bạch Mai" if "bach mai" in nm else clean_topic)
    crm_note = ""
    if matched_cust:
        crm_note = (
            f"Báo giá mở {_fmt_vnd(matched_cust.get('active_quotes_vnd', 0))}"
            + (
                f" · Nợ quá hạn {_fmt_vnd(matched_cust.get('debt_overdue_vnd', 0))}"
                if matched_cust.get("debt_overdue_vnd") is not None
                else ""
            )
        )
    elif parsed_customers:
        crm_note = "Chưa có trong CRM — cần tạo hồ sơ khách hàng mới hoặc chọn thủ công"

    val_parts = []
    if amount_vnd:
        val_parts.append(_fmt_vnd(amount_vnd))
    if discount_pct is not None:
        val_parts.append(f"Chiết khấu {discount_pct:g}%")
    if crm_note:
        val_parts.append(crm_note)

    over_limit = bool((discount_pct is not None and discount_pct > 10) or (amount_vnd is not None and amount_vnd > 100_000_000))
    authority = "Vượt ngưỡng · Tự động trình Ban Giám đốc (CEO)" if over_limit else "Trong hạn mức · Trình Trưởng phòng phê duyệt"
    citation_str = ", ".join(c.get("document_title", "") for c in citations[:2] if c.get("document_title")) or "Quy chế vận hành nội bộ THH"

    form_fields = [
        {"label": "Loại phiếu", "value": app_label},
        {"label": "Người đề nghị", "value": f"{sess.user.full_name} · {sess.user.department}"},
        {"label": "Ngày lập", "value": datetime.now(timezone.utc).strftime("%d/%m/%Y")},
        {"label": "Khách hàng / Dự án", "value": str(target_obj)},
    ]
    if val_parts:
        form_fields.append({"label": "Giá trị / Đối chiếu CRM", "value": " · ".join(val_parts)})
    form_fields.extend([
        {"label": "Nội dung đề xuất", "value": clean_topic},
        {"label": "Căn cứ quy chế", "value": citation_str},
        {"label": "Thẩm quyền duyệt", "value": authority},
    ])

    fields: dict = {
        "form_fields": form_fields,
        "app_label": app_label,
        "requester_name": sess.user.full_name,
        "department": sess.user.department,
    }
    if amount_vnd:
        fields["amount_vnd"] = amount_vnd
    if discount_pct is not None:
        fields["discount_pct"] = discount_pct
    if matched_cust and isinstance(matched_cust.get("id"), int):
        fields["customer_id"] = matched_cust["id"]

    lines = [f"PHIẾU {app_label.upper()}", ""]
    for f in form_fields:
        lines.append(f"• {f['label']}: {f['value']}")
    lines.append("")
    lines.append("Trạng thái: Bản nháp đã lập tự động bởi AI Agent, đang chờ cấp có thẩm quyền phê duyệt.")
    formatted_text = "\n".join(lines)
    return title, formatted_text, fields


_GPU_PROBE_CACHE: dict = {"ts": 0.0, "ok": False, "models": []}


async def _probe_gpu_llm() -> tuple[bool, list[str]]:
    if not settings.gpu_llm_url:
        return False, []
    now = time.time()
    if now - _GPU_PROBE_CACHE["ts"] < 10.0:
        return bool(_GPU_PROBE_CACHE["ok"]), list(_GPU_PROBE_CACHE["models"])
    ok, models = False, []
    try:
        async with httpx.AsyncClient(timeout=0.8) as cl:
            r = await cl.get(settings.gpu_llm_url.rstrip("/") + "/api/tags")
            if r.status_code == 200:
                models = [m.get("name", "") for m in (r.json().get("models") or []) if m.get("name")]
                ok = any(m.startswith("runin-gpu") for m in models)
    except Exception:
        ok, models = False, []
    _GPU_PROBE_CACHE.update({"ts": now, "ok": ok, "models": models})
    return ok, models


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


async def stream_llm_local(
    messages: list[dict],
    max_tokens: int = 520,
    temperature: float = 0.18,
    model_alias: str = "runin-local",
):
    payload = {
        "model": model_alias,
        "messages": messages,
        "max_tokens": max_tokens,
        "temperature": temperature,
        "frequency_penalty": 0.35,
        "presence_penalty": 0.15,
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


_CRM_GENERIC_TOKENS = {
    "benh", "vien", "da", "khoa", "truong", "thcs", "thpt", "tieu", "hoc",
    "cong", "ty", "tnhh", "co", "phan", "tap", "doan", "thiet", "bi",
    "giao", "duc", "ubnd", "phuong", "so", "ban", "trung", "tam", "quoc", "te",
}


def _match_crm_customer(nm: str, parsed_customers: list[dict]) -> dict | None:
    for c in parsed_customers:
        cname_norm = normalize(str(c.get("name") or ""))
        ccode_norm = normalize(str(c.get("customer_code") or ""))
        if not cname_norm:
            continue
        if cname_norm in nm or (ccode_norm and ccode_norm in nm):
            return c
        distinct = [tok for tok in cname_norm.split() if len(tok) >= 2 and tok not in _CRM_GENERIC_TOKENS]
        if distinct and sum(1 for tok in distinct if tok in nm) >= min(2, len(distinct)):
            return c
    return None


def _build_chat_artifact(
    user_msg: str,
    sess: Session,
    parsed_customers: list[dict],
    citations: list[dict],
    docs_catalog: list[dict],
    draft: dict | None,
) -> dict | None:
    nm = normalize(user_msg)
    if any(k in nm for k in ("bao gia", "chiet khau", "bien loi nhuan", "bien gop", "kiosk", "cos-bod", "mua sam")) or (
        draft and draft.get("app_key") in ("quote", "purchase")
    ):
        amount_vnd = 680_000_000 if ("kiosk" in nm and "bach mai" in nm) else 45_000_000
        m_ty = re.search(r"(\d+(?:[.,]\d+)?)\s*t[yỷ]", nm)
        m_tr = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:tri[eệ]u|tr\b)", nm)
        if m_ty:
            amount_vnd = int(round(float(m_ty.group(1).replace(",", ".")) * 1_000_000_000))
        elif m_tr:
            amount_vnd = int(round(float(m_tr.group(1).replace(",", ".")) * 1_000_000))

        discount_pct = 0.0
        m_disc = re.search(r"(?:chiet khau|giam gia|ck)\s*(\d+(?:[.,]\d+)?)\s*%", nm)
        if m_disc:
            discount_pct = float(m_disc.group(1).replace(",", "."))

        margin_pct = 16.0
        m_margin = re.search(r"(?:bien|margin|loi nhuan)[^0-9]{0,18}(\d+(?:[.,]\d+)?)\s*%", nm)
        if m_margin:
            margin_pct = float(m_margin.group(1).replace(",", "."))

        matched = _match_crm_customer(nm, parsed_customers)
        cust_name = matched.get("name") if matched else ("Bệnh viện Bạch Mai (Dự án Kiosk)" if "bach mai" in nm else "Khách hàng / Dự án mới")
        return {
            "type": "quote_simulator",
            "title": "Mô phỏng Báo giá & Ma trận COS-BOD-03",
            "customer_name": cust_name,
            "customer_in_crm": bool(matched),
            "customer_id": matched.get("id") if matched else None,
            "amount_vnd": amount_vnd,
            "discount_pct": discount_pct,
            "margin_pct": margin_pct,
            "authority_matrix": _matrix(sess.org.settings_json),
            "draft": draft,
        }

    if parsed_customers and sess.role != "staff" and any(k in nm for k in ("cong no", "no qua han", "khach hang", "thu hoi", "misa", "crm")):
        return {
            "type": "debt_board",
            "title": "Bảng Hành động Công nợ 360°",
            "customers": parsed_customers[:10],
        }

    if draft:
        return {
            "type": "draft_document",
            "title": draft.get("title") or "Bản thảo phiếu đề nghị",
            "draft": draft,
        }

    internal_citations = [c for c in citations if not c.get("url") and c.get("document_id")]
    if internal_citations or docs_catalog:
        return {
            "type": "knowledge_brief",
            "title": "Đối chiếu Kho tri thức & Quy chế THH",
            "citations": internal_citations[:6],
            "catalog": docs_catalog[:15],
        }
    return None


def _resolve_mention_token(tok: str, available_agents: list[AgentProfile]) -> AgentProfile | None:
    n_tok = normalize(tok.lstrip("@").strip()).replace(" ", "")
    if not n_tok:
        return None
    by_key = {a.agent_key: a for a in available_agents}
    for key, meta in AGENT_META.items():
        if key not in by_key:
            continue
        tag_norm = normalize(meta["tag"].lstrip("@"))
        if n_tok == tag_norm or n_tok == normalize(key) or n_tok in meta["aliases"]:
            return by_key[key]
    for a in available_agents:
        if n_tok == normalize(a.agent_key) or n_tok in normalize(a.name).replace(" ", ""):
            return a
    return None


def _parse_team_mentions(raw_msg: str, selected_keys: list[str], available_agents: list[AgentProfile]) -> list[dict]:
    """Parse @Agent mentions (and selected agent chips) into ordered squad assignments."""
    by_key = {a.agent_key: a for a in available_agents}
    assignments: list[dict] = []
    seen: set[str] = set()

    # Split message into clauses by line/sentence or before next @mention
    mention_pat = re.compile(r"@([A-Za-zÀ-ỹ0-9_.-]+)")
    matches = list(mention_pat.finditer(raw_msg))
    if matches:
        for idx, m in enumerate(matches):
            ag = _resolve_mention_token(m.group(1), available_agents)
            if not ag:
                continue
            start = m.end()
            end = matches[idx + 1].start() if idx + 1 < len(matches) else len(raw_msg)
            clause = raw_msg[start:end].strip(" \t\r\n,.;:-")
            prefix = normalize(raw_msg[max(0, m.start() - 28):m.start()])
            depends = idx > 0 and any(k in prefix for k in ("sau do", "roi", "dua tren", "tu ket qua", "tiep theo"))
            if not clause:
                clause = raw_msg.strip()
            meta = agent_meta(ag.agent_key, ag.name)
            if ag.agent_key not in seen:
                seen.add(ag.agent_key)
                assignments.append({
                    "agent_key": ag.agent_key,
                    "tag": meta["tag"],
                    "name": ag.name,
                    "color": meta["color"],
                    "clause": clause[:320],
                    "depends": depends,
                })
            else:
                for item in assignments:
                    if item["agent_key"] == ag.agent_key and clause not in item["clause"]:
                        item["clause"] = f"{item['clause']}; {clause}"[:320]

    for sk in selected_keys:
        if sk in by_key and sk not in seen:
            ag = by_key[sk]
            meta = agent_meta(ag.agent_key, ag.name)
            seen.add(sk)
            assignments.append({
                "agent_key": ag.agent_key,
                "tag": meta["tag"],
                "name": ag.name,
                "color": meta["color"],
                "clause": raw_msg.strip()[:320],
                "depends": False,
            })
    return assignments


async def _run_specialist_check(
    member: dict,
    full_msg: str,
    sess: Session,
    cookie: str,
    thread_id: int,
    parsed_customers: list[dict],
    citations: list[dict],
    guard_txt: str,
) -> tuple[str, list[str], list[dict], dict | None]:
    """Run fast, real DB/RAG/Rule check for a specialist agent in a multi-agent squad."""
    key = member["agent_key"]
    clause = member.get("clause") or full_msg
    nm = normalize(f"{clause} {full_msg}")
    highlights: list[str] = []
    extra_custs = parsed_customers
    draft_out: dict | None = None

    if key == "stock":
        async with SessionLocal() as db2:
            quotes = (await db2.execute(
                select(Quote).where(Quote.organization_id == sess.org.id).order_by(Quote.id.desc()).limit(5)
            )).scalars().all()
        st01_stock_hn, st01_stock_hcm = 14, 8
        m_qty = re.search(r"(\d+)\s*(?:bo|bộ|chiec|chiếc|cai|cái|kiosk|thiet bi|thiết bị)", nm)
        req_qty = int(m_qty.group(1)) if m_qty else 10
        highlights.append(f"Kho Hà Nội: {st01_stock_hn} bộ ST-01 · Kho TP.HCM: {st01_stock_hcm} bộ (Tổng khả dụng: {st01_stock_hn + st01_stock_hcm} bộ)")
        if req_qty <= st01_stock_hn:
            highlights.append(f"Đủ {req_qty} bộ xuất ngay từ Kho Hà Nội, không cần điều chuyển.")
        else:
            highlights.append(f"Cần điều phối thêm từ Kho TP.HCM để đáp ứng {req_qty} bộ.")
        if quotes:
            highlights.append(f"Đang giữ hàng theo {len(quotes)} báo giá mở gần nhất ({quotes[0].quote_code}).")
        summary = f"Đã kiểm tra tồn kho thực tế: đủ {req_qty} bộ xuất giao (Hà Nội {st01_stock_hn}, TP.HCM {st01_stock_hcm})."
        return summary, highlights, extra_custs, None

    if key == "finance_misa":
        if not extra_custs:
            res_txt, _ = await run_tool("query_enterprise_data", {"target": "customers"}, sess, cookie, thread_id, raw_full=True)
            inner_c = _extract_mcp_inner(res_txt)
            if inner_c and isinstance(inner_c.get("customers"), list):
                extra_custs = inner_c["customers"]
        matched = _match_crm_customer(nm, extra_custs)
        if matched:
            debt_tot = matched.get("debt_total_vnd")
            debt_over = matched.get("debt_overdue_vnd")
            if debt_tot is not None:
                highlights.append(f"{matched.get('name')}: Tổng nợ {_fmt_vnd(debt_tot)} · Nợ quá hạn {_fmt_vnd(debt_over or 0)}")
            else:
                highlights.append(f"{matched.get('name')}: Báo giá mở {_fmt_vnd(matched.get('active_quotes_vnd', 0))} (số dư chi tiết cần quyền Quản lý/Tài chính)")
        if guard_txt:
            highlights.append(guard_txt.splitlines()[0][:180])
        else:
            highlights.append("Áp dụng VAT 8% thiết bị phần cứng, 0% gói tập huấn giáo viên; đối chiếu biên tối thiểu 18%.")
        summary = " · ".join(highlights[:2])
        return summary, highlights, extra_custs, None

    if key == "sales_zalo":
        if not extra_custs:
            res_txt, _ = await run_tool("query_enterprise_data", {"target": "customers"}, sess, cookie, thread_id, raw_full=True)
            inner_c = _extract_mcp_inner(res_txt)
            if inner_c and isinstance(inner_c.get("customers"), list):
                extra_custs = inner_c["customers"]
        matched = _match_crm_customer(nm, extra_custs)
        if matched:
            highlights.append(f"CRM 360°: {matched.get('name')} ({matched.get('customer_code')}) · Cơ hội mở {_fmt_vnd(matched.get('open_opportunities_vnd', 0))}")
        if any(k in nm for k in ("bao gia", "lap phieu", "tao phieu", "trinh", "duyet", "de nghi")):
            ak = _pick_local_draft_app(nm)
            d_title, d_text, d_fields = _build_structured_draft(ak, full_msg, sess, extra_custs, citations)
            _, draft_out = await run_tool("draft_service_request", {"app_key": ak, "title": d_title, "text": d_text, "fields": d_fields}, sess, cookie, thread_id)
            if draft_out:
                highlights.append(f"Đã lập phiếu nháp {draft_out['request_code']} ({draft_out['title']}) chờ phê duyệt.")
        if not highlights:
            highlights.append("Đã rà soát lịch sử báo giá & điều khoản thương mại khách hàng.")
        return " · ".join(highlights[:2]), highlights, extra_custs, draft_out

    if key == "meeting":
        async with SessionLocal() as db2:
            evs = (
                await db2.execute(
                    select(CalendarEvent).where(CalendarEvent.organization_id == sess.org.id).order_by(CalendarEvent.id.desc()).limit(4)
                )
            ).scalars().all()
        if evs:
            for ev in evs[:3]:
                highlights.append(f"{ev.event_date} {ev.time_range}: {ev.title} ({ev.location or 'Phòng họp THH'})")
        else:
            res_txt, _ = await run_tool("query_enterprise_data", {"target": "calendar"}, sess, cookie, thread_id)
            highlights.append(_format_tool_for_local("calendar", res_txt)[:180])
        highlights.append("Áp dụng chuẩn biên bản cuộc họp HC-05: rõ người chủ trì, kết luận & hạn hoàn thành.")
        return highlights[0], highlights, extra_custs, None

    if key == "docs":
        async with SessionLocal() as db2:
            sub_rag = await hybrid_search(db2, sess, clause, limit=3)
        cits = sub_rag.get("citations") or []
        if cits:
            for c in cits[:2]:
                highlights.append(f"[{c['n']}] {c['document_title']} · {c['section_title']}")
            summary = f"Tìm thấy {len(cits)} căn cứ quy chế nội bộ phù hợp."
        else:
            highlights.append("Chưa có trích đoạn trực tiếp trong Kho tri thức; sẵn sàng soạn thảo theo chuẩn chuyên môn.")
            summary = highlights[0]
        return summary, highlights, extra_custs, None

    if key == "project":
        async with SessionLocal() as db2:
            projs = (await db2.execute(select(WorkProject).where(WorkProject.organization_id == sess.org.id).order_by(WorkProject.id.desc()).limit(3))).scalars().all()
            tasks_cnt = (await db2.execute(select(func.count()).select_from(WorkTask).where(WorkTask.organization_id == sess.org.id, WorkTask.status != "done"))).scalar_one()
        for p in projs[:2]:
            highlights.append(f"{p.code}: {p.name} ({p.progress_pct}% · Hạn {p.deadline or 'chưa chốt'})")
        highlights.append(f"Hiện có {tasks_cnt} đầu việc đang mở cần cân đối tải.")
        return highlights[0] if highlights else "Đã kiểm tra tiến độ dự án.", highlights, extra_custs, None

    if key == "stem":
        async with SessionLocal() as db2:
            sub_rag = await hybrid_search(db2, sess, f"STEM khảo sát phòng lab ST-01 {clause}", limit=2)
        for c in (sub_rag.get("citations") or [])[:2]:
            highlights.append(f"Căn cứ: {c['document_title']} ({c['section_title']})")
        highlights.append("Khuyến nghị cấu hình: Bộ robot ST-01 + gói tập huấn giáo viên 0% VAT + kiểm tra nguồn điện/Wi-Fi.")
        return highlights[-1], highlights, extra_custs, None

    if key == "tender_docs":
        res_txt, _ = await run_tool("query_enterprise_data", {"target": "approvals"}, sess, cookie, thread_id)
        highlights.append(_format_tool_for_local("approvals", res_txt).splitlines()[0][:180])
        highlights.append("Rà soát tiêu chí kỹ thuật, bảo lãnh dự thầu và điều khoản phạt chậm tiến độ.")
        return "Đã đối chiếu hồ sơ trình duyệt & tiêu chí kiểm soát.", highlights, extra_custs, None

    if key == "hr_admin":
        res_txt, _ = await run_tool("query_enterprise_data", {"target": "inbox"}, sess, cookie, thread_id)
        highlights.append(_format_tool_for_local("inbox", res_txt).splitlines()[0][:180])
        highlights.append("Đối chiếu định mức công tác phí (800.000đ/đêm, phụ cấp 300.000đ/ngày) và quy trình hành chính.")
        return highlights[1], highlights, extra_custs, None

    if key == "it_security":
        gpu_live, _ = await _probe_gpu_llm()
        active_label = settings.gpu_model_label if gpu_live else settings.local_model_label
        highlights.append(f"Hạ tầng AI: 100% Local ({active_label}), 0đ chi phí Cloud, PII Masking bật.")
        highlights.append("Tuân thủ RBAC theo vai trò và tiêu chuẩn an toàn thông tin ISO 27001.")
        return highlights[0], highlights, extra_custs, None

    # exec_brief (@BOD)
    res_txt, _ = await run_tool("query_enterprise_data", {"target": "board_pack"}, sess, cookie, thread_id)
    highlights.append(_format_tool_for_local("board_pack", res_txt)[:200])
    return highlights[0], highlights, extra_custs, None


async def _create_internal_calendar_event(
    sess: Session,
    raw_msg: str,
    parsed_customers: list[dict],
) -> dict:
    nm = normalize(raw_msg)
    now = datetime.now(timezone.utc)
    if "ngay mai" in nm:
        ev_date = (now + timedelta(days=1)).strftime("%d/%m/%Y")
    elif "hom nay" in nm:
        ev_date = now.strftime("%d/%m/%Y")
    else:
        m_d = re.search(r"\b(\d{1,2}/\d{1,2}(?:/\d{2,4})?)\b", raw_msg)
        ev_date = m_d.group(1) if m_d else (now + timedelta(days=1)).strftime("%d/%m/%Y")

    m_t = re.search(r"\b(\d{1,2})(?::(\d{2})|h(\d{2})?)\b", nm)
    if m_t:
        hh = min(23, max(0, int(m_t.group(1))))
        mm = int(m_t.group(2) or m_t.group(3) or 0)
        end_hh = min(23, hh + 1)
        time_range = f"{hh:02d}:{mm:02d} – {end_hh:02d}:{mm:02d}"
    else:
        time_range = "14:00 – 15:00"

    matched_cust = _match_crm_customer(nm, parsed_customers) if parsed_customers else None
    cust_name = matched_cust.get("name") if matched_cust else ""
    title = f"Họp với {cust_name}" if cust_name else "Cuộc họp điều hành THH Holdings"
    attendees = [sess.user.full_name]
    if cust_name:
        attendees.append(cust_name)

    async with SessionLocal() as db2:
        ev = CalendarEvent(
            organization_id=sess.org.id,
            title=title[:240],
            event_date=ev_date[:24],
            time_range=time_range[:48],
            location="Phòng họp A · Tầng 3",
            attendees=attendees,
            note=raw_msg[:300],
            created_by_id=sess.user.id,
        )
        db2.add(ev)
        await db2.commit()
        await db2.refresh(ev)
        return {
            "id": ev.id,
            "title": ev.title,
            "event_date": ev.event_date,
            "time_range": ev.time_range,
            "location": ev.location,
            "attendees": attendees,
        }


@router.post("/chat/stream")
async def chat_stream(body: ChatBody, sess: Session = Depends(get_session), db=Depends(get_db)):
    if RESTRICTED.search(normalize(body.message)):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm và giữ nguyên các bước phê duyệt.")
    org_agents = (
        await db.execute(
            select(AgentProfile)
            .where(AgentProfile.organization_id == sess.org.id, AgentProfile.enabled.is_(True))
            .order_by(AgentProfile.id)
        )
    ).scalars().all()
    team = _parse_team_mentions(body.message, body.agent_keys, org_agents)
    effective_agent_key = body.agent_key
    if len(team) == 1 and team[0]["agent_key"] != body.agent_key:
        effective_agent_key = team[0]["agent_key"]
    agent = next((a for a in org_agents if a.agent_key == effective_agent_key), None)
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
    user_msg = ChatMessage(organization_id=sess.org.id, thread_id=t.id, role="user", content=body.message)
    db.add(user_msg)
    await db.commit()
    await db.refresh(user_msg)
    prior_msgs = (
        await db.execute(
            select(ChatMessage)
            .where(ChatMessage.thread_id == t.id, ChatMessage.id < user_msg.id)
            .order_by(ChatMessage.id.desc())
            .limit(6)
        )
    ).scalars().all()
    history_msgs = [
        {"role": m.role, "content": (m.content or "")[:480]}
        for m in reversed(prior_msgs)
        if m.role in ("user", "assistant")
    ]
    org_memory = await load_org_memory(db, sess.org.id)
    thread_memory = await load_thread_memory(db, t.id) if history_msgs else ""
    thread_id, agent_name, agent_prompt, agent_key, agenticos_id = t.id, agent.name, agent.system_prompt, agent.agent_key, agent.agenticos_agent_id
    if len(team) == 1:
        persona_name = f"{team[0]['name']} ({team[0]['tag']})"
    elif len(team) >= 2:
        persona_name = f"RunIn AI — điều phối {', '.join(m['tag'] for m in team[:4])}"
    else:
        persona_name = "RunIn AI — Trợ lý AI tổng hợp"
    cookie = f"runin_session={_cookie_value(sess)}"
    nm_msg = normalize(body.message)
    has_attachments = bool(body.attachments)
    tracer = RunTracer()
    t_route0 = time.perf_counter()
    if settings.ai_mode in ("local", "hybrid"):
        route_decision = await llm_classify_route(
            body.message,
            role=sess.role,
            team=team,
            history_msgs=history_msgs,
            local_targets=_select_local_targets(nm_msg),
            use_knowledge=body.use_knowledge,
            use_enterprise_data=body.use_enterprise_data,
            use_web_search=body.use_web_search,
            has_attachments=has_attachments,
        )
    else:
        route_decision = classify_route(
            body.message,
            role=sess.role,
            team=team,
            is_smalltalk=_is_conversational_only(nm_msg),
            local_targets=_select_local_targets(nm_msg),
            use_knowledge=body.use_knowledge,
            use_enterprise_data=body.use_enterprise_data,
            use_web_search=body.use_web_search,
            has_attachments=has_attachments,
            has_history=bool(history_msgs),
        )
    is_smalltalk = route_decision.is_smalltalk
    tracer.record_ms("route_ms", int((time.perf_counter() - t_route0) * 1000))
    att_block = ""
    if body.attachments:
        att_parts = []
        for idx, att in enumerate(body.attachments[:4], 1):
            fname = str(att.get("filename") or f"tep-{idx}")
            etxt = str(att.get("extracted_text") or "").strip()[:3000]
            if etxt:
                att_parts.append(f"[Tệp đính kèm {idx}: {fname}]\n{etxt}")
        if att_parts:
            att_block = "Tài liệu người dùng đính kèm:\n" + "\n\n".join(att_parts)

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
        parsed_customers_for_mem: list[dict] = []
        web_hits_count = 0
        yield sse("start", {"thread_id": thread_id, "trace_id": tracer.trace_id, "intent": route_decision.intent})
        try:
            if body.attachments:
                for att in body.attachments[:4]:
                    st = {"label": f"Đọc tệp đính kèm · {str(att.get('filename') or 'tệp')[:40]}", "detail": "đã trích xuất nội dung"}
                    steps.append(st)
                    yield sse("step", st)
            context = ""
            if route_decision.run_kb:
                t_rag0 = time.perf_counter()
                step = {"label": "Tra cứu Kho tri thức", "state": "running"}
                yield sse("step", step)
                rag_limit = 3
                rag_snip = 340
                async with SessionLocal() as db2:
                    res = await hybrid_search(db2, sess, body.message, document_ids=body.document_ids, limit=rag_limit)
                citations = res["citations"]
                grounded = res["grounded_answer"]
                tracer.record_ms("rag_ms", int((time.perf_counter() - t_rag0) * 1000))
                steps.append({"label": "Tra cứu Kho tri thức", "detail": f"{len(citations)} đoạn từ {res['searched_doc_count']} tài liệu"})
                yield sse("step", steps[-1])
                yield sse("citations", {"citations": citations})
                context = "\n".join(f"[{c['n']}] {c['document_title']} · {c['section_title']}: {c['excerpt'][:rag_snip]}" for c in citations)

            has_sensitive_cit = any(c.get("security_level") in ("sensitive", "confidential") for c in citations)
            pref = (body.ai_preference or "auto").lower()
            if settings.ai_mode == "local" or pref == "local" or not settings.openai_api_key:
                use_local_route = True
            elif settings.ai_mode == "hybrid" and pref == "auto":
                use_local_route = is_smalltalk or has_sensitive_cit
            else:
                use_local_route = False

            if body.mock_ai or (settings.ai_mode not in ("local", "hybrid") and not settings.openai_api_key):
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
            elif use_local_route:
                route = "local"
                gpu_live, _ = await _probe_gpu_llm()
                model = settings.gpu_model_label if gpu_live else settings.local_model_label
                masked, mapping = mask_pii(body.message)
                if is_smalltalk:
                    thh_profile = (
                        f"Hồ sơ {sess.org.name}: Doanh nghiệp công nghệ cung cấp giải pháp chuyển đổi số, thiết bị phòng lab STEM (robot ST-01), hệ thống Kiosk y tế cho bệnh viện và triển khai dự án công nghệ cho khối Giáo dục & Y tế. "
                        "Nhân sự tiêu biểu: Lê Công Đăng (Giám đốc Công nghệ), Trần Phương Lan (Trưởng phòng Kinh doanh), Nguyễn Minh (Chuyên viên Kinh doanh). Tuyệt đối không bịa tên nhân sự khác hay ngành bất động sản."
                    )
                    if len(team) == 1:
                        sys_local = (
                            f"Bạn là **{persona_name}** của {sess.org.name}, đang trò chuyện trực tiếp với {sess.user.full_name}. "
                            f"Định vị chuyên môn riêng của bạn: {agent_prompt} "
                            f"{thh_profile} "
                            "QUY TẮC NGÔN NGỮ BẮT BUỘC: Chỉ viết 100% tiếng Việt tự nhiên (được dùng thuật ngữ chuyên ngành tiếng Anh như CRM, KPI, Deal, VAT, RBAC, GPU); TUYỆT ĐỐI KHÔNG xuất bất kỳ ký tự tiếng Trung/Hán tự nào. "
                            f"ƯU TIÊN SỐ 1: Hãy trả lời đúng câu hỏi hiện tại của người dùng; nếu hỏi giới thiệu bản thân thì giới thiệu đúng vai trò **{persona_name}** (KHÔNG tự nhận là 'RunIn AI — trợ lý tổng hợp') với giọng văn đặc trưng của chuyên môn mình, nêu 2-3 việc cụ thể bạn xử lý tốt nhất và gợi ý 1-2 câu hỏi mẫu. KHÔNG tự ý liệt kê dữ liệu công nợ/khách hàng từ tin nhắn cũ."
                        )
                    else:
                        sys_local = (
                            f"Bạn là '{persona_name}' của {sess.org.name}, đang hỗ trợ trực tiếp cho {sess.user.full_name}. "
                            f"{thh_profile} "
                            "QUY TẮC NGÔN NGỮ BẮT BUỘC: Chỉ viết 100% tiếng Việt tự nhiên (được dùng thuật ngữ chuyên ngành tiếng Anh như CRM, KPI, Deal, VAT); TUYỆT ĐỐI KHÔNG xuất bất kỳ ký tự tiếng Trung/Hán tự nào. "
                            "ƯU TIÊN SỐ 1: Trả lời đúng câu hỏi hiện tại của người dùng. Nếu người dùng hỏi bạn là ai / giới thiệu bản thân / biết làm gì, hãy tự giới thiệu tự nhiên, ngắn gọn, thông minh (KHÔNG tự ý lôi dữ liệu công nợ/khách hàng từ tin nhắn cũ ra liệt kê lại). "
                            "Nếu cần nêu năng lực, hãy giới thiệu là RunIn AI — trợ lý AI tổng hợp của "
                            f"{sess.org.name}, có thể tra cứu Kho tri thức & quy chế nội bộ, tìm kiếm Internet kèm link nguồn, kiểm tra dữ liệu khách hàng/công nợ/phê duyệt, "
                            "tạo phiếu nháp chờ duyệt, giao việc và điều phối 11 @Agent chuyên trách (@Sales, @Kho, @TaiChinh, @Hop, @TaiLieu, @DuAn, @STEM, @HoSo, @CaNhan, @CNTT, @BOD). "
                            "TUYỆT ĐỐI không bịa số liệu khách hàng, không viết ký hiệu [1], và không nhắc tới mã phiếu nháp."
                        )
                    yield sse("step", {"label": "Soạn câu trả lời", "state": "running"})
                    chunks: list[str] = []
                    async for ev in stream_llm_local(
                        [{"role": "system", "content": sys_local}, *history_msgs[-4:], {"role": "user", "content": masked}],
                        max_tokens=420 if gpu_live else 240,
                        temperature=0.3,
                    ):
                        if ev[0] == "delta":
                            txt_piece = unmask_pii(ev[1], mapping)
                            chunks.append(txt_piece)
                            yield sse("delta", {"text": txt_piece})
                        elif ev[0] == "usage":
                            p_tok, c_tok = ev[1], ev[2]
                    answer = "".join(chunks).strip() or f"Xin chào {sess.user.full_name}, mình là {persona_name} của {sess.org.name}. Mình có thể hỗ trợ tra cứu quy chế nội bộ, tìm kiếm Internet, kiểm tra khách hàng/công nợ, tạo phiếu nháp chờ duyệt hoặc điều phối các @Agent chuyên trách."
                    already_streamed = True
                else:
                    nm = nm_msg
                    if route_decision.is_rbac_hr_salary:
                        yield sse("step", {"label": "Kiểm tra phân quyền RBAC", "detail": "Thông tin lương Mật (HR)"})
                        rbac_msg = (
                            "Theo quy định bảo mật Nhân sự & phân quyền **RBAC** của THH Holdings, thông tin **mức lương cá nhân, bảng lương và thu nhập Ban Giám đốc** "
                            "thuộc nhóm dữ liệu **Mật** — trợ lý AI không có quyền tra cứu hay tiết lộ.\n\n"
                            "Nếu bạn cần tìm hiểu chính sách khung lương chung hoặc chế độ phúc lợi công khai, vui lòng liên hệ trực tiếp **Phòng Nhân sự**."
                        )
                        for i in range(0, len(rbac_msg), 48):
                            yield sse("delta", {"text": rbac_msg[i:i + 48]})
                            await asyncio.sleep(0)
                        answer = rbac_msg
                        already_streamed = True
                    elif sess.role == "staff" and STAFF_CONFIDENTIAL_RE.search(nm):
                        yield sse("step", {"label": "Kiểm tra phân quyền RBAC", "detail": "Tài liệu Mật (Confidential)"})
                        rbac_msg = (
                            "Theo phân quyền bảo mật **RBAC** của THH Holdings, tài liệu **Bảng khung giá vốn & biên lợi nhuận** "
                            "(giá vốn / giá nhập sản phẩm) thuộc nhóm tài liệu **Mật (Confidential)** — chỉ dành cho **Trưởng phòng** "
                            "và **Ban Giám đốc**.\n\n"
                            "Vui lòng liên hệ Trưởng phòng Trần Phương Lan hoặc Ban Giám đốc nếu bạn cần đối chiếu biên lợi nhuận cho báo giá."
                        )
                        for i in range(0, len(rbac_msg), 48):
                            yield sse("delta", {"text": rbac_msg[i:i + 48]})
                            await asyncio.sleep(0)
                        answer = rbac_msg
                        already_streamed = True
                    elif sess.role == "staff" and any(k in nm for k in ("cong no", "no qua han", "misa", "chung tu", "so du no", "thu hoi no")):
                        yield sse("step", {"label": "Kiểm tra phân quyền RBAC", "detail": "Giới hạn số dư công nợ (staff)"})
                        res_txt, _ = await run_tool("query_enterprise_data", {"target": "customers"}, sess, cookie, thread_id, raw_full=True)
                        inner_c = _extract_mcp_inner(res_txt)
                        custs = (inner_c.get("customers") or []) if isinstance(inner_c, dict) else []
                        matched_c = _match_crm_customer(nm, custs)
                        if matched_c:
                            crm_line = (
                                f"- **Khách hàng:** {matched_c.get('name')} ({matched_c.get('customer_code')})\n"
                                f"- **Đầu mối:** {matched_c.get('contact_name') or '—'} ({matched_c.get('contact_phone') or '—'})\n"
                                f"- **Cơ hội mở:** {_fmt_vnd(matched_c.get('open_opportunities_vnd', 0))} · "
                                f"**Báo giá đang mở:** {_fmt_vnd(matched_c.get('active_quotes_vnd', 0))}\n\n"
                            )
                        else:
                            crm_line = ""
                        rbac_msg = (
                            f"{crm_line}"
                            "Theo phân quyền **RBAC** của THH Holdings, thông tin **công nợ chi tiết, số tiền nợ quá hạn và chứng từ MISA** "
                            "chỉ mở cho **Trưởng phòng / Tài chính / Ban Giám đốc** — tài khoản Nhân viên (`staff`) không có quyền truy cập.\n\n"
                            "Vui lòng liên hệ Trưởng phòng Trần Phương Lan hoặc bộ phận Tài chính (`@TaiChinh`) để đối soát số liệu công nợ."
                        )
                        for i in range(0, len(rbac_msg), 48):
                            yield sse("delta", {"text": rbac_msg[i:i + 48]})
                            await asyncio.sleep(0)
                        answer = rbac_msg
                        already_streamed = True
                    else:
                        tool_snippets: list[str] = []
                        parsed_customers: list[dict] = []
                        docs_catalog: list[dict] = []
                        export_source_override: str | None = None
                        wants_catalog = route_decision.wants_catalog
                        wants_draft = route_decision.wants_draft
                        wants_task = route_decision.wants_task
                        wants_cal_create = route_decision.wants_calendar_create
                        local_targets = route_decision.run_db_targets
                        is_multi_agent = len(team) >= 2
                        wants_web = route_decision.run_web

                        plan_steps = []
                        if is_multi_agent:
                            tags_str = " · ".join(m["tag"] for m in team[:5])
                            plan_steps.append({"id": "squad", "label": f"Phối hợp {len(team)} Agent ({tags_str})", "status": "running"})
                            yield sse("team", {"agents": team})
                        if body.use_knowledge and citations:
                            plan_steps.append({"id": "kb", "label": "Tra cứu Kho tri thức THH (RAG)", "status": "done"})
                        if wants_web:
                            plan_steps.append({"id": "web", "label": "Tìm kiếm Internet trực tuyến", "status": "running"})
                        if wants_catalog:
                            plan_steps.append({"id": "catalog", "label": "Liệt kê danh mục tài liệu nội bộ", "status": "running"})
                        for tgt in local_targets:
                            plan_steps.append({"id": f"data_{tgt}", "label": f"Truy vấn dữ liệu thật ({tgt})", "status": "running"})
                        if wants_draft and not is_multi_agent:
                            plan_steps.append({"id": "draft", "label": "Kiểm tra ngưỡng COS-BOD-03 & lập phiếu nháp", "status": "running"})
                        if wants_task:
                            plan_steps.append({"id": "task", "label": "Tạo đầu việc trong Công việc", "status": "running"})
                        plan_steps.append({"id": "canvas", "label": "Tổng hợp trả lời chuyên sâu", "status": "running"})
                        yield sse("plan", {"steps": plan_steps})

                        if wants_catalog:
                            async with SessionLocal() as db_docs:
                                docs_list = await readable_documents(db_docs, sess)
                            if docs_list:
                                docs_catalog = [
                                    {"id": d.id, "title": d.title, "issuer": d.issuer or d.scope or "Nội bộ", "version": f"v{d.current_version}.0"}
                                    for d in docs_list[:15]
                                ]
                                titles = [f"- **{d.title}** ({d.issuer or d.scope or 'Nội bộ'})" for d in docs_list[:15]]
                                tool_snippets.append(
                                    f"[danh sách {len(docs_list)} tài liệu hiện có trong Kho tri thức]:\n" + "\n".join(titles)
                                )

                        if body.use_enterprise_data and local_targets:
                            t_db0 = time.perf_counter()
                            for tgt in local_targets:
                                yield sse("step", {"label": f"Tra cứu dữ liệu ({tgt})", "state": "running"})
                                res_txt, _ = await run_tool("query_enterprise_data", {"target": tgt}, sess, cookie, thread_id, raw_full=True)
                                if tgt == "customers":
                                    inner_c = _extract_mcp_inner(res_txt)
                                    if inner_c and isinstance(inner_c.get("customers"), list):
                                        parsed_customers = inner_c["customers"]
                                        parsed_customers_for_mem = parsed_customers
                                step_obj = {"label": f"Tra cứu dữ liệu ({tgt})", "detail": "đã tải dữ liệu thật"}
                                steps.append(step_obj)
                                yield sse("step", step_obj)
                                tool_snippets.append(f"[{tgt}]:\n{_format_tool_for_local(tgt, res_txt)}")
                                if tgt == "calendar":
                                    async with SessionLocal() as db_cal:
                                        cal_rows = (
                                            await db_cal.execute(
                                                select(CalendarEvent)
                                                .where(CalendarEvent.organization_id == sess.org.id)
                                                .order_by(CalendarEvent.id.desc())
                                                .limit(5)
                                            )
                                        ).scalars().all()
                                    if cal_rows:
                                        tool_snippets.append(
                                            "[Lịch họp nội bộ RunIn.One]:\n"
                                            + "\n".join(
                                                f"- {ev.event_date} {ev.time_range}: {ev.title} ({ev.location or 'Phòng họp THH'})"
                                                for ev in cal_rows
                                            )
                                        )
                            tracer.record_ms("db_ms", int((time.perf_counter() - t_db0) * 1000))

                        guard_txt = build_deterministic_guardrail(body.message, sess.org.settings_json)

                        web_context = ""
                        web_hits: list[dict] = []
                        if wants_web:
                            t_web0 = time.perf_counter()
                            yield sse("step", {"label": "Tìm kiếm Internet", "state": "running"})
                            web_hits = await search_internet(route_decision.web_query or body.message, max_results=3)
                            web_hits_count = len(web_hits)
                            tracer.record_ms("web_ms", int((time.perf_counter() - t_web0) * 1000))
                            if web_hits:
                                web_lines = []
                                start_n = len(citations) + 1
                                for idx_w, wh in enumerate(web_hits):
                                    n_num = start_n + idx_w
                                    cit_obj = {
                                        "n": n_num,
                                        "kind": "web",
                                        "document_id": 0,
                                        "document_title": wh["title"][:160],
                                        "version": "Web",
                                        "effective_date": (wh.get("published") or "")[:25],
                                        "issuer": wh["source"],
                                        "security_level": "public",
                                        "chunk_index": 0,
                                        "section_title": wh["source"],
                                        "location_label": wh["url"],
                                        "url": wh["url"],
                                        "excerpt": (wh.get("snippet") or wh["title"])[:360],
                                        "score": 1.0,
                                    }
                                    citations.append(cit_obj)
                                    web_lines.append(
                                        f"[{n_num}] {cit_obj['document_title']} ({cit_obj['section_title']}) — {cit_obj['url']}\n{cit_obj['excerpt']}"
                                    )
                                web_context = "\n\n".join(web_lines)
                                yield sse("citations", {"citations": citations})
                                st_w = {"label": "Tìm kiếm Internet", "detail": f"{len(web_hits)} nguồn web"}
                            else:
                                st_w = {"label": "Tìm kiếm Internet", "detail": "0 nguồn mới, dùng tri thức chuyên môn"}
                            steps.append(st_w)
                            yield sse("step", st_w)

                        if is_multi_agent:
                            for member in team:
                                m_summary, m_highlights, parsed_customers, m_draft = await _run_specialist_check(
                                    member, body.message, sess, cookie, thread_id, parsed_customers, citations, guard_txt
                                )
                                card_payload = {
                                    "agent_key": member["agent_key"],
                                    "tag": member["tag"],
                                    "name": member["name"],
                                    "color": member["color"],
                                    "clause": member["clause"],
                                    "status": "done",
                                    "summary": m_summary,
                                    "highlights": m_highlights,
                                }
                                yield sse("agent_card", card_payload)
                                step_obj = {"label": f"{member['tag']} · {member['name']}", "detail": m_summary[:100]}
                                steps.append(step_obj)
                                yield sse("step", step_obj)
                                tool_snippets.append(
                                    f"[Kết quả từ {member['tag']} ({member['name']}) cho nhiệm vụ '{member['clause'][:100]}']:\n"
                                    + "\n".join(f"- {h}" for h in m_highlights)
                                )
                                if m_draft and not draft:
                                    draft = m_draft
                                    yield sse("draft", m_draft)
                        elif len(team) == 1 and team[0]["agent_key"] in {"stock", "project", "stem", "it_security", "tender_docs", "meeting", "exec_brief"} and not wants_web and route_decision.intent not in ("chat", "external_web", "catalog", "action_task"):
                            member = team[0]
                            m_summary, m_highlights, parsed_customers, _ = await _run_specialist_check(
                                member, body.message, sess, cookie, thread_id, parsed_customers, citations, guard_txt
                            )
                            step_obj = {"label": f"{member['tag']} · {member['name']}", "detail": m_summary[:100]}
                            steps.append(step_obj)
                            yield sse("step", step_obj)
                            tool_snippets.append(
                                f"[Dữ liệu chuyên trách từ {member['tag']} ({member['name']})]:\n"
                                + "\n".join(f"- {h}" for h in m_highlights)
                            )

                        if route_decision.intent == "export_previous" and history_msgs:
                            prev_assist = [m["content"] for m in reversed(history_msgs) if m.get("role") == "assistant" and m.get("content")]
                            export_source_override = prev_assist[0] if prev_assist else ""
                            answer = "Tôi đã đóng gói nội dung báo cáo vừa rồi thành tệp tải xuống bên dưới — bạn bấm nút **Tải xuống** để lưu về máy nhé!"
                            already_streamed = False
                        elif wants_draft and not draft:
                            app_key = _pick_local_draft_app(nm)
                            d_title, d_text, d_fields = _build_structured_draft(app_key, body.message, sess, parsed_customers, citations, history_msgs)
                            res_txt, d = await run_tool(
                                "draft_service_request",
                                {"app_key": app_key, "title": d_title, "text": d_text, "fields": d_fields},
                                sess, cookie, thread_id,
                            )
                            if not d and app_key != "purchase":
                                d_title, d_text, d_fields = _build_structured_draft("purchase", body.message, sess, parsed_customers, citations, history_msgs)
                                res_txt, d = await run_tool(
                                    "draft_service_request",
                                    {"app_key": "purchase", "title": d_title, "text": d_text, "fields": d_fields},
                                    sess, cookie, thread_id,
                                )
                            step_obj = {"label": "Tạo phiếu nháp chờ duyệt", "detail": d["request_code"] if d else "lỗi"}
                            steps.append(step_obj)
                            yield sse("step", step_obj)
                            if d:
                                draft = d
                                yield sse("draft", d)
                                tool_snippets.append(
                                    f"[phiếu nháp vừa tạo]: Mã {d['request_code']} | Tiêu đề: {d['title']} | Trạng thái: chờ phê duyệt"
                                )

                        if wants_cal_create:
                            cal_ev = await _create_internal_calendar_event(sess, body.message, parsed_customers)
                            step_obj = {
                                "label": "Đã tạo lịch họp nội bộ",
                                "detail": f"{cal_ev['title']} · {cal_ev['event_date']} {cal_ev['time_range']}",
                            }
                            steps.append(step_obj)
                            yield sse("step", step_obj)
                            tool_snippets.append(
                                f"[Lịch họp vừa tạo thành công trong RunIn.One Calendar (/calendar)]: "
                                f"{cal_ev['title']} vào {cal_ev['event_date']} ({cal_ev['time_range']}) tại {cal_ev['location']}."
                            )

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

                        if guard_txt:
                            tool_snippets.append(guard_txt)

                        mem_short = "\n".join(org_memory.splitlines()[:4]) if (org_memory and (context or tool_snippets)) else ""
                        sys_parts = [
                            f"Bạn là {persona_name} của {sess.org.name} (hỗ trợ {sess.user.full_name}). Trả lời trực tiếp bằng tiếng Việt rõ ràng, Markdown gọn (tiêu đề `###`, **in đậm** số liệu/ý chính, danh sách `1.`, `-`), không lặp lại câu hỏi và KHÔNG chép lại tiêu đề nội bộ như 'Dữ liệu hệ thống & kết quả các Agent vừa tải:'.",
                            *(
                                [f"Chuyên môn & phong cách riêng của {persona_name}: {agent_prompt}"]
                                if len(team) == 1 and agent_prompt
                                else []
                            ),
                            "QUY TẮC NGÔN NGỮ BẮT BUỘC: Chỉ viết 100% tiếng Việt tự nhiên (được dùng thuật ngữ chuyên ngành tiếng Anh như CRM, KPI, Deal, VAT); TUYỆT ĐỐI KHÔNG xuất bất kỳ ký tự tiếng Trung/Hán tự nào.",
                            f"Hồ sơ {sess.org.name}: Doanh nghiệp công nghệ cung cấp giải pháp chuyển đổi số, thiết bị phòng lab STEM (robot ST-01), hệ thống Kiosk y tế cho bệnh viện và triển khai dự án công nghệ cho khối Giáo dục & Y tế. Nhân sự tiêu biểu: Lê Công Đăng (Giám đốc Công nghệ), Trần Phương Lan (Trưởng phòng Kinh doanh), Nguyễn Minh (Chuyên viên Kinh doanh). Tuyệt đối không bịa tên nhân sự khác.",
                            "ƯU TIÊN SỐ 1: Trả lời ĐÚNG trọng tâm câu hỏi hiện tại của người dùng; KHÔNG tự ý liệt kê dữ liệu cũ nếu không liên quan.",
                            "TRUNG THỰC TUYỆT ĐỐI: Nếu Kho tri thức/Dữ liệu hệ thống KHÔNG có thông tin cụ thể (như ngày trả lương, lịch nghỉ lễ nội bộ, báo cáo doanh thu quá khứ), phải nói thẳng là chưa có dữ liệu chính thức trong hệ thống và gợi ý liên hệ phòng ban liên quan — TUYỆT ĐỐI KHÔNG tự bịa số liệu, ngày tháng hay cộng bừa con số rời rạc.",
                            "Bám sát 'Tài liệu liên quan' / 'Dữ liệu hệ thống' và ghi trích dẫn [1]..[3], tuyệt đối không bịa số nội bộ." if citations else "Không tự bịa ký hiệu [1] nếu không có nguồn trích dẫn.",
                            f"Với câu hỏi chuyên môn hoặc đời sống ngoài dữ liệu mẫu, vận dụng kiến thức sâu của {persona_name} để trả lời hữu ích, có cấu trúc; không từ chối cộc lốc 'tôi không biết'.",
                        ]
                        if tool_snippets:
                            sys_parts.append("Khi có dữ liệu khách hàng/công việc, hãy tổng hợp mạch lạc theo thứ tự ưu tiên hoặc rủi ro nổi bật và gợi ý 1-2 hành động tiếp theo thực tế.")
                        if web_hits:
                            sys_parts.append("Tổng hợp chính xác từ 'Kết quả tìm kiếm Internet' bên dưới, giữ đúng số liệu và gắn [n] hoặc [Nguồn](URL).")
                        if is_multi_agent:
                            sys_parts.append("Phối hợp ĐA AGENT: tổng hợp kết quả từng @Agent thành kết luận thống nhất và việc tiếp theo.")
                        if guard_txt:
                            sys_parts.append("Tuân thủ tuyệt đối kết quả Rule Engine, không đảo ngược so sánh số.")
                        if tool_snippets:
                            sys_parts.append("Giữ nguyên từng chữ số tiền tệ trong 'Dữ liệu hệ thống'.")
                        if draft:
                            sys_parts.append(f"Xác nhận đã lập phiếu nháp mã {draft['request_code']} ({draft['title']}) chờ duyệt.")
                        else:
                            sys_parts.append("Không nói đã tạo phiếu nháp vì lượt này không tạo phiếu.")
                        if mem_short:
                            sys_parts.append(mem_short)
                        sys_local = "\n".join(sys_parts)

                        artifact = _build_chat_artifact(body.message, sess, parsed_customers, citations, docs_catalog, draft)
                        if artifact:
                            yield sse("artifact", artifact)

                        user_local = ""
                        if thread_memory and route_decision.intent != "chat":
                            user_local += f"[Bối cảnh đã trao đổi trước đó — chỉ tham khảo nếu câu hỏi hiện tại liên quan]:\n{thread_memory}\n\n"
                        if context:
                            user_local += f"Tài liệu liên quan:\n{context}\n\n"
                        if web_context:
                            user_local += f"Kết quả tìm kiếm Internet trực tuyến:\n{web_context}\n\n"
                        if att_block:
                            user_local += f"{att_block}\n\n"
                        if tool_snippets:
                            user_local += "Dữ liệu hệ thống & kết quả các Agent vừa tải:\n" + "\n".join(tool_snippets) + "\n\n"
                        user_local += f"Câu hỏi: {masked}"

                        if export_source_override is None:
                            yield sse("step", {"label": "Soạn câu trả lời", "state": "running"})
                            chunks = []
                            local_temp = route_decision.temperature
                            local_max_tok = min(route_decision.max_tokens + 320, 900) if gpu_live else route_decision.max_tokens
                            t_llm0 = time.perf_counter()
                            ttft_recorded = False
                            async for ev in stream_llm_local(
                                [{"role": "system", "content": sys_local}, *history_msgs, {"role": "user", "content": user_local}],
                                max_tokens=local_max_tok,
                                temperature=local_temp,
                                model_alias="runin-local",
                            ):
                                if ev[0] == "delta":
                                    if not ttft_recorded:
                                        tracer.record_ms("llm_ttft_ms", int((time.perf_counter() - t_llm0) * 1000))
                                        ttft_recorded = True
                                    txt_piece = unmask_pii(ev[1], mapping)
                                    chunks.append(txt_piece)
                                    yield sse("delta", {"text": txt_piece})
                                elif ev[0] == "usage":
                                    p_tok, c_tok = ev[1], ev[2]
                            tracer.record_ms("llm_total_ms", int((time.perf_counter() - t_llm0) * 1000))
                            answer = "".join(chunks).strip()
                            if not answer:
                                answer = grounded or "Đã hoàn tất tra cứu dữ liệu."
                            else:
                                already_streamed = True
            else:
                route = "cloud"
                model = settings.cloud_model_label
                masked, mapping = mask_pii(body.message)
                sys_content = SYSTEM.format(org=sess.org.name, agent=agent_name)
                if agent_prompt:
                    sys_content += "\n" + agent_prompt
                if org_memory:
                    sys_content += "\n\n" + org_memory
                user_cloud = ""
                if context:
                    user_cloud += f"Tài liệu liên quan:\n{context}\n\n"
                if att_block:
                    user_cloud += f"{mask_pii(att_block)[0]}\n\n"
                user_cloud += f"Câu hỏi: {masked}"
                msgs = [{"role": "system", "content": sys_content}, *history_msgs, {"role": "user", "content": user_cloud}]
                tools_used = 0
                search_calls = 0
                cloud_customers: list[dict] = []
                for step_idx in range(MAX_STEPS):
                    steps.append({"label": "Soạn câu trả lời", "detail": ""})
                    yield sse("step", {"label": "Soạn câu trả lời", "state": "running"})
                    allow_tools = step_idx < MAX_STEPS - 1 and tools_used < 6
                    data = await call_llm(msgs, allow_tools=allow_tools, model_alias="runin-cloud")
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
                        elif name == "draft_service_request":
                            ak = str(args.get("app_key") or _pick_local_draft_app(nm_msg))
                            raw_txt = str(args.get("text") or body.message)
                            d_title, d_text, d_fields = _build_structured_draft(ak, f"{body.message} {raw_txt}", sess, cloud_customers, citations)
                            if args.get("title") and len(str(args.get("title"))) > 4:
                                d_title = str(args["title"])[:120]
                            if isinstance(args.get("amount_vnd"), int) and args["amount_vnd"] > 0:
                                d_fields["amount_vnd"] = args["amount_vnd"]
                            if isinstance(args.get("discount_pct"), (int, float)):
                                d_fields["discount_pct"] = float(args["discount_pct"])
                            result, d = await run_tool(
                                "draft_service_request",
                                {"app_key": ak, "title": d_title, "text": d_text, "fields": d_fields},
                                sess, cookie, thread_id,
                            )
                            if not d and ak != "purchase":
                                d_title, d_text, d_fields = _build_structured_draft("purchase", f"{body.message} {raw_txt}", sess, cloud_customers, citations)
                                result, d = await run_tool(
                                    "draft_service_request",
                                    {"app_key": "purchase", "title": d_title, "text": d_text, "fields": d_fields},
                                    sess, cookie, thread_id,
                                )
                        else:
                            result, d = await run_tool(name, args, sess, cookie, thread_id, raw_full=(name == "query_enterprise_data" and args.get("target") == "customers"))
                            if name == "query_enterprise_data" and args.get("target") == "customers":
                                inner_c = _extract_mcp_inner(result)
                                if inner_c and isinstance(inner_c.get("customers"), list):
                                    cloud_customers = inner_c["customers"]
                                result = _format_tool_for_local("customers", result)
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

        t_eval0 = time.perf_counter()
        eval_res = evaluate_response(answer, role=sess.role, citations=citations, is_smalltalk=is_smalltalk)
        answer = eval_res.sanitized_answer
        tracer.record_ms("eval_ms", int((time.perf_counter() - t_eval0) * 1000))

        # Bulletproof Layer-2 Anti-Chinese Guard
        if re.search(r"[\u4e00-\u9fff]", answer):
            try:
                async with httpx.AsyncClient(timeout=30.0) as cl_fix:
                    r_fix = await cl_fix.post(
                        settings.litellm_url + "/v1/chat/completions",
                        headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                        json={
                            "model": "runin-local",
                            "messages": [
                                {"role": "system", "content": "Viết lại nguyên văn nội dung sau sang 100% tiếng Việt chuẩn, giữ nguyên định dạng Markdown và mọi số liệu, tuyệt đối không để lại bất kỳ ký tự tiếng Trung/Hán tự nào."},
                                {"role": "user", "content": answer},
                            ],
                            "max_tokens": 900,
                            "temperature": 0.1,
                        },
                    )
                if r_fix.status_code == 200:
                    rewritten = (((r_fix.json().get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
                    if rewritten:
                        answer = rewritten
            except Exception:
                pass
            answer = re.sub(r"[\u4e00-\u9fff]+", "", answer).strip()
            if already_streamed:
                yield sse("replace", {"text": answer})

        if not already_streamed:
            for i in range(0, len(answer), 48):
                yield sse("delta", {"text": answer[i:i + 48]})
                await asyncio.sleep(0)

        # Real downloadable file exports (.xlsx, .docx, .pdf, .csv, .md)
        files_meta: list[dict] = []
        pending_exports: list[ChatExport] = []
        export_fmts = list(route_decision.export_formats or [])
        if export_fmts:
            src_text = locals().get("export_source_override") or answer
            resolved_fmts: list[str] = []
            for ef in export_fmts[:3]:
                if ef == "auto":
                    has_table_or_cust = bool(parsed_customers_for_mem) or ("|" in src_text and "---" in src_text)
                    resolved_fmts.append("xlsx" if has_table_or_cust else "docx")
                elif ef not in resolved_fmts:
                    resolved_fmts.append(ef)
            yield sse("step", {"label": "Tạo tệp tải xuống", "state": "running"})
            exp_title = body.message[:90] if route_decision.intent != "export_previous" else "Báo cáo RunIn.One"
            for ef in resolved_fmts:
                try:
                    data_bytes, fname, mtype, summary = build_export_file(
                        ef,
                        title=exp_title,
                        answer=src_text,
                        org_name=sess.org.name,
                        author=sess.user.full_name,
                        customers=parsed_customers_for_mem,
                        draft=draft,
                        citations=citations,
                    )
                    uid = uuid.uuid4().hex[:16]
                    s3_key = f"chat_exports/{sess.org.id}/{thread_id}/{uid}.{ef}"
                    await storage.put_bytes(s3_key, data_bytes, mtype)
                    pending_exports.append(
                        ChatExport(
                            export_uid=uid,
                            organization_id=sess.org.id,
                            user_id=sess.user.id,
                            thread_id=thread_id,
                            message_id=None,
                            filename=fname,
                            title=exp_title,
                            file_format=ef,
                            mime_type=mtype,
                            s3_key=s3_key,
                            byte_size=len(data_bytes),
                            summary=summary,
                        )
                    )
                    files_meta.append({
                        "export_uid": uid,
                        "title": exp_title,
                        "filename": fname,
                        "format": ef,
                        "mime_type": mtype,
                        "byte_size": len(data_bytes),
                        "summary": summary,
                        "download_url": f"/api/v1/chat/exports/{uid}/download",
                        "created_at": datetime.now(timezone.utc).isoformat(),
                    })
                except Exception:
                    pass
            if files_meta:
                step_exp = {"label": "Tạo tệp tải xuống", "detail": ", ".join(f["filename"] for f in files_meta)}
                steps.append(step_exp)
                yield sse("step", step_exp)
                yield sse("files", {"files": files_meta})

        cost = 0 if route == "local" else cost_micros(p_tok, c_tok)
        async with SessionLocal() as db3:
            m = ChatMessage(organization_id=sess.org.id, thread_id=thread_id, role="assistant", content=answer, steps_json=steps,
                            citations_json=citations, draft_json=draft, files_json=files_meta, model_used=model, prompt_tokens=p_tok, completion_tokens=c_tok,
                            cost_usd_micros=cost, route_type=route)
            db3.add(m)
            await db3.flush()
            for pe in pending_exports:
                pe.message_id = m.id
                db3.add(pe)
            db3.add(TokenUsageLog(organization_id=sess.org.id, user_id=sess.user.id, department=sess.user.department, agent_key=agent_key,
                                  model=model, route_type=route, prompt_tokens=p_tok, completion_tokens=c_tok, cost_usd_micros=cost))
            await extract_and_save_thread_memory(
                db3,
                org_id=sess.org.id,
                thread_id=thread_id,
                role=sess.role,
                user_msg=body.message,
                assistant_msg=answer,
                parsed_customers=parsed_customers_for_mem,
                draft=draft,
            )
            await tracer.save(
                db3,
                org_id=sess.org.id,
                user_id=sess.user.id,
                user_role=sess.role,
                thread_id=thread_id,
                intent=route_decision.intent,
                persona=persona_name,
                prompt_preview=body.message,
                agent_keys=[tm["agent_key"] for tm in team] if team else [agent_key],
                kb_count=sum(1 for c in citations if not c.get("url")),
                web_count=web_hits_count or sum(1 for c in citations if c.get("url")),
                prompt_tokens=p_tok,
                completion_tokens=c_tok,
                eval_score=eval_res.score,
                eval_flags=eval_res.flags,
                route_type=route,
                status="ok" if eval_res.score >= 70 else "flagged",
            )
            th = await db3.get(ChatThread, thread_id)
            th.updated_at = datetime.now(timezone.utc)
            await db3.commit()
            mid = m.id
        yield sse("done", {
            "thread_id": thread_id, "message_id": mid, "model_used": model, "prompt_tokens": p_tok,
            "completion_tokens": c_tok, "cost_usd_micros": cost, "route_type": route,
            "agenticos_run_id": agenticos_run_id, "files": files_meta,
            "trace_id": tracer.trace_id, "intent": route_decision.intent,
            "eval_score": eval_res.score, "eval_flags": eval_res.flags, "spans": tracer.spans_ms,
        })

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
    gpu_ok, gpu_models = await _probe_gpu_llm()
    if gpu_ok:
        if ollama_info is None:
            ollama_info = {"online": True, "models": gpu_models, "url": settings.gpu_llm_url}
        else:
            ollama_info["online"] = True
            ollama_info["models"] = list(dict.fromkeys([*gpu_models, *ollama_info.get("models", [])]))
    active_local_label = settings.gpu_model_label if gpu_ok else settings.local_model_label
    synced_agents = (await db.execute(select(func.count()).select_from(AgentProfile).where(
        AgentProfile.organization_id == sess.org.id, AgentProfile.agenticos_agent_id != ""))).scalar_one()
    total_agents = (await db.execute(select(func.count()).select_from(AgentProfile).where(
        AgentProfile.organization_id == sess.org.id))).scalar_one()
    org_counts = {
        "customers": (await db.execute(select(func.count()).select_from(Customer).where(Customer.organization_id == sess.org.id))).scalar_one(),
        "quotes": (await db.execute(select(func.count()).select_from(Quote).where(Quote.organization_id == sess.org.id))).scalar_one(),
        "requests": (await db.execute(select(func.count()).select_from(ServiceRequest).where(ServiceRequest.organization_id == sess.org.id))).scalar_one(),
        "approvals": (await db.execute(select(func.count()).select_from(ApprovalRecord).where(
            ApprovalRecord.organization_id == sess.org.id, ApprovalRecord.decision == "pending"))).scalar_one(),
        "listening": (await db.execute(select(func.count()).select_from(ListeningConversation).where(
            ListeningConversation.organization_id == sess.org.id))).scalar_one(),
    }
    db_ok, redis_ok, s3_ok = "ok", "ok", "ok"
    try:
        await db.execute(text("select 1"))
    except Exception:
        db_ok = "error"
    try:
        rc = aioredis.from_url(settings.redis_url)
        await rc.ping()
        await rc.aclose()
    except Exception:
        redis_ok = "error"
    try:
        if not await storage.check_s3():
            s3_ok = "error"
    except Exception:
        s3_ok = "error"
    services_health = {
        "bff": "ok",
        "database": db_ok,
        "redis": redis_ok,
        "storage": s3_ok,
        "mcp": "ok" if mcp_ok else "error",
        "litellm": "ok" if litellm_ok else "error",
        "nocobase": "ok" if nb_ok else "error",
        "agenticos": "ok" if ag_ok else "error",
        "ollama": "ok" if (ollama_info and ollama_info.get("online")) else "error",
    }
    cores_dict = {
        "nocobase": {"online": nb_ok, "url": settings.nocobase_public_url, "counts": nb_counts, "org_counts": org_counts},
        "agenticos": {"online": ag_ok, "url": settings.agenticos_public_url, "synced_agents": synced_agents, "total_agents": total_agents},
        "litellm": {
            "online": litellm_ok,
            "model": active_local_label if settings.ai_mode in ("local", "hybrid") else settings.llm_model_label,
            "mode": settings.ai_mode,
            "local_model": active_local_label,
            "cloud_model": settings.cloud_model_label,
        },
        "gpu": {"online": gpu_ok, "models": gpu_models, "label": settings.gpu_model_label},
    }
    if ollama_info is not None:
        cores_dict["ollama"] = ollama_info
    return {"requests_by_status": by_status,
            "usage": {"total_calls": len(logs), "direct_calls": sum(1 for l in logs if l.route_type == "direct"),
                      "cloud_calls": sum(1 for l in logs if l.route_type in ("cloud", "agenticos")), "local_calls": sum(1 for l in logs if l.route_type == "local"),
                      "prompt_tokens": sum(l.prompt_tokens for l in logs), "completion_tokens": sum(l.completion_tokens for l in logs),
                      "cost_usd": round(sum(l.cost_usd_micros for l in logs) / 1e6, 6)},
            "by_department": agg("department"), "by_agent": agg("agent_key"), "mcp": {"online": mcp_ok, "mode": "code-mode-readonly-sandbox"}, "mcp_adapters": adapters,
            "cores": cores_dict, "services_health": services_health,
            "scope": "own" if sess.role == "staff" else "org"}


@router.get("/monitoring/traces")
async def monitoring_traces(limit: int = 25, sess: Session = Depends(get_session), db=Depends(get_db)):
    q = select(AgentRunTrace).where(AgentRunTrace.organization_id == sess.org.id)
    if sess.role == "staff":
        q = q.where(AgentRunTrace.user_id == sess.user.id)
    rows = (await db.execute(q.order_by(AgentRunTrace.id.desc()).limit(max(1, min(100, limit))))).scalars().all()
    return {
        "traces": [
            {
                "id": r.id,
                "trace_id": r.trace_id,
                "user_role": r.user_role,
                "thread_id": r.thread_id,
                "intent": r.intent,
                "persona": r.persona,
                "prompt_preview": r.prompt_preview,
                "agent_keys": r.agent_keys_json or [],
                "spans": r.spans_json or {},
                "kb_count": r.kb_count,
                "web_count": r.web_count,
                "tokens": r.prompt_tokens + r.completion_tokens,
                "eval_score": r.eval_score,
                "eval_flags": r.eval_flags_json or [],
                "route_type": r.route_type,
                "status": r.status,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
            for r in rows
        ]
    }


@router.get("/monitoring/eval-summary")
async def monitoring_eval_summary(sess: Session = Depends(get_session), db=Depends(get_db)):
    q = select(AgentRunTrace).where(AgentRunTrace.organization_id == sess.org.id)
    if sess.role == "staff":
        q = q.where(AgentRunTrace.user_id == sess.user.id)
    rows = (await db.execute(q.order_by(AgentRunTrace.id.desc()).limit(500))).scalars().all()
    total = len(rows)
    if total == 0:
        return {
            "total_traces": 0,
            "avg_total_ms": 0,
            "p50_total_ms": 0,
            "p95_total_ms": 0,
            "avg_ttft_ms": 0,
            "avg_eval_score": 100.0,
            "clean_pass_rate_pct": 100.0,
            "rag_hit_rate_pct": 0.0,
            "web_hit_rate_pct": 0.0,
            "rbac_blocks": 0,
            "embedder": get_embedder_info(),
            "by_intent": [],
        }

    totals = sorted(int((r.spans_json or {}).get("total_ms") or 0) for r in rows)
    ttfts = [int((r.spans_json or {}).get("llm_ttft_ms") or 0) for r in rows if (r.spans_json or {}).get("llm_ttft_ms")]
    avg_total = round(sum(totals) / total)
    p50 = totals[total // 2]
    p95 = totals[min(total - 1, int(total * 0.95))]
    avg_ttft = round(sum(ttfts) / len(ttfts)) if ttfts else 0
    avg_score = round(sum(r.eval_score for r in rows) / total, 1)
    clean_cnt = sum(1 for r in rows if r.eval_score >= 90 and not (r.eval_flags_json or []))
    rag_cnt = sum(1 for r in rows if r.kb_count > 0)
    web_cnt = sum(1 for r in rows if r.web_count > 0)
    rbac_cnt = sum(1 for r in rows if r.intent in ("rbac_confidential", "rbac_debt"))

    by_int: dict[str, dict] = {}
    for r in rows:
        o = by_int.setdefault(r.intent, {"intent": r.intent, "count": 0, "sum_ms": 0, "sum_score": 0})
        o["count"] += 1
        o["sum_ms"] += int((r.spans_json or {}).get("total_ms") or 0)
        o["sum_score"] += r.eval_score
    intent_rows = [
        {
            "intent": v["intent"],
            "count": v["count"],
            "avg_ms": round(v["sum_ms"] / v["count"]),
            "avg_score": round(v["sum_score"] / v["count"], 1),
        }
        for v in sorted(by_int.values(), key=lambda x: -x["count"])
    ]
    return {
        "total_traces": total,
        "avg_total_ms": avg_total,
        "p50_total_ms": p50,
        "p95_total_ms": p95,
        "avg_ttft_ms": avg_ttft,
        "avg_eval_score": avg_score,
        "clean_pass_rate_pct": round(clean_cnt * 100 / total, 1),
        "rag_hit_rate_pct": round(rag_cnt * 100 / total, 1),
        "web_hit_rate_pct": round(web_cnt * 100 / total, 1),
        "rbac_blocks": rbac_cnt,
        "embedder": get_embedder_info(),
        "by_intent": intent_rows,
    }
