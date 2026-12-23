from datetime import datetime, timedelta, timezone
import hmac
import secrets
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import RedirectResponse
import httpx
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session, require_roles
from ..clients import google_live, telegram_mtproto
from ..config import settings
from ..crypto import make_qr_svg, seal, unseal
from ..db import get_db
from ..models import (
    AuditLog, CalendarEvent, InboxMessage, Membership,
    Organization, User, UserConnectedAccount, UserLinkToken,
)
from ..rag import hybrid_search
from .cases import _extract_email, analyze_and_build_case, is_promotional_email
from .listening import ingest_channel_message

router = APIRouter()
ADMIN_ROLES = ("ceo", "admin")


def _iso(dt):
    return dt.isoformat() if dt else None


def _log(db: AsyncSession, sess: Session, action: str, rtype: str, rid: str, meta: dict | None = None):
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action=action, resource_type=rtype, resource_id=rid, metadata_json=meta or {},
    ))


def _oauth_cfg(org: Organization, provider: str) -> dict:
    apps = (org.settings_json or {}).get("oauth_apps") or {}
    saved = apps.get(provider) or {}
    if provider == "google":
        cid = saved.get("client_id") or settings.google_oauth_client_id
        csec = unseal(saved.get("client_secret_enc", "")) or settings.google_oauth_client_secret
        return {"client_id": cid, "client_secret": csec}
    if provider == "microsoft":
        cid = saved.get("client_id") or settings.microsoft_oauth_client_id
        csec = unseal(saved.get("client_secret_enc", "")) or settings.microsoft_oauth_client_secret
        tenant = saved.get("tenant_id") or settings.microsoft_oauth_tenant or "common"
        return {"client_id": cid, "client_secret": csec, "tenant_id": tenant}
    if provider == "telegram":
        tok = unseal(saved.get("bot_token_enc", "")) or settings.telegram_shared_bot_token
        uname = saved.get("bot_username") or settings.telegram_shared_bot_username
        wsec = unseal(saved.get("webhook_secret_enc", ""))
        return {"bot_token": tok, "bot_username": uname, "webhook_secret": wsec}
    if provider == "telegram_personal":
        aid = str(saved.get("api_id") or settings.telegram_api_id or "")
        ahash = unseal(saved.get("api_hash_enc", "")) or settings.telegram_api_hash
        return {"api_id": aid, "api_hash": ahash}
    return {}


# ---------------------------------------------------------------- Tầng 1: Admin 1-Time Setup
@router.get("/admin/oauth-apps")
async def get_admin_oauth_apps(sess: Session = Depends(get_session)):
    require_roles(sess, *ADMIN_ROLES)
    base = settings.public_base_url.rstrip("/")
    g = _oauth_cfg(sess.org, "google")
    m = _oauth_cfg(sess.org, "microsoft")
    t = _oauth_cfg(sess.org, "telegram")
    tp = _oauth_cfg(sess.org, "telegram_personal")
    return {
        "google": {
            "configured": bool(g["client_id"] and g["client_secret"]),
            "client_id_hint": (g["client_id"][:12] + "…") if g["client_id"] else "",
            "redirect_uri": f"{base}/api/v1/oauth/google/callback",
        },
        "microsoft": {
            "configured": bool(m["client_id"] and m["client_secret"]),
            "client_id_hint": (m["client_id"][:12] + "…") if m["client_id"] else "",
            "tenant_id": m.get("tenant_id", "common"),
            "redirect_uri": f"{base}/api/v1/oauth/microsoft/callback",
        },
        "telegram": {
            "configured": bool(t["bot_token"] and t["bot_username"]),
            "bot_username": t.get("bot_username", ""),
            "webhook_url": f"{base}/api/v1/webhooks/telegram/{sess.org.slug}",
        },
        "telegram_personal": {
            "configured": bool(tp["api_id"] and tp["api_hash"]),
            "api_id_hint": tp.get("api_id", ""),
        },
    }


class GoogleAppSave(BaseModel):
    client_id: str = Field(min_length=8, max_length=255)
    client_secret: str = Field(min_length=6, max_length=255)


@router.put("/admin/oauth-apps/google")
async def save_google_app(body: GoogleAppSave, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_ROLES)
    cfg = dict(sess.org.settings_json or {})
    apps = dict(cfg.get("oauth_apps") or {})
    apps["google"] = {"client_id": body.client_id.strip(), "client_secret_enc": seal(body.client_secret.strip())}
    cfg["oauth_apps"] = apps
    sess.org.settings_json = cfg
    _log(db, sess, "oauth_app.configured", "oauth_app", "google")
    await db.commit()
    return {"ok": True, "configured": True}


class MicrosoftAppSave(BaseModel):
    client_id: str = Field(min_length=8, max_length=255)
    client_secret: str = Field(min_length=6, max_length=255)
    tenant_id: str = "common"


@router.put("/admin/oauth-apps/microsoft")
async def save_microsoft_app(body: MicrosoftAppSave, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_ROLES)
    cfg = dict(sess.org.settings_json or {})
    apps = dict(cfg.get("oauth_apps") or {})
    apps["microsoft"] = {
        "client_id": body.client_id.strip(),
        "client_secret_enc": seal(body.client_secret.strip()),
        "tenant_id": body.tenant_id.strip() or "common",
    }
    cfg["oauth_apps"] = apps
    sess.org.settings_json = cfg
    _log(db, sess, "oauth_app.configured", "oauth_app", "microsoft")
    await db.commit()
    return {"ok": True, "configured": True}


class TelegramSharedSave(BaseModel):
    bot_token: str = Field(min_length=15, max_length=300)


@router.put("/admin/oauth-apps/telegram")
async def save_telegram_shared_app(body: TelegramSharedSave, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_ROLES)
    tok = body.bot_token.strip()
    base = settings.public_base_url.rstrip("/")
    wsec = secrets.token_urlsafe(24)
    try:
        async with httpx.AsyncClient(timeout=10) as cl:
            me = await cl.get(f"https://api.telegram.org/bot{tok}/getMe")
            if me.status_code != 200 or not me.json().get("ok"):
                raise HTTPException(400, "Bot Token không hợp lệ hoặc Telegram không phản hồi")
            bot_username = me.json()["result"].get("username", "")
            wh = await cl.post(
                f"https://api.telegram.org/bot{tok}/setWebhook",
                json={"url": f"{base}/api/v1/webhooks/telegram/{sess.org.slug}", "secret_token": wsec},
            )
            if wh.status_code != 200 or not wh.json().get("ok"):
                raise HTTPException(400, "Không đăng ký được webhook Telegram cho tên miền này")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Không kết nối được tới máy chủ Telegram")

    cfg = dict(sess.org.settings_json or {})
    apps = dict(cfg.get("oauth_apps") or {})
    apps["telegram"] = {"bot_token_enc": seal(tok), "bot_username": bot_username, "webhook_secret_enc": seal(wsec)}
    cfg["oauth_apps"] = apps
    sess.org.settings_json = cfg
    _log(db, sess, "oauth_app.configured", "oauth_app", "telegram", {"bot_username": bot_username})
    await db.commit()
    return {"ok": True, "bot_username": bot_username}


class TelegramPersonalAppSave(BaseModel):
    api_id: int = Field(gt=0)
    api_hash: str = Field(min_length=16, max_length=128)


@router.put("/admin/oauth-apps/telegram-personal")
async def save_telegram_personal_app(body: TelegramPersonalAppSave, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_ROLES)
    cfg = dict(sess.org.settings_json or {})
    apps = dict(cfg.get("oauth_apps") or {})
    apps["telegram_personal"] = {"api_id": str(body.api_id), "api_hash_enc": seal(body.api_hash.strip())}
    cfg["oauth_apps"] = apps
    sess.org.settings_json = cfg
    _log(db, sess, "oauth_app.configured", "oauth_app", "telegram_personal", {"api_id": str(body.api_id)})
    await db.commit()
    return {"ok": True, "configured": True}


@router.delete("/admin/oauth-apps/{provider}")
async def delete_oauth_app(provider: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_ROLES)
    norm = provider.replace("-", "_")
    if norm not in ("google", "microsoft", "telegram", "telegram_personal"):
        raise HTTPException(400, "Nhà cung cấp không hợp lệ")
    cfg = dict(sess.org.settings_json or {})
    apps = dict(cfg.get("oauth_apps") or {})
    apps.pop(norm, None)
    cfg["oauth_apps"] = apps
    sess.org.settings_json = cfg
    _log(db, sess, "oauth_app.removed", "oauth_app", norm)
    await db.commit()
    return {"ok": True}


# ---------------------------------------------------------------- Tầng 2: End-User 1-Click Linking
@router.get("/me/connections")
async def list_my_connections(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = {
        r.provider: r for r in (await db.execute(select(UserConnectedAccount).where(
            UserConnectedAccount.organization_id == sess.org.id, UserConnectedAccount.user_id == sess.user.id
        ))).scalars()
    }
    g = _oauth_cfg(sess.org, "google")
    m = _oauth_cfg(sess.org, "microsoft")
    t = _oauth_cfg(sess.org, "telegram")
    tp = _oauth_cfg(sess.org, "telegram_personal")
    app_ok = {
        "google": bool(g["client_id"] and g["client_secret"]),
        "telegram_personal": bool(tp["api_id"] and tp["api_hash"]),
        "telegram": bool(t["bot_token"] and t["bot_username"]),
        "microsoft": bool(m["client_id"] and m["client_secret"]),
    }
    items = []
    for prov in ("google", "telegram_personal", "telegram", "microsoft"):
        r = rows.get(prov)
        items.append({
            "provider": prov,
            "app_configured": app_ok[prov],
            "connected": bool(r and r.status == "connected"),
            "account_label": r.account_label if r else "",
            "connected_at": _iso(r.connected_at) if r else None,
            "last_sync_at": _iso(r.last_sync_at) if r else None,
            "bot_username": t.get("bot_username", "") if prov == "telegram" else "",
        })
    return {"connections": items}


async def _issue_token(db: AsyncSession, sess: Session, provider: str, prefix: str = "") -> str:
    code = prefix + secrets.token_urlsafe(20)
    db.add(UserLinkToken(
        organization_id=sess.org.id, user_id=sess.user.id, provider=provider,
        code=code, expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
    ))
    await db.commit()
    return code


@router.post("/me/connections/google/start")
async def start_google_link(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    g = _oauth_cfg(sess.org, "google")
    if not g["client_id"] or not g["client_secret"]:
        raise HTTPException(400, "Quản trị viên chưa cấu hình Google OAuth cho đơn vị này.")
    state = await _issue_token(db, sess, "google", "gg_")
    redir = f"{settings.public_base_url.rstrip('/')}/api/v1/oauth/google/callback"
    qs = urlencode({
        "client_id": g["client_id"], "redirect_uri": redir, "response_type": "code",
        "scope": "openid email profile https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events",
        "access_type": "offline", "prompt": "consent", "state": state,
    })
    return {"auth_url": f"https://accounts.google.com/o/oauth2/v2/auth?{qs}"}


@router.get("/oauth/google/callback")
async def google_callback(code: str = "", state: str = "", error: str = "", db: AsyncSession = Depends(get_db)):
    if error or not code or not state:
        return RedirectResponse("/settings/connections?error=google_denied", status_code=302)
    tok = (await db.execute(select(UserLinkToken).where(UserLinkToken.code == state, UserLinkToken.provider == "google"))).scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if not tok or tok.consumed_at or tok.expires_at < now:
        return RedirectResponse("/settings/connections?error=invalid_state", status_code=302)
    org = await db.get(Organization, tok.organization_id)
    if not org:
        return RedirectResponse("/settings/connections?error=org_missing", status_code=302)
    g = _oauth_cfg(org, "google")
    redir = f"{settings.public_base_url.rstrip('/')}/api/v1/oauth/google/callback"
    async with httpx.AsyncClient(timeout=15) as cl:
        tr = await cl.post("https://oauth2.googleapis.com/token", data={
            "code": code, "client_id": g["client_id"], "client_secret": g["client_secret"],
            "redirect_uri": redir, "grant_type": "authorization_code",
        })
        if tr.status_code != 200:
            return RedirectResponse("/settings/connections?error=token_exchange", status_code=302)
        tdata = tr.json()
        ui = await cl.get("https://www.googleapis.com/oauth2/v2/userinfo", headers={"Authorization": f"Bearer {tdata['access_token']}"})
        email_addr = ui.json().get("email", "Google Account") if ui.status_code == 200 else "Google Account"

    acc = (await db.execute(select(UserConnectedAccount).where(
        UserConnectedAccount.organization_id == tok.organization_id,
        UserConnectedAccount.user_id == tok.user_id,
        UserConnectedAccount.provider == "google",
    ))).scalar_one_or_none()
    if not acc:
        acc = UserConnectedAccount(organization_id=tok.organization_id, user_id=tok.user_id, provider="google")
        db.add(acc)
    acc.account_label = email_addr
    acc.external_user_id = email_addr
    acc.access_token_enc = seal(tdata.get("access_token", ""))
    if tdata.get("refresh_token"):
        acc.refresh_token_enc = seal(tdata["refresh_token"])
    acc.scopes_json = (tdata.get("scope") or "").split()
    acc.status = "connected"
    tok.consumed_at = now
    db.add(AuditLog(organization_id=tok.organization_id, actor_user_id=tok.user_id, action="me.account_linked",
                    resource_type="user_account", resource_id="google", metadata_json={"email": email_addr}))
    await db.commit()
    return RedirectResponse("/settings/connections?connected=google", status_code=302)


@router.get("/me/google/emails")
async def get_my_google_emails(q: str = "", limit: int = 10, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    g = _oauth_cfg(sess.org, "google")
    return await google_live.fetch_gmail_messages(db, sess, g, query=q, limit=limit)


@router.get("/me/google/calendar")
async def get_my_google_calendar(days: int = 7, limit: int = 15, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    g = _oauth_cfg(sess.org, "google")
    return await google_live.fetch_google_calendar(db, sess, g, days=days, limit=limit)


@router.post("/me/connections/google/sync")
async def sync_google_data(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    g = _oauth_cfg(sess.org, "google")
    mail_res = await google_live.fetch_gmail_messages(db, sess, g, limit=5)
    if not mail_res.get("connected"):
        raise HTTPException(400, "Bạn chưa liên kết tài khoản Google")
    cal_res = await google_live.fetch_google_calendar(db, sess, g, days=14, limit=5)
    synced_emails, synced_events, synced_listening = 0, 0, 0
    for em in mail_res.get("emails", []):
        body_full = (em.get("body") or em.get("snippet") or "")[:4000]
        existing_msg = (await db.execute(select(InboxMessage).where(
            InboxMessage.organization_id == sess.org.id,
            InboxMessage.source == "mail",
            InboxMessage.sender_name == em["from"][:150],
            InboxMessage.subject == em["subject"][:280],
        ))).scalar_one_or_none()
        if existing_msg:
            if len(body_full) > len(existing_msg.body or ""):
                existing_msg.body = body_full
        else:
            db.add(InboxMessage(
                organization_id=sess.org.id, source="mail",
                sender_name=em["from"][:150], sender_title="Gmail · OAuth",
                subject=em["subject"][:280], body=body_full, is_unread=True,
            ))
            synced_emails += 1
        if not is_promotional_email(em["from"], _extract_email(em["from"]), em["subject"], body_full):
            ing = await ingest_channel_message(
                db, sess,
                channel="gmail",
                external_thread_id=f"gmail:{em.get('thread_id') or em['id']}",
                sender_name=em["from"][:150],
                sender_phone="",
                text=f"[{em['subject']}]\n\n{body_full}"[:2000],
                external_message_id=f"gmail:{em['id']}",
            )
            await analyze_and_build_case(
                db, sess,
                source_channel="gmail",
                external_thread_id=em.get("thread_id") or f"gmail:{em['id']}",
                sender_name=em["from"][:150],
                sender_email=_extract_email(em["from"]),
                subject=em["subject"][:280],
                body=body_full,
            )
            if not ing.get("deduplicated"):
                synced_listening += 1
    for ev in cal_res.get("events", []):
        st = ev.get("start") or ""
        title = (ev.get("summary") or "Sự kiện Google Calendar")[:230]
        edate = st[:10]
        exists = (await db.execute(select(CalendarEvent.id).where(
            CalendarEvent.organization_id == sess.org.id,
            CalendarEvent.title == title,
            CalendarEvent.event_date == edate,
        ))).scalar_one_or_none()
        if exists:
            continue
        db.add(CalendarEvent(
            organization_id=sess.org.id, title=title, event_date=edate,
            time_range=st[11:16] or "Cả ngày",
            location=(ev.get("location") or "Google Calendar")[:150],
            attendees=[sess.user.full_name], note="Đồng bộ từ Google Calendar", created_by_id=sess.user.id,
        ))
        synced_events += 1
    acc, _ = await google_live.get_valid_google_token(db, sess)
    if acc:
        acc.last_sync_at = datetime.now(timezone.utc)
    await db.commit()
    return {"synced_emails": synced_emails, "synced_events": synced_events, "synced_listening": synced_listening}


@router.post("/me/connections/microsoft/start")
async def start_microsoft_link(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = _oauth_cfg(sess.org, "microsoft")
    if not m["client_id"] or not m["client_secret"]:
        raise HTTPException(400, "Quản trị viên chưa cấu hình Microsoft 365 OAuth cho đơn vị này.")
    state = await _issue_token(db, sess, "microsoft", "ms_")
    redir = f"{settings.public_base_url.rstrip('/')}/api/v1/oauth/microsoft/callback"
    qs = urlencode({
        "client_id": m["client_id"], "redirect_uri": redir, "response_type": "code",
        "scope": "openid profile email offline_access Mail.Read Calendars.Read", "state": state,
    })
    return {"auth_url": f"https://login.microsoftonline.com/{m['tenant_id']}/oauth2/v2.0/authorize?{qs}"}


@router.get("/oauth/microsoft/callback")
async def microsoft_callback(code: str = "", state: str = "", error: str = "", db: AsyncSession = Depends(get_db)):
    if error or not code or not state:
        return RedirectResponse("/settings/connections?error=microsoft_denied", status_code=302)
    tok = (await db.execute(select(UserLinkToken).where(UserLinkToken.code == state, UserLinkToken.provider == "microsoft"))).scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if not tok or tok.consumed_at or tok.expires_at < now:
        return RedirectResponse("/settings/connections?error=invalid_state", status_code=302)
    org = await db.get(Organization, tok.organization_id)
    if not org:
        return RedirectResponse("/settings/connections?error=org_missing", status_code=302)
    m = _oauth_cfg(org, "microsoft")
    redir = f"{settings.public_base_url.rstrip('/')}/api/v1/oauth/microsoft/callback"
    async with httpx.AsyncClient(timeout=15) as cl:
        tr = await cl.post(f"https://login.microsoftonline.com/{m['tenant_id']}/oauth2/v2.0/token", data={
            "code": code, "client_id": m["client_id"], "client_secret": m["client_secret"],
            "redirect_uri": redir, "grant_type": "authorization_code",
        })
        if tr.status_code != 200:
            return RedirectResponse("/settings/connections?error=token_exchange", status_code=302)
        tdata = tr.json()
        ui = await cl.get("https://graph.microsoft.com/v1.0/me", headers={"Authorization": f"Bearer {tdata['access_token']}"})
        email_addr = (ui.json().get("mail") or ui.json().get("userPrincipalName") or "Microsoft Account") if ui.status_code == 200 else "Microsoft Account"

    acc = (await db.execute(select(UserConnectedAccount).where(
        UserConnectedAccount.organization_id == tok.organization_id,
        UserConnectedAccount.user_id == tok.user_id,
        UserConnectedAccount.provider == "microsoft",
    ))).scalar_one_or_none()
    if not acc:
        acc = UserConnectedAccount(organization_id=tok.organization_id, user_id=tok.user_id, provider="microsoft")
        db.add(acc)
    acc.account_label = email_addr
    acc.external_user_id = email_addr
    acc.access_token_enc = seal(tdata.get("access_token", ""))
    if tdata.get("refresh_token"):
        acc.refresh_token_enc = seal(tdata["refresh_token"])
    acc.status = "connected"
    tok.consumed_at = now
    await db.commit()
    return RedirectResponse("/settings/connections?connected=microsoft", status_code=302)


@router.post("/me/connections/telegram/start")
async def start_telegram_link(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    t = _oauth_cfg(sess.org, "telegram")
    if not t["bot_token"] or not t["bot_username"]:
        raise HTTPException(400, "Quản trị viên chưa gắn Telegram Bot chung cho đơn vị này.")
    code = await _issue_token(db, sess, "telegram", "tg_")
    deep_link = f"https://t.me/{t['bot_username']}?start={code}"
    return {"deep_link": deep_link, "qr_svg": make_qr_svg(deep_link), "bot_username": t["bot_username"], "code": code, "expires_in_sec": 900}


def _tg_personal_cfg(org: Organization) -> tuple[int, str]:
    tp = _oauth_cfg(org, "telegram_personal")
    if not tp["api_id"] or not tp["api_hash"]:
        raise HTTPException(400, "Quản trị viên chưa cấu hình Telegram API ID & API Hash cho đơn vị này.")
    try:
        return int(tp["api_id"]), tp["api_hash"]
    except ValueError:
        raise HTTPException(400, "Telegram API ID không hợp lệ.")


async def _save_tg_personal_account(db: AsyncSession, sess: Session, res: dict) -> None:
    acc = (await db.execute(select(UserConnectedAccount).where(
        UserConnectedAccount.organization_id == sess.org.id,
        UserConnectedAccount.user_id == sess.user.id,
        UserConnectedAccount.provider == "telegram_personal",
    ))).scalar_one_or_none()
    if not acc:
        acc = UserConnectedAccount(organization_id=sess.org.id, user_id=sess.user.id, provider="telegram_personal")
        db.add(acc)
    acc.account_label = res["account_label"][:200]
    acc.external_user_id = res["external_user_id"][:160]
    acc.access_token_enc = seal(res["session_str"])
    acc.status = "connected"
    _log(db, sess, "me.account_linked", "user_account", "telegram_personal", {"account": res["account_label"]})
    await db.commit()


async def _get_tg_personal_session(db: AsyncSession, sess: Session) -> tuple[int, str, UserConnectedAccount | None, str]:
    tp = _oauth_cfg(sess.org, "telegram_personal")
    acc = (await db.execute(select(UserConnectedAccount).where(
        UserConnectedAccount.organization_id == sess.org.id,
        UserConnectedAccount.user_id == sess.user.id,
        UserConnectedAccount.provider == "telegram_personal",
        UserConnectedAccount.status == "connected",
    ))).scalar_one_or_none()
    if not acc or not acc.access_token_enc or not tp["api_id"] or not tp["api_hash"]:
        return 0, "", None, ""
    return int(tp["api_id"]), tp["api_hash"], acc, unseal(acc.access_token_enc)


@router.post("/me/telegram-personal/qr/start")
async def start_tg_personal_qr(sess: Session = Depends(get_session)):
    api_id, api_hash = _tg_personal_cfg(sess.org)
    try:
        return await telegram_mtproto.start_qr_login(sess.org.id, sess.user.id, api_id, api_hash)
    except Exception as e:
        raise HTTPException(400, f"Không khởi tạo được QR Telegram: {str(e)[:120]}")


@router.get("/me/telegram-personal/qr/poll")
async def poll_tg_personal_qr(login_id: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    try:
        res = await telegram_mtproto.poll_qr_login(login_id, sess.org.id, sess.user.id)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(400, f"Lỗi kiểm tra QR Telegram: {str(e)[:120]}")
    if res.get("status") == "connected":
        await _save_tg_personal_account(db, sess, res)
        return {"status": "connected", "account_label": res["account_label"]}
    return res


class TgPhoneStart(BaseModel):
    phone: str = Field(min_length=6, max_length=32)


@router.post("/me/telegram-personal/phone/start")
async def start_tg_personal_phone(body: TgPhoneStart, sess: Session = Depends(get_session)):
    api_id, api_hash = _tg_personal_cfg(sess.org)
    try:
        return await telegram_mtproto.start_phone_login(sess.org.id, sess.user.id, api_id, api_hash, body.phone)
    except Exception as e:
        raise HTTPException(400, f"Không gửi được mã xác thực Telegram: {str(e)[:140]}")


class TgPhoneVerify(BaseModel):
    login_id: str
    code: str = Field(min_length=3, max_length=16)


@router.post("/me/telegram-personal/phone/verify")
async def verify_tg_personal_phone(body: TgPhoneVerify, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    try:
        res = await telegram_mtproto.verify_phone_code(body.login_id, sess.org.id, sess.user.id, body.code)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(400, f"Mã xác thực không đúng hoặc đã hết hạn: {str(e)[:120]}")
    if res.get("status") == "connected":
        await _save_tg_personal_account(db, sess, res)
        return {"status": "connected", "account_label": res["account_label"]}
    return res


class Tg2FAVerify(BaseModel):
    login_id: str
    password: str = Field(min_length=1, max_length=256)


@router.post("/me/telegram-personal/2fa/verify")
async def verify_tg_personal_2fa(body: Tg2FAVerify, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    try:
        res = await telegram_mtproto.verify_2fa_password(body.login_id, sess.org.id, sess.user.id, body.password)
    except ValueError as e:
        raise HTTPException(400, str(e))
    except Exception as e:
        raise HTTPException(400, f"Mật khẩu 2FA Telegram không đúng: {str(e)[:120]}")
    await _save_tg_personal_account(db, sess, res)
    return {"status": "connected", "account_label": res["account_label"]}


@router.get("/me/telegram-personal/dialogs")
async def list_tg_personal_dialogs(limit: int = 15, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    api_id, api_hash, acc, session_str = await _get_tg_personal_session(db, sess)
    if not acc:
        return {"connected": False, "account": "", "dialogs": [], "hint": "Bạn chưa đăng nhập Telegram cá nhân tại /settings/connections."}
    try:
        dialogs = await telegram_mtproto.list_dialogs(api_id, api_hash, session_str, limit=limit)
        return {"connected": True, "account": acc.account_label, "dialogs": dialogs}
    except Exception as e:
        return {"connected": True, "account": acc.account_label, "dialogs": [], "error": str(e)[:150]}


@router.get("/me/telegram-personal/messages")
async def list_tg_personal_messages(chat_id: str = "", q: str = "", limit: int = 20, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    api_id, api_hash, acc, session_str = await _get_tg_personal_session(db, sess)
    if not acc:
        return {"connected": False, "account": "", "messages": [], "hint": "Bạn chưa đăng nhập Telegram cá nhân tại /settings/connections."}
    try:
        msgs = await telegram_mtproto.fetch_messages(api_id, api_hash, session_str, chat_id=chat_id, query=q, limit=limit)
        return {"connected": True, "account": acc.account_label, "messages": msgs}
    except Exception as e:
        return {"connected": True, "account": acc.account_label, "messages": [], "error": str(e)[:150]}


@router.post("/me/telegram-personal/sync")
async def sync_tg_personal_inbox(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    api_id, api_hash, acc, session_str = await _get_tg_personal_session(db, sess)
    if not acc:
        raise HTTPException(400, "Bạn chưa đăng nhập Telegram cá nhân")
    msgs = await telegram_mtproto.fetch_messages(api_id, api_hash, session_str, limit=12)
    synced = 0
    for m in msgs:
        if m.get("outgoing"):
            continue
        subj = f"[Telegram · {m['chat_title']}] {(m['text'] or '').splitlines()[0][:80]}"[:280]
        sender = (m.get("sender") or m.get("chat_title") or "Telegram")[:150]
        exists = (await db.execute(select(InboxMessage.id).where(
            InboxMessage.organization_id == sess.org.id,
            InboxMessage.source == "telegram",
            InboxMessage.sender_name == sender,
            InboxMessage.subject == subj,
        ))).scalar_one_or_none()
        if exists:
            continue
        db.add(InboxMessage(
            organization_id=sess.org.id, source="telegram",
            sender_name=sender, sender_title=f"Telegram · {m['chat_title']}"[:120],
            subject=subj, body=(m.get("text") or "")[:1500], is_unread=True,
        ))
        await ingest_channel_message(
            db, sess,
            channel="telegram_personal",
            external_thread_id=f"tg:{m['chat_id']}",
            sender_name=sender,
            sender_phone="",
            text=(m.get("text") or subj)[:2000],
            external_message_id=f"tg:{m['chat_id']}:{m['id']}",
        )
        await analyze_and_build_case(
            db, sess,
            source_channel="telegram_personal",
            external_thread_id=f"tg:{m['chat_id']}",
            sender_name=sender,
            subject=subj,
            body=(m.get("text") or subj)[:2000],
        )
        synced += 1
        if synced >= 10:
            break
    acc.last_sync_at = datetime.now(timezone.utc)
    await db.commit()
    return {"synced_messages": synced}


class TgPersonalSend(BaseModel):
    chat_id: str = Field(min_length=1, max_length=64)
    text: str = Field(min_length=1, max_length=3900)
    confirm: bool = False


@router.post("/me/telegram-personal/send")
async def send_tg_personal_message(body: TgPersonalSend, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    if not body.confirm:
        raise HTTPException(400, "Cần xác nhận trước khi gửi tin nhắn Telegram cá nhân.")
    api_id, api_hash, acc, session_str = await _get_tg_personal_session(db, sess)
    if not acc:
        raise HTTPException(400, "Bạn chưa đăng nhập Telegram cá nhân")
    res = await telegram_mtproto.send_message(api_id, api_hash, session_str, body.chat_id, body.text)
    _log(db, sess, "telegram_personal.sent", "user_account", body.chat_id, {"message_id": res["message_id"]})
    await db.commit()
    return {"ok": True, **res}


@router.delete("/me/connections/{provider}")
async def unlink_my_account(provider: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    acc = (await db.execute(select(UserConnectedAccount).where(
        UserConnectedAccount.organization_id == sess.org.id,
        UserConnectedAccount.user_id == sess.user.id,
        UserConnectedAccount.provider == provider,
    ))).scalar_one_or_none()
    if acc:
        if provider == "telegram_personal" and acc.access_token_enc:
            tp = _oauth_cfg(sess.org, "telegram_personal")
            if tp["api_id"] and tp["api_hash"]:
                try:
                    await telegram_mtproto.logout_session(int(tp["api_id"]), tp["api_hash"], unseal(acc.access_token_enc))
                except Exception:
                    pass
        await db.delete(acc)
        _log(db, sess, "me.account_unlinked", "user_account", provider)
        await db.commit()
    return {"ok": True}


# ---------------------------------------------------------------- Shared Telegram Bot Webhook (RBAC-enforced)
async def _tg_send(bot_token: str, chat_id: str, text: str):
    if not bot_token or not chat_id:
        return
    try:
        async with httpx.AsyncClient(timeout=8) as cl:
            await cl.post(f"https://api.telegram.org/bot{bot_token}/sendMessage", json={"chat_id": chat_id, "text": text[:3900]})
    except Exception:
        pass


@router.post("/webhooks/telegram/{org_slug}")
async def telegram_shared_webhook(
    org_slug: str,
    request: Request,
    x_telegram_bot_api_secret_token: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    org = (await db.execute(select(Organization).where(Organization.slug == org_slug))).scalar_one_or_none()
    if not org:
        raise HTTPException(404, "Không tìm thấy tổ chức")
    t = _oauth_cfg(org, "telegram")
    if t.get("webhook_secret") and not hmac.compare_digest(x_telegram_bot_api_secret_token or "", t["webhook_secret"]):
        raise HTTPException(403, "Sai secret token webhook")

    payload = await request.json()
    msg = payload.get("message") or payload.get("edited_message") or {}
    chat_id = str((msg.get("chat") or {}).get("id") or "")
    text = str(msg.get("text") or "").strip()
    username = (msg.get("from") or {}).get("username") or (msg.get("from") or {}).get("first_name") or chat_id
    if not chat_id or not text:
        return {"ok": True}

    if text.startswith("/start "):
        code_arg = text.split(None, 1)[1].strip()
        tok = (await db.execute(select(UserLinkToken).where(
            UserLinkToken.organization_id == org.id, UserLinkToken.provider == "telegram", UserLinkToken.code == code_arg
        ))).scalar_one_or_none()
        now = datetime.now(timezone.utc)
        if not tok or tok.consumed_at or tok.expires_at < now:
            await _tg_send(t["bot_token"], chat_id, "Liên kết đã hết hạn hoặc không hợp lệ. Vui lòng tạo mã mới trong mục Kết nối của tôi trên RunIn.One.")
            return {"ok": True, "linked": False}
        acc = (await db.execute(select(UserConnectedAccount).where(
            UserConnectedAccount.organization_id == org.id, UserConnectedAccount.user_id == tok.user_id, UserConnectedAccount.provider == "telegram"
        ))).scalar_one_or_none()
        if not acc:
            acc = UserConnectedAccount(organization_id=org.id, user_id=tok.user_id, provider="telegram")
            db.add(acc)
        acc.account_label = f"@{username}" if not str(username).startswith("@") else str(username)
        acc.external_user_id = chat_id
        acc.status = "connected"
        tok.consumed_at = now
        u = await db.get(User, tok.user_id)
        db.add(AuditLog(organization_id=org.id, actor_user_id=tok.user_id, action="me.account_linked",
                        resource_type="user_account", resource_id="telegram", metadata_json={"chat_id": chat_id}))
        await db.commit()
        await _tg_send(t["bot_token"], chat_id, f"Đã liên kết thành công tài khoản {u.full_name if u else ''} với {org.name}. Bạn có thể nhắn câu hỏi ngay tại đây.")
        return {"ok": True, "linked": True}

    acc = (await db.execute(select(UserConnectedAccount).where(
        UserConnectedAccount.organization_id == org.id,
        UserConnectedAccount.provider == "telegram",
        UserConnectedAccount.external_user_id == chat_id,
        UserConnectedAccount.status == "connected",
    ))).scalar_one_or_none()
    if not acc:
        await _tg_send(t["bot_token"], chat_id, f"Tài khoản Telegram này chưa liên kết với {org.name}. Vui lòng vào {settings.public_base_url}/settings/connections để bấm Liên kết Telegram.")
        return {"ok": True, "linked": False}

    mem = (await db.execute(select(Membership).where(Membership.organization_id == org.id, Membership.user_id == acc.user_id))).scalar_one_or_none()
    u = await db.get(User, acc.user_id)
    if not u:
        return {"ok": True}
    role = mem.role if mem else "staff"
    rag = await hybrid_search(db, Session(user=u, org=org, role=role), text)
    reply = rag["grounded_answer"]
    if rag.get("citations"):
        c0 = rag["citations"][0]
        reply += f"\n\nNguồn: [{c0['document_title']} · {c0['location_label']}]"
    await _tg_send(t["bot_token"], chat_id, reply)
    return {"ok": True, "answered": True}
