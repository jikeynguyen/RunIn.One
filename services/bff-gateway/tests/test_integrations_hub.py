def _login(c, email="admin@thh.vn"):
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200


def test_integrations_overview_rbac_and_catalog(c):
    _login(c, "minh@thh.vn")
    assert c.get("/api/v1/integrations/overview").status_code == 403
    assert c.post("/api/v1/integrations/mcp", json={"name": "test", "url": "https://example.com"}).status_code == 403

    _login(c, "admin@thh.vn")
    r = c.get("/api/v1/integrations/overview")
    assert r.status_code == 200
    body = r.json()
    keys = {x["key"] for x in body["catalog"]}
    assert {"imap", "telegram", "slack", "odoo", "github"}.issubset(keys)
    assert isinstance(body["mcp_connections"], list)
    assert isinstance(body["connected_accounts"], list)
    assert isinstance(body["channel_bots"], list)


def test_integrations_mcp_validation(c):
    _login(c, "admin@thh.vn")
    bad = c.post("/api/v1/integrations/mcp", json={"name": "Invalid Slug!", "url": "https://mcp.example.com"})
    assert bad.status_code == 400
