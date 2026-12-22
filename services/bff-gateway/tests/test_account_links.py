from app.crypto import make_qr_svg, seal, unseal
from app.db import SessionLocal
from app.models import Organization
from sqlalchemy import select


def _login(c, email="admin@thh.vn"):
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200


def test_crypto_seal_unseal_and_qr():
    secret = "my-oauth-secret-123"
    ct = seal(secret)
    assert ct != secret
    assert unseal(ct) == secret
    svg = make_qr_svg("https://t.me/RunInTestBot?start=tg_abc")
    assert "<svg" in svg and "<path" in svg


def test_account_linking_rbac_google_and_telegram_webhook(c):
    # Staff can read /me/connections, cannot touch /admin/oauth-apps
    _login(c, "minh@thh.vn")
    assert c.get("/api/v1/me/connections").status_code == 200
    assert c.get("/api/v1/admin/oauth-apps").status_code == 403
    assert c.put("/api/v1/admin/oauth-apps/google", json={"client_id": "12345678", "client_secret": "abcdef"}).status_code == 403

    # Admin configures Google OAuth -> secret never leaked
    _login(c, "admin@thh.vn")
    assert c.put("/api/v1/admin/oauth-apps/google", json={"client_id": "1234567890-test", "client_secret": "super-secret-xyz"}).status_code == 200
    apps = c.get("/api/v1/admin/oauth-apps").json()
    assert apps["google"]["configured"] is True
    assert "super-secret-xyz" not in str(apps)

    # Staff clicks "Liên kết với Google" -> gets real OAuth URL with state
    _login(c, "minh@thh.vn")
    st = c.post("/api/v1/me/connections/google/start")
    assert st.status_code == 200
    assert st.json()["auth_url"].startswith("https://accounts.google.com/o/oauth2/v2/auth?")

    # Seed shared Telegram bot config directly on org (no external Telegram API call in test)
    import asyncio
    from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
    from app.config import settings
    async def _seed_tg():
        eng = create_async_engine(settings.database_url)
        sm = async_sessionmaker(eng, expire_on_commit=False)
        async with sm() as db:
            org = (await db.execute(select(Organization).where(Organization.slug == "thh"))).scalar_one()
            cfg = dict(org.settings_json or {})
            oapps = dict(cfg.get("oauth_apps") or {})
            oapps["telegram"] = {"bot_token_enc": seal("123456:fake"), "bot_username": "RunInTestBot", "webhook_secret_enc": seal("whsec123")}
            cfg["oauth_apps"] = oapps
            org.settings_json = cfg
            await db.commit()
        await eng.dispose()
    asyncio.run(_seed_tg())

    tg = c.post("/api/v1/me/connections/telegram/start")
    assert tg.status_code == 200
    code = tg.json()["code"]
    assert "<svg" in tg.json()["qr_svg"]

    # Simulate Telegram /start <code> webhook delivery
    wh = c.post(
        "/api/v1/webhooks/telegram/thh",
        headers={"X-Telegram-Bot-Api-Secret-Token": "whsec123"},
        json={"message": {"chat": {"id": 998877}, "from": {"username": "minh_kd"}, "text": f"/start {code}"}},
    )
    assert wh.status_code == 200 and wh.json()["linked"] is True

    # Verify /me/connections now shows Telegram connected for minh@thh.vn
    me_conns = {x["provider"]: x for x in c.get("/api/v1/me/connections").json()["connections"]}
    assert me_conns["telegram"]["connected"] is True
    assert me_conns["telegram"]["account_label"] == "@minh_kd"

    # Cleanup test org oauth apps
    _login(c, "admin@thh.vn")
    c.delete("/api/v1/admin/oauth-apps/google")
    c.delete("/api/v1/admin/oauth-apps/telegram")
