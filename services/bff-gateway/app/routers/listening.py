from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session
from ..clients import nocobase as nocobase_client
from ..clients import telegram_mtproto
from ..config import settings
from ..db import get_db
from ..models import AuditLog, Customer, ListeningConversation, ListeningMessage, User, UserConnectedAccount, WorkTask
from ..rag import hybrid_search
from ..crypto import unseal
from .governance import evaluate_exception
from .workspace import APPROVERS, FINANCE_ROLES, RESTRICTED, RequestBody, create_request, customer_dict, iso, normalize

router = APIRouter()

CHANNEL_LABELS = {
    "zalo_oa": "Zalo OA",
    "zalo_personal": "Zalo cá nhân",
    "viber": "Viber",
    "gmail": "Gmail",
    "telegram_personal": "Telegram cá nhân",
}
INTENT_LABELS = {"hoi_gia": "Hỏi giá", "dat_hang": "Đặt hàng", "bao_hanh": "Bảo hành", "khieu_nai": "Khiếu nại", "ho_tro": "Hỗ trợ"}


def classify_intent(text: str) -> str:
    n = normalize(text)
    if any(k in n for k in ("khieu nai", "cham tre", "sai sot", "doi soat", "loi", "phien")):
        return "khieu_nai"
    if any(k in n for k in ("bao hanh", "sua chua", "hu hong")):
        return "bao_hanh"
    if any(k in n for k in ("dat hang", "chot don", "giao hang", "thu tuc dat")):
        return "dat_hang"
    if any(k in n for k in ("bao gia", "gia", "chiet khau", "bo ", "st-01")):
        return "hoi_gia"
    return "ho_tro"


def clean_phone(phone: str) -> str:
    return "".join(ch for ch in phone if ch.isdigit())


async def match_customer(db: AsyncSession, org_id: int, sender_name: str, sender_phone: str) -> Customer | None:
    custs = (await db.execute(select(Customer).where(Customer.organization_id == org_id))).scalars().all()
    p_clean = clean_phone(sender_phone)
    n_norm = normalize(sender_name)
    for c in custs:
        if p_clean and clean_phone(c.contact_phone) == p_clean:
            return c
        if n_norm and (n_norm in normalize(c.contact_name) or n_norm in normalize(c.name)):
            return c
    return None


async def build_grounded_draft(db: AsyncSession, sess: Session, text: str, cust: Customer | None) -> tuple[str, list[dict]]:
    query = f"{cust.name} {text}" if cust else text
    res = await hybrid_search(db, sess, query, limit=2)
    hits = res.get("citations", [])
    citations = [{"n": i + 1, "document_id": h["document_id"], "document_title": h["document_title"],
                  "version": h["version"], "section_title": h["section_title"], "location_label": h["location_label"]}
                 for i, h in enumerate(hits)]
    if hits:
        excerpt = hits[0]["excerpt"].strip()
        if len(excerpt) > 190:
            excerpt = excerpt[:187].rstrip() + "..."
        draft = f"Dạ chào anh/chị, dựa trên {hits[0]['document_title']} ({hits[0]['section_title']}) [1]: {excerpt} Em xin kiểm tra thêm và phản hồi chi tiết ạ."
    elif cust:
        draft = f"Dạ chào anh/chị, hệ thống đã ghi nhận yêu cầu cho hồ sơ {cust.name} ({cust.customer_code}). Bộ phận phụ trách đang đối chiếu và sẽ phản hồi sớm ạ."
    else:
        draft = "Dạ chào anh/chị, em đã tiếp nhận thông tin và đang chuyển bộ phận phụ trách kiểm tra dữ liệu trước khi phản hồi chính thức ạ."

    if settings.ai_mode == "local" or settings.openai_api_key:
        rag_ctx = "\n".join(f"[{h['n']}] {h['document_title']} ({h['section_title']}): {h['excerpt'][:260]}" for h in hits)
        cust_ctx = f"Khách hàng: {cust.name} ({cust.customer_code})" if cust else "Khách hàng mới"
        prompt = (
            f"Bạn là trợ lý CSKH của {sess.org.name}. Hãy soạn bản nháp trả lời ngắn gọn (2-4 câu) bằng tiếng Việt lịch sự.\n"
            + (f"Giữ trích dẫn [1] nếu dùng thông tin từ tài liệu:\n{rag_ctx}\n" if rag_ctx else "")
            + f"{cust_ctx}\nTin nhắn khách hàng: {text[:500]}"
        )
        try:
            async with httpx.AsyncClient(timeout=25) as cl:
                r = await cl.post(
                    settings.litellm_url + "/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                    json={"model": "runin-fast", "messages": [{"role": "user", "content": prompt}], "temperature": 0.2, "max_tokens": 220},
                )
            if r.status_code == 200:
                ai_txt = (((r.json().get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
                if len(ai_txt) >= 20:
                    draft = ai_txt[:1200]
        except Exception:
            pass

    exc = evaluate_exception("quote", text, None, sess.org.settings_json)
    if exc:
        draft += f"\n\n[Lưu ý nội bộ {exc['rule_ref']}: {'; '.join(exc['reasons'])} — cần trình Ban Giám đốc phê duyệt ngoại lệ trước khi chốt.]"
    return draft, citations


def conv_summary(c: ListeningConversation, cust_name: str | None, paused_by_name: str | None, last_msg: str) -> dict:
    return {
        "id": c.id, "external_thread_id": c.external_thread_id, "channel": c.channel,
        "channel_label": CHANNEL_LABELS.get(c.channel, c.channel),
        "sender_name": c.sender_name, "sender_phone": c.sender_phone,
        "customer_id": c.customer_id, "customer_name": cust_name,
        "intent": c.intent, "intent_label": INTENT_LABELS.get(c.intent, c.intent),
        "status": c.status, "ai_paused": c.ai_paused, "paused_by": paused_by_name,
        "paused_at": iso(c.paused_at), "draft_reply": c.draft_reply,
        "draft_citations": c.draft_citations_json, "linked_request_code": c.linked_request_code,
        "last_message": last_msg, "last_message_at": iso(c.last_message_at),
    }


@router.get("/listening/conversations")
async def list_conversations(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(ListeningConversation).where(
        ListeningConversation.organization_id == sess.org.id).order_by(ListeningConversation.last_message_at.desc(), ListeningConversation.id.desc()))).scalars().all()
    custs = {c.id: c.name for c in (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id))).scalars()}
    users = {u.id: u.full_name for u in (await db.execute(select(User))).scalars()}
    msgs = (await db.execute(select(ListeningMessage).where(ListeningMessage.organization_id == sess.org.id)
                             .order_by(ListeningMessage.id.desc()))).scalars().all()
    last_by_conv: dict[int, str] = {}
    for m in msgs:
        if m.conversation_id not in last_by_conv:
            last_by_conv[m.conversation_id] = m.content
    items = [conv_summary(c, custs.get(c.customer_id), users.get(c.paused_by_id) if c.paused_by_id else None, last_by_conv.get(c.id, "")) for c in rows]
    stats = {
        "total": len(rows),
        "waiting_approval": sum(1 for c in rows if c.status == "waiting_approval"),
        "human_handling": sum(1 for c in rows if c.status == "human_handling"),
        "ai_paused_count": sum(1 for c in rows if c.ai_paused),
        "resolved": sum(1 for c in rows if c.status == "resolved"),
    }
    return {"conversations": items, "stats": stats, "can_approve_send": sess.role in APPROVERS}


@router.get("/listening/conversations/{conv_id}")
async def get_conversation(conv_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    c = await db.get(ListeningConversation, conv_id)
    if not c or c.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    msgs = (await db.execute(select(ListeningMessage).where(ListeningMessage.conversation_id == c.id)
                             .order_by(ListeningMessage.id))).scalars().all()
    cust = await db.get(Customer, c.customer_id) if c.customer_id else None
    paused_user = await db.get(User, c.paused_by_id) if c.paused_by_id else None
    return {
        "conversation": conv_summary(c, cust.name if cust else None, paused_user.full_name if paused_user else None, msgs[-1].content if msgs else ""),
        "customer": customer_dict(cust, sess.role in FINANCE_ROLES) if cust else None,
        "messages": [{"id": m.id, "direction": m.direction, "sender_type": m.sender_type, "sender_name": m.sender_name,
                      "content": m.content, "delivery_status": m.delivery_status, "created_at": iso(m.created_at)} for m in msgs],
        "can_approve_send": sess.role in APPROVERS,
    }


class WebhookIngestBody(BaseModel):
    channel: str = Field(default="zalo_oa")
    external_thread_id: str = Field(min_length=2, max_length=120)
    sender_name: str = Field(min_length=1, max_length=160)
    sender_phone: str = Field(default="", max_length=40)
    text: str = Field(min_length=1, max_length=2000)
    external_message_id: str = Field(default="", max_length=120)


async def ingest_channel_message(
    db: AsyncSession,
    sess: Session,
    *,
    channel: str,
    external_thread_id: str,
    sender_name: str,
    sender_phone: str,
    text: str,
    external_message_id: str = "",
) -> dict:
    """Ingest a message from any channel into Listening with customer matching & AI draft."""
    if channel not in CHANNEL_LABELS:
        raise HTTPException(400, "Kênh tiếp nhận không hợp lệ")
    ext_msg_id = (external_message_id or "").strip()[:120]
    if ext_msg_id:
        existing_msg = (
            await db.execute(
                select(ListeningMessage).where(
                    ListeningMessage.organization_id == sess.org.id,
                    ListeningMessage.external_message_id == ext_msg_id,
                )
            )
        ).scalar_one_or_none()
        if existing_msg:
            conv_existing = await db.get(ListeningConversation, existing_msg.conversation_id)
            return {
                "conversation_id": existing_msg.conversation_id,
                "ai_triggered": False,
                "ai_paused": conv_existing.ai_paused if conv_existing else False,
                "status": conv_existing.status if conv_existing else "waiting_approval",
                "deduplicated": True,
            }

    now = datetime.now(timezone.utc)
    conv = (await db.execute(select(ListeningConversation).where(
        ListeningConversation.organization_id == sess.org.id,
        ListeningConversation.channel == channel,
        ListeningConversation.external_thread_id == external_thread_id.strip(),
    ))).scalar_one_or_none()
    cust = await match_customer(db, sess.org.id, sender_name, sender_phone)
    intent = classify_intent(text)

    if conv is None:
        conv = ListeningConversation(
            organization_id=sess.org.id, external_thread_id=external_thread_id.strip(),
            channel=channel, sender_name=sender_name.strip()[:160], sender_phone=sender_phone.strip()[:40],
            customer_id=cust.id if cust else None, intent=intent, status="open", ai_paused=False, last_message_at=now,
        )
        db.add(conv)
        await db.flush()
    else:
        if not conv.customer_id and cust:
            conv.customer_id = cust.id
        conv.intent = intent
        conv.last_message_at = now
        if conv.customer_id and not cust:
            cust = await db.get(Customer, conv.customer_id)

    msg = ListeningMessage(
        organization_id=sess.org.id, conversation_id=conv.id, direction="inbound",
        sender_type="customer", sender_name=sender_name.strip()[:160], content=text.strip()[:2000],
        external_message_id=ext_msg_id, delivery_status="received",
    )
    db.add(msg)

    # ZAL-10: once taken over, ai_paused=True MUST block AI auto-drafting server-side.
    if conv.ai_paused:
        conv.status = "human_handling"
        conv.draft_reply = ""
        conv.draft_citations_json = []
        db.add(AuditLog(
            organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
            action="listening.inbound_ai_paused", resource_type="listening_conversation", resource_id=str(conv.id),
            metadata_json={"channel": conv.channel, "ai_paused": True},
        ))
        await db.commit()
        await nocobase_client.sync_listening(conv, cust.name if cust else "")
        return {"conversation_id": conv.id, "ai_triggered": False, "ai_paused": True, "status": conv.status}

    draft, citations = await build_grounded_draft(db, sess, text, cust)
    conv.draft_reply = draft
    conv.draft_citations_json = citations
    conv.status = "waiting_approval"
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="listening.inbound_drafted", resource_type="listening_conversation", resource_id=str(conv.id),
        metadata_json={"channel": conv.channel, "intent": intent},
    ))
    await db.commit()
    await nocobase_client.sync_listening(conv, cust.name if cust else "")
    return {"conversation_id": conv.id, "ai_triggered": True, "ai_paused": False, "status": conv.status, "draft_reply": draft}


@router.post("/listening/webhook/ingest")
async def webhook_ingest(body: WebhookIngestBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    return await ingest_channel_message(
        db, sess,
        channel=body.channel,
        external_thread_id=body.external_thread_id,
        sender_name=body.sender_name,
        sender_phone=body.sender_phone,
        text=body.text,
        external_message_id=body.external_message_id,
    )


class LinkCustomerBody(BaseModel):
    customer_id: int | None = None


@router.post("/listening/conversations/{conv_id}/link-customer")
async def link_customer(conv_id: int, body: LinkCustomerBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    conv = await db.get(ListeningConversation, conv_id)
    if not conv or conv.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    if body.customer_id is not None:
        cust = await db.get(Customer, body.customer_id)
        if not cust or cust.organization_id != sess.org.id:
            raise HTTPException(404, "Không tìm thấy khách hàng")
    conv.customer_id = body.customer_id
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
                    action="listening.link_customer", resource_type="listening_conversation", resource_id=str(conv.id),
                    metadata_json={"customer_id": body.customer_id}))
    await db.commit()
    return {"ok": True, "customer_id": conv.customer_id}


@router.post("/listening/conversations/{conv_id}/takeover")
async def takeover_conversation(conv_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    conv = await db.get(ListeningConversation, conv_id)
    if not conv or conv.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    conv.ai_paused = True
    conv.paused_by_id = sess.user.id
    conv.paused_at = datetime.now(timezone.utc)
    conv.status = "human_handling"
    conv.draft_reply = ""
    conv.draft_citations_json = []
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
                    action="listening.takeover", resource_type="listening_conversation", resource_id=str(conv.id)))
    await db.commit()
    await nocobase_client.sync_listening(conv)
    return {"ok": True, "ai_paused": True, "status": conv.status}


@router.post("/listening/conversations/{conv_id}/resume")
async def resume_conversation(conv_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    conv = await db.get(ListeningConversation, conv_id)
    if not conv or conv.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    conv.ai_paused = False
    conv.paused_by_id = None
    conv.paused_at = None
    conv.status = "open"
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
                    action="listening.resume", resource_type="listening_conversation", resource_id=str(conv.id)))
    await db.commit()
    await nocobase_client.sync_listening(conv)
    return {"ok": True, "ai_paused": False, "status": conv.status}


class SendReplyBody(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    mode: str = Field(default="approve_draft")  # approve_draft | manual


@router.post("/listening/conversations/{conv_id}/send")
async def send_reply(conv_id: int, body: SendReplyBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    conv = await db.get(ListeningConversation, conv_id)
    if not conv or conv.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    if RESTRICTED.search(normalize(body.content)):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm trước khi gửi phản hồi.")
    if body.mode == "approve_draft":
        if sess.role not in APPROVERS:
            raise HTTPException(403, "Chỉ Trưởng phòng trở lên mới được duyệt và gửi bản nháp AI.")
        sender_type = "ai_draft_sent"
    elif body.mode == "manual":
        if not conv.ai_paused:
            raise HTTPException(400, "Hãy bấm Tiếp quản (Dừng AI) trước khi gửi phản hồi trực tiếp.")
        sender_type = "staff"
    else:
        raise HTTPException(400, "Chế độ gửi không hợp lệ")

    now = datetime.now(timezone.utc)
    msg = ListeningMessage(
        organization_id=sess.org.id, conversation_id=conv.id, direction="outbound",
        sender_type=sender_type, sender_name=sess.user.full_name, content=body.content.strip(),
        delivery_status="sent", created_by_id=sess.user.id,
    )
    db.add(msg)
    conv.draft_reply = ""
    conv.draft_citations_json = []
    conv.last_message_at = now
    conv.status = "human_handling" if conv.ai_paused else "resolved"
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="listening.send", resource_type="listening_conversation", resource_id=str(conv.id),
        metadata_json={"mode": body.mode, "channel": conv.channel},
    ))
    await db.commit()
    await nocobase_client.sync_listening(conv)
    if conv.channel == "telegram_personal" and conv.external_thread_id.startswith("tg:"):
        chat_id = conv.external_thread_id.split(":", 1)[1]
        tp_cfg = ((sess.org.settings_json or {}).get("oauth_apps") or {}).get("telegram_personal") or {}
        acc = (await db.execute(select(UserConnectedAccount).where(
            UserConnectedAccount.organization_id == sess.org.id,
            UserConnectedAccount.user_id == sess.user.id,
            UserConnectedAccount.provider == "telegram_personal",
            UserConnectedAccount.status == "connected",
        ))).scalar_one_or_none()
        if acc and acc.access_token_enc and tp_cfg.get("api_id") and tp_cfg.get("api_hash"):
            try:
                await telegram_mtproto.send_message(int(tp_cfg["api_id"]), tp_cfg["api_hash"], unseal(acc.access_token_enc), chat_id, body.content.strip())
            except Exception:
                pass
    return {"ok": True, "delivery_status": "sent", "status": conv.status}


@router.post("/listening/conversations/{conv_id}/create-request")
async def create_request_from_listening(conv_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    conv = await db.get(ListeningConversation, conv_id)
    if not conv or conv.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    last_msg = (await db.execute(select(ListeningMessage).where(ListeningMessage.conversation_id == conv.id)
                                 .order_by(ListeningMessage.id.desc()).limit(1))).scalar_one_or_none()
    content = last_msg.content if last_msg else ""
    norm_txt = normalize(content)
    if "tam ung" in norm_txt:
        app_key = "advance"
    elif "mua sam" in norm_txt or "dat hang" in norm_txt:
        app_key = "purchase"
    elif conv.intent in ("hoi_gia", "dat_hang") or "bao gia" in norm_txt or "chiet khau" in norm_txt:
        app_key = "quote"
    else:
        app_key = "it"
    title = f"[{CHANNEL_LABELS.get(conv.channel, conv.channel)}] {conv.sender_name}: {(content or 'Yêu cầu từ khách')[:80]}"
    out = await create_request(app_key, RequestBody(
        title=title, text=content or title,
        fields={"customer_id": conv.customer_id, "listening_conversation_id": conv.id},
        idempotency_key=f"listen-{conv.id}-{last_msg.id if last_msg else 0}",
    ), sess, db)
    conv.linked_request_code = out["request"]["request_code"]
    await db.commit()
    return {"ok": True, "request": out["request"]}


@router.post("/listening/conversations/{conv_id}/create-task")
async def create_task_from_listening(conv_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    conv = await db.get(ListeningConversation, conv_id)
    if not conv or conv.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hội thoại")
    last_msg = (await db.execute(select(ListeningMessage).where(ListeningMessage.conversation_id == conv.id)
                                 .order_by(ListeningMessage.id.desc()).limit(1))).scalar_one_or_none()
    content = (last_msg.content if last_msg else "").strip()
    norm_txt = normalize(content)
    prio = "high" if (conv.intent == "khieu_nai" or any(k in norm_txt for k in ("khan", "gap", "ngay", "qua han"))) else "medium"
    t = WorkTask(
        organization_id=sess.org.id,
        title=f"[{CHANNEL_LABELS.get(conv.channel, conv.channel)}] {conv.sender_name}: {(content.splitlines()[0] if content else 'Xử lý hội thoại')[:120]}",
        assignee_name=sess.user.full_name,
        due_label="Trong 48 giờ",
        priority=prio,
        status="todo",
    )
    db.add(t)
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="listening.task_created", resource_type="work_task", resource_id=str(conv.id),
    ))
    await db.commit()
    await db.refresh(t)
    return {"ok": True, "task": {"id": t.id, "title": t.title, "priority": t.priority, "status": t.status}}
