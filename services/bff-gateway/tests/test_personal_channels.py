import asyncio
from unittest.mock import AsyncMock, patch

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from app.clients import telegram_mtproto
from app.config import settings
from app.crypto import seal, unseal
from app.models import AuditLog, InboxMessage, Organization, User, UserConnectedAccount


def _login(c, email="admin@thh.vn"):
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200


def _seed_google_account(email: str, access_tok: str, refresh_tok: str):
    async def _run():
        eng = create_async_engine(settings.database_url)
        sm = async_sessionmaker(eng, expire_on_commit=False)
        async with sm() as db:
            org = (await db.execute(select(Organization).where(Organization.slug == "thh"))).scalar_one()
            u = (await db.execute(select(User).where(User.email == email))).scalar_one()
            acc = (
                await db.execute(
                    select(UserConnectedAccount).where(
                        UserConnectedAccount.organization_id == org.id,
                        UserConnectedAccount.user_id == u.id,
                        UserConnectedAccount.provider == "google",
                    )
                )
            ).scalar_one_or_none()
            if not acc:
                acc = UserConnectedAccount(organization_id=org.id, user_id=u.id, provider="google")
                db.add(acc)
            acc.account_label = "minh.demo@gmail.com"
            acc.external_user_id = "minh.demo@gmail.com"
            acc.access_token_enc = seal(access_tok)
            acc.refresh_token_enc = seal(refresh_tok)
            acc.status = "connected"
            await db.commit()
        await eng.dispose()

    asyncio.run(_run())


def test_telegram_personal_admin_rbac_and_secrets_masked(c):
    _login(c, "minh@thh.vn")
    assert c.put("/api/v1/admin/oauth-apps/telegram-personal", json={"api_id": 123456, "api_hash": "0123456789abcdef0123"}).status_code == 403

    _login(c, "admin@thh.vn")
    res = c.put("/api/v1/admin/oauth-apps/telegram-personal", json={"api_id": 246810, "api_hash": "secret_hash_abcdef123456"})
    assert res.status_code == 200
    apps = c.get("/api/v1/admin/oauth-apps").json()
    assert apps["telegram_personal"]["configured"] is True
    assert apps["telegram_personal"]["api_id_hint"] == "246810"
    assert "secret_hash_abcdef123456" not in str(apps)


def test_google_live_emails_calendar_and_refresh(c):
    _login(c, "admin@thh.vn")
    assert c.put("/api/v1/admin/oauth-apps/google", json={"client_id": "1234567890-gg", "client_secret": "gg-secret-xyz"}).status_code == 200

    _login(c, "lan@thh.vn")
    unlinked = c.get("/api/v1/me/google/emails")
    assert unlinked.status_code == 200
    assert unlinked.json()["connected"] is False

    _login(c, "minh@thh.vn")
    _seed_google_account("minh@thh.vn", "expired-tok", "refresh-tok-1")

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        auth = request.headers.get("authorization", "")
        if "oauth2.googleapis.com/token" in url:
            return httpx.Response(200, json={"access_token": "fresh-tok-2"})
        if "gmail.googleapis.com/gmail/v1/users/me/messages/msg-1" in url:
            assert auth == "Bearer fresh-tok-2"
            return httpx.Response(200, json={
                "snippet": "Gui anh bao gia hop dong THH thang 12",
                "payload": {"headers": [
                    {"name": "From", "value": "khach@abc.vn"},
                    {"name": "Subject", "value": "Bao gia THH"},
                    {"name": "Date", "value": "Tue, 22 Dec 2026 10:00:00 +0700"},
                ]},
            })
        if "gmail.googleapis.com/gmail/v1/users/me/messages" in url:
            if auth == "Bearer expired-tok":
                return httpx.Response(401, json={"error": "expired"})
            return httpx.Response(200, json={"messages": [{"id": "msg-1"}]})
        if "calendar/v3/calendars/primary/events" in url:
            return httpx.Response(200, json={"items": [{
                "id": "ev-1",
                "summary": "Hop giao ban Tuan 52",
                "start": {"dateTime": "2026-12-23T09:00:00+07:00"},
                "end": {"dateTime": "2026-12-23T10:00:00+07:00"},
                "location": "Phong hop A",
                "attendees": [{"email": "minh@thh.vn"}],
            }]})
        return httpx.Response(404)

    transport = httpx.MockTransport(handler)
    orig_client = httpx.AsyncClient

    def mock_client(*args, **kwargs):
        kwargs["transport"] = transport
        return orig_client(*args, **kwargs)

    with patch("app.clients.google_live.httpx.AsyncClient", side_effect=mock_client):
        em = c.get("/api/v1/me/google/emails?q=Bao+gia&limit=5")
        assert em.status_code == 200
        ej = em.json()
        assert ej["connected"] is True
        assert len(ej["emails"]) == 1
        assert ej["emails"][0]["subject"] == "Bao gia THH"

        cal = c.get("/api/v1/me/google/calendar?days=7")
        assert cal.status_code == 200
        cj = cal.json()
        assert cj["connected"] is True
        assert cj["events"][0]["summary"] == "Hop giao ban Tuan 52"


def test_telegram_personal_qr_phone_sync_send_and_logout(c):
    _login(c, "admin@thh.vn")
    assert c.put("/api/v1/admin/oauth-apps/telegram-personal", json={"api_id": 246810, "api_hash": "secret_hash_abcdef123456"}).status_code == 200

    _login(c, "minh@thh.vn")
    with patch.object(telegram_mtproto, "start_qr_login", new=AsyncMock(return_value={
        "login_id": "tgqr_test_1", "qr_url": "tg://login?token=abc", "qr_svg": "<svg><path/></svg>", "expires_in_sec": 30
    })):
        r = c.post("/api/v1/me/telegram-personal/qr/start")
        assert r.status_code == 200
        assert r.json()["login_id"] == "tgqr_test_1"

    with patch.object(telegram_mtproto, "poll_qr_login", new=AsyncMock(return_value={"status": "password_required"})):
        r = c.get("/api/v1/me/telegram-personal/qr/poll?login_id=tgqr_test_1")
        assert r.status_code == 200
        assert r.json()["status"] == "password_required"

    with patch.object(telegram_mtproto, "verify_2fa_password", new=AsyncMock(return_value={
        "status": "connected", "session_str": "1BJWap1s_fake_session", "account_label": "@minh_thh", "external_user_id": "998877"
    })):
        r = c.post("/api/v1/me/telegram-personal/2fa/verify", json={"login_id": "tgqr_test_1", "password": "cloud-pw"})
        assert r.status_code == 200
        assert r.json()["account_label"] == "@minh_thh"

    conns = c.get("/api/v1/me/connections").json()["connections"]
    tp_conn = next(x for x in conns if x["provider"] == "telegram_personal")
    assert tp_conn["connected"] is True
    assert tp_conn["account_label"] == "@minh_thh"

    # Phone flow also works
    with patch.object(telegram_mtproto, "start_phone_login", new=AsyncMock(return_value={"login_id": "tgph_1", "status": "code_sent"})):
        assert c.post("/api/v1/me/telegram-personal/phone/start", json={"phone": "+84901234567"}).status_code == 200

    with patch.object(telegram_mtproto, "verify_phone_code", new=AsyncMock(return_value={
        "status": "connected", "session_str": "1BJWap1s_fake_session_2", "account_label": "@minh_thh", "external_user_id": "998877"
    })):
        assert c.post("/api/v1/me/telegram-personal/phone/verify", json={"login_id": "tgph_1", "code": "12345"}).status_code == 200

    # Dialogs, messages, sync (deduped), send (requires confirm=True)
    with patch.object(telegram_mtproto, "list_dialogs", new=AsyncMock(return_value=[
        {"chat_id": "555", "title": "Anh Dang", "kind": "user", "unread_count": 1, "last_message": "Chot bao gia", "last_date": "2026-12-22T12:00:00Z"}
    ])):
        dl = c.get("/api/v1/me/telegram-personal/dialogs")
        assert dl.status_code == 200 and dl.json()["dialogs"][0]["title"] == "Anh Dang"

    import time
    uniq = str(int(time.time() * 1000))
    sample_msgs = [
        {"id": 10, "chat_id": "555", "chat_title": "Anh Dang", "sender": "Anh Dang", "text": f"Chot bao gia {uniq}", "date": "2026-12-22T12:00:00Z", "outgoing": False}
    ]
    with patch.object(telegram_mtproto, "fetch_messages", new=AsyncMock(return_value=sample_msgs)):
        assert c.get("/api/v1/me/telegram-personal/messages?chat_id=555").json()["messages"][0]["id"] == 10
        s1 = c.post("/api/v1/me/telegram-personal/sync").json()
        assert s1["synced_messages"] == 1
        s2 = c.post("/api/v1/me/telegram-personal/sync").json()
        assert s2["synced_messages"] == 0

    # Send rejects without explicit confirmation
    assert c.post("/api/v1/me/telegram-personal/send", json={"chat_id": "555", "text": "Ok anh", "confirm": False}).status_code == 400
    with patch.object(telegram_mtproto, "send_message", new=AsyncMock(return_value={"message_id": 99, "chat_id": "555", "date": "2026-12-22T12:05:00Z"})):
        sr = c.post("/api/v1/me/telegram-personal/send", json={"chat_id": "555", "text": "Ok anh", "confirm": True})
        assert sr.status_code == 200 and sr.json()["ok"] is True

    # Logout calls logout_session & deletes DB row
    with patch.object(telegram_mtproto, "logout_session", new=AsyncMock(return_value=None)) as mock_lo:
        assert c.delete("/api/v1/me/connections/telegram_personal").status_code == 200
        mock_lo.assert_awaited_once()
