"""Personal Telegram MTProto client manager using Telethon StringSession."""

import asyncio
from datetime import datetime, timezone
import secrets
import time

from telethon import TelegramClient
from telethon.errors import SessionPasswordNeededError
from telethon.sessions import StringSession

from ..crypto import make_qr_svg

_PENDING: dict[str, dict] = {}
_TTL_SECONDS = 300


def _make_client(api_id: int, api_hash: str, session_str: str = "") -> TelegramClient:
    return TelegramClient(
        StringSession(session_str),
        api_id,
        api_hash,
        device_model="RunIn.One Workspace",
        system_version="Web",
        app_version="1.0",
    )


def _format_me_label(me) -> str:
    if getattr(me, "username", None):
        return f"@{me.username}"
    full = " ".join(p for p in [getattr(me, "first_name", ""), getattr(me, "last_name", "")] if p).strip()
    if full:
        return full
    if getattr(me, "phone", None):
        return str(me.phone)
    return str(getattr(me, "id", "Telegram"))


async def _cleanup_pending(org_id: int | None = None, user_id: int | None = None):
    now = time.monotonic()
    stale: list[str] = []
    for k, v in list(_PENDING.items()):
        expired = (now - v["created_at"]) > _TTL_SECONDS
        same_user = org_id is not None and user_id is not None and v["org_id"] == org_id and v["user_id"] == user_id
        if expired or same_user:
            stale.append(k)
    for k in stale:
        entry = _PENDING.pop(k, None)
        if entry and entry.get("client"):
            try:
                await entry["client"].disconnect()
            except Exception:
                pass


def _get_owned_entry(login_id: str, org_id: int, user_id: int) -> dict:
    entry = _PENDING.get(login_id)
    if not entry or entry["org_id"] != org_id or entry["user_id"] != user_id:
        raise ValueError("Phiên đăng nhập Telegram đã hết hạn hoặc không hợp lệ.")
    if (time.monotonic() - entry["created_at"]) > _TTL_SECONDS:
        _PENDING.pop(login_id, None)
        raise ValueError("Phiên đăng nhập Telegram đã hết hạn, vui lòng tạo lại.")
    return entry


async def _finalize_login(login_id: str, entry: dict) -> dict:
    client: TelegramClient = entry["client"]
    try:
        me = await client.get_me()
        session_str = client.session.save()
        return {
            "status": "connected",
            "session_str": session_str,
            "account_label": _format_me_label(me),
            "external_user_id": str(getattr(me, "id", "")),
        }
    finally:
        _PENDING.pop(login_id, None)
        try:
            await client.disconnect()
        except Exception:
            pass


async def start_qr_login(org_id: int, user_id: int, api_id: int, api_hash: str) -> dict:
    """Start a QR login session and return login_id + SVG QR code."""
    await _cleanup_pending(org_id, user_id)
    client = _make_client(api_id, api_hash)
    await client.connect()
    try:
        qr = await client.qr_login()
    except Exception:
        await client.disconnect()
        raise
    login_id = "tgqr_" + secrets.token_urlsafe(16)
    _PENDING[login_id] = {
        "client": client,
        "qr": qr,
        "org_id": org_id,
        "user_id": user_id,
        "mode": "qr",
        "needs_2fa": False,
        "created_at": time.monotonic(),
    }
    return {
        "login_id": login_id,
        "qr_url": qr.url,
        "qr_svg": make_qr_svg(qr.url),
        "expires_in_sec": 30,
    }


async def poll_qr_login(login_id: str, org_id: int, user_id: int) -> dict:
    """Poll QR login status; recreates QR if expired or prompts for 2FA if enabled."""
    entry = _get_owned_entry(login_id, org_id, user_id)
    if entry.get("needs_2fa"):
        return {"status": "password_required"}
    qr = entry["qr"]
    try:
        await qr.wait(timeout=0.4)
        return await _finalize_login(login_id, entry)
    except asyncio.TimeoutError:
        now_utc = datetime.now(timezone.utc)
        exp = getattr(qr, "expires", None)
        if exp and (exp - now_utc).total_seconds() <= 3:
            await qr.recreate()
            return {"status": "pending", "qr_url": qr.url, "qr_svg": make_qr_svg(qr.url)}
        return {"status": "pending"}
    except SessionPasswordNeededError:
        entry["needs_2fa"] = True
        return {"status": "password_required"}


async def start_phone_login(org_id: int, user_id: int, api_id: int, api_hash: str, phone: str) -> dict:
    """Send Telegram OTP code to the user's phone number."""
    await _cleanup_pending(org_id, user_id)
    client = _make_client(api_id, api_hash)
    await client.connect()
    try:
        sent = await client.send_code_request(phone.strip())
    except Exception:
        await client.disconnect()
        raise
    login_id = "tgph_" + secrets.token_urlsafe(16)
    _PENDING[login_id] = {
        "client": client,
        "phone": phone.strip(),
        "phone_code_hash": sent.phone_code_hash,
        "org_id": org_id,
        "user_id": user_id,
        "mode": "phone",
        "needs_2fa": False,
        "created_at": time.monotonic(),
    }
    return {"login_id": login_id, "status": "code_sent"}


async def verify_phone_code(login_id: str, org_id: int, user_id: int, code: str) -> dict:
    """Verify the 5-digit Telegram login code; returns password_required if 2FA is active."""
    entry = _get_owned_entry(login_id, org_id, user_id)
    client: TelegramClient = entry["client"]
    try:
        await client.sign_in(
            phone=entry["phone"],
            code=code.strip(),
            phone_code_hash=entry["phone_code_hash"],
        )
        return await _finalize_login(login_id, entry)
    except SessionPasswordNeededError:
        entry["needs_2fa"] = True
        return {"status": "password_required"}


async def verify_2fa_password(login_id: str, org_id: int, user_id: int, password: str) -> dict:
    """Complete Telegram 2FA Cloud Password verification."""
    entry = _get_owned_entry(login_id, org_id, user_id)
    client: TelegramClient = entry["client"]
    await client.sign_in(password=password)
    return await _finalize_login(login_id, entry)


async def logout_session(api_id: int, api_hash: str, session_str: str) -> None:
    """Best-effort logout so the RunIn.One device disappears from Telegram Devices."""
    if not session_str:
        return
    client = _make_client(api_id, api_hash, session_str)
    try:
        await client.connect()
        if await client.is_user_authorized():
            await asyncio.wait_for(client.log_out(), timeout=5)
    except Exception:
        pass
    finally:
        try:
            await client.disconnect()
        except Exception:
            pass


async def list_dialogs(api_id: int, api_hash: str, session_str: str, limit: int = 15) -> list[dict]:
    """List recent personal Telegram dialogs (DMs, groups, channels)."""
    limit = min(max(int(limit or 15), 1), 30)
    client = _make_client(api_id, api_hash, session_str)
    await client.connect()
    try:
        if not await client.is_user_authorized():
            raise ValueError("Phiên Telegram cá nhân đã hết hiệu lực, vui lòng đăng nhập lại.")
        dialogs = await client.get_dialogs(limit=limit)
        out: list[dict] = []
        for d in dialogs:
            kind = "user" if d.is_user else ("group" if d.is_group else "channel")
            last_text = ""
            if d.message:
                last_text = (getattr(d.message, "message", "") or getattr(d.message, "text", "") or "")[:240]
            out.append({
                "chat_id": str(d.id),
                "title": d.name or str(d.id),
                "kind": kind,
                "unread_count": int(d.unread_count or 0),
                "last_message": last_text,
                "last_date": d.date.isoformat() if d.date else None,
            })
        return out
    finally:
        await client.disconnect()


def _sender_name(msg, fallback: str) -> str:
    sender = getattr(msg, "sender", None)
    if sender is None:
        return fallback
    full = " ".join(p for p in [getattr(sender, "first_name", ""), getattr(sender, "last_name", "")] if p).strip()
    if full:
        return full
    if getattr(sender, "title", None):
        return str(sender.title)
    if getattr(sender, "username", None):
        return f"@{sender.username}"
    return fallback


async def fetch_messages(
    api_id: int,
    api_hash: str,
    session_str: str,
    chat_id: str = "",
    query: str = "",
    limit: int = 20,
) -> list[dict]:
    """Fetch recent messages from a specific chat, global search query, or top dialogs."""
    limit = min(max(int(limit or 20), 1), 30)
    client = _make_client(api_id, api_hash, session_str)
    await client.connect()
    try:
        if not await client.is_user_authorized():
            raise ValueError("Phiên Telegram cá nhân đã hết hiệu lực, vui lòng đăng nhập lại.")
        items: list[dict] = []
        if chat_id and str(chat_id).strip():
            cid = int(str(chat_id).strip())
            entity = await client.get_entity(cid)
            title = getattr(entity, "title", None) or _format_me_label(entity)
            msgs = await client.get_messages(cid, limit=limit, search=query.strip() if query else None)
            for m in msgs:
                txt = (getattr(m, "message", "") or "").strip()
                if not txt:
                    continue
                items.append({
                    "id": m.id,
                    "chat_id": str(cid),
                    "chat_title": title,
                    "sender": "Tôi" if m.out else _sender_name(m, title),
                    "text": txt[:600],
                    "date": m.date.isoformat() if m.date else None,
                    "outgoing": bool(m.out),
                })
        elif query and query.strip():
            async for m in client.iter_messages(None, search=query.strip()[:120], limit=limit):
                txt = (getattr(m, "message", "") or "").strip()
                if not txt:
                    continue
                chat = getattr(m, "chat", None)
                title = (getattr(chat, "title", None) or _format_me_label(chat)) if chat else str(m.chat_id)
                items.append({
                    "id": m.id,
                    "chat_id": str(m.chat_id),
                    "chat_title": title,
                    "sender": "Tôi" if m.out else _sender_name(m, title),
                    "text": txt[:600],
                    "date": m.date.isoformat() if m.date else None,
                    "outgoing": bool(m.out),
                })
        else:
            dialogs = await client.get_dialogs(limit=6)
            per_chat = max(3, limit // max(len(dialogs), 1))
            for d in dialogs:
                msgs = await client.get_messages(d.id, limit=per_chat)
                for m in msgs:
                    txt = (getattr(m, "message", "") or "").strip()
                    if not txt:
                        continue
                    items.append({
                        "id": m.id,
                        "chat_id": str(d.id),
                        "chat_title": d.name or str(d.id),
                        "sender": "Tôi" if m.out else _sender_name(m, d.name or str(d.id)),
                        "text": txt[:600],
                        "date": m.date.isoformat() if m.date else None,
                        "outgoing": bool(m.out),
                    })
            items.sort(key=lambda x: x["date"] or "", reverse=True)
            items = items[:limit]
        return items
    finally:
        await client.disconnect()


async def send_message(api_id: int, api_hash: str, session_str: str, chat_id: str, text: str) -> dict:
    """Send a Telegram message from the user's personal account."""
    client = _make_client(api_id, api_hash, session_str)
    await client.connect()
    try:
        if not await client.is_user_authorized():
            raise ValueError("Phiên Telegram cá nhân đã hết hiệu lực, vui lòng đăng nhập lại.")
        sent = await client.send_message(int(str(chat_id).strip()), text.strip()[:3900])
        return {
            "message_id": sent.id,
            "chat_id": str(chat_id),
            "date": sent.date.isoformat() if sent.date else None,
        }
    finally:
        await client.disconnect()
