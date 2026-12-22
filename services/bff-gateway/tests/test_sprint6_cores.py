import uuid
import httpx

from app.config import settings


def login(c, email: str):
    c.cookies.clear()
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200, r.text


def test_health_all_three_cores_online(c):
    r = c.get("/api/v1/health")
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "ok", d
    for k in ("database", "redis", "storage", "mcp", "litellm", "nocobase", "agenticos"):
        assert d[k] == "ok", f"{k} not ok: {d}"


def test_nocobase_core_live_sync_and_readback(c):
    login(c, "minh@thh.vn")
    cust = next(x for x in c.get("/api/v1/customers").json()["customers"] if x["customer_code"] == "KH-0002")
    uid = uuid.uuid4().hex[:8]
    r = c.post("/api/v1/quotes", json={
        "customer_id": cust["id"],
        "title": f"Báo giá đồng bộ NocoBase {uid}",
        "items": [{"sku": "ST-01", "name": "Robot ST-01", "qty": 3, "unit_price_vnd": 2_000_000, "vat_rate": 8}],
        "delivery_schedule": [{"batch": "Đợt 1", "date": "29/12/2026", "location": "Kho test", "note": "Sync"}],
        "idempotency_key": f"pytest-nb-quote-{uid}",
    })
    assert r.status_code == 200, r.text
    q = r.json()["quote"]
    assert q["grand_total_vnd"] == 6_480_000

    # Verify directly against self-hosted NocoBase v3 API
    nb = httpx.get(
        f"{settings.nocobase_url.rstrip('/')}/api/runinCore/quotes",
        params={"organizationId": 1},
        headers={"x-runin-service-key": settings.runin_nocobase_key},
        timeout=5,
    )
    assert nb.status_code == 200, nb.text
    rows = nb.json().get("data", [])
    matched = [row for row in rows if row.get("quoteCode") == q["quote_code"] and int(row.get("externalId", 0)) == q["id"]]
    assert matched, f"Quote {q['quote_code']} not found in NocoBase DB"
    assert int(matched[0]["grandTotalVnd"]) == 6_480_000

    # Cleanup synthetic quote + request + approval from NocoBase
    httpx.delete(
        f"{settings.nocobase_url.rstrip('/')}/api/runinCore/quotes/{q['id']}",
        params={"organizationId": 1},
        headers={"x-runin-service-key": settings.runin_nocobase_key},
        timeout=5,
    )
    if q.get("request_id"):
        httpx.delete(
            f"{settings.nocobase_url.rstrip('/')}/api/runinCore/requests/{q['request_id']}",
            params={"organizationId": 1},
            headers={"x-runin-service-key": settings.runin_nocobase_key},
            timeout=5,
        )


def test_agenticos_runtime_live_agent_sync(c):
    login(c, "lan@thh.vn")
    agents = c.get("/api/v1/agents").json()["agents"]
    defaults = [a for a in agents if a["scope"] == "default"]
    assert len(defaults) == 4
    assert all(a.get("agenticos_agent_id") for a in defaults)

    # Verify directly against AgenticOS API
    ag = httpx.get(
        f"{settings.agenticos_url.rstrip('/')}/api/v1/agents",
        headers={"Authorization": f"Bearer {settings.agenticos_api_key}"},
        timeout=5,
    )
    assert ag.status_code == 200, ag.text
    ag_ids = {item["id"] for item in ag.json().get("items", [])}
    for a in defaults:
        assert a["agenticos_agent_id"] in ag_ids


def test_monitoring_reports_three_cores(c):
    login(c, "lan@thh.vn")
    r = c.get("/api/v1/monitoring/summary")
    assert r.status_code == 200, r.text
    cores = r.json()["cores"]
    assert cores["nocobase"]["online"] is True
    assert cores["nocobase"]["counts"].get("customers", 0) >= 6
    assert cores["agenticos"]["online"] is True
    assert cores["agenticos"]["synced_agents"] >= 4
    assert cores["litellm"]["online"] is True
