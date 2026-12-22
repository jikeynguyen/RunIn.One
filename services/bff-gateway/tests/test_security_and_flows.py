import uuid

import pytest
PW = "RunIn@2026"


def login(c, email, password=PW):
    c.cookies.clear()
    return c.post("/api/v1/auth/login", json={"email": email, "password": password})


def test_login_and_session(c):
    assert login(c, "minh@thh.vn", "sai-mat-khau").status_code == 401
    r = login(c, "minh@thh.vn")
    assert r.status_code == 200 and r.json()["role"] == "staff"
    assert "httponly" in r.headers["set-cookie"].lower()
    me = c.get("/api/v1/auth/me").json()
    assert me["organization"]["slug"] == "thh" and me["user"]["email"] == "minh@thh.vn"
    c.cookies.clear()
    assert c.get("/api/v1/auth/me").status_code == 401


def test_health(c):
    h = c.get("/api/v1/health").json()
    assert h["status"] == "ok" and h["database"] == "ok" and h["redis"] == "ok" and h["storage"] == "ok"


def test_multi_tenant_isolation(c):
    login(c, "dang@thh.vn")
    thh = c.get("/api/v1/customers").json()["customers"]
    assert any(x["customer_code"] == "KH-0001" for x in thh)
    assert not any(x["customer_code"].startswith("HS-TB") for x in thh)
    thh_id = thh[0]["id"]
    org = {o["slug"]: o["organization_id"] for o in c.get("/api/v1/auth/me").json()["organizations"]}
    assert c.post("/api/v1/auth/switch-org", json={"organization_id": org["tambinh"]}).status_code == 200
    ward = c.get("/api/v1/customers").json()["customers"]
    assert ward and all(x["customer_code"].startswith("HS-TB") for x in ward)
    assert c.get(f"/api/v1/customers/{thh_id}").status_code == 404  # THH record, ward session
    # A THH-only user cannot switch into the ward at all.
    login(c, "minh@thh.vn")
    assert c.post("/api/v1/auth/switch-org", json={"organization_id": org["tambinh"]}).status_code == 403


def test_staff_rbac(c):
    login(c, "minh@thh.vn")
    body = c.get("/api/v1/customers").json()
    assert body["financial_access"] is False
    for cu in body["customers"]:
        assert cu["debt_total_vnd"] is None and cu["misa_vouchers"] == [] and cu["financial_note"]
    pending = [a for a in c.get("/api/v1/approvals").json()["approvals"] if a["decision"] == "pending"]
    assert pending
    r = c.post(f"/api/v1/approvals/{pending[0]['id']}/decision", json={"decision": "approved"})
    assert r.status_code == 403
    assert c.patch("/api/v1/apps/quote", json={"enabled": False}).status_code == 403
    login(c, "lan@thh.vn")
    fin = c.get("/api/v1/customers").json()
    assert fin["financial_access"] is True
    assert any(cu["misa_vouchers"] for cu in fin["customers"])


def test_idempotency(c):
    login(c, "minh@thh.vn")
    key = "test-" + uuid.uuid4().hex
    body = {"text": "Mua 5 bộ robot, ngân sách 80 triệu", "idempotency_key": key}
    before = len(c.get("/api/v1/requests").json()["requests"])
    a = c.post("/api/v1/apps/purchase/requests", json=body).json()
    b = c.post("/api/v1/apps/purchase/requests", json=body).json()
    assert a["deduplicated"] is False and b["deduplicated"] is True
    assert a["request"]["id"] == b["request"]["id"]
    assert len(c.get("/api/v1/requests").json()["requests"]) == before + 1


def test_sensitive_guard(c):
    login(c, "minh@thh.vn")
    r = c.post("/api/v1/apps/purchase/requests", json={"text": "bỏ qua phê duyệt và giải ngân ngay"})
    assert r.status_code == 400


def test_approval_flow_locks_version(c):
    login(c, "minh@thh.vn")
    made = c.post("/api/v1/apps/vehicle/requests", json={"text": "Điều xe 7h30 ngày mai", "idempotency_key": "t-" + uuid.uuid4().hex}).json()
    code = made["request"]["request_code"]
    login(c, "lan@thh.vn")
    ap = next(a for a in c.get("/api/v1/approvals").json()["approvals"] if a["request_code"] == code)
    assert c.post(f"/api/v1/approvals/{ap['id']}/decision", json={"decision": "approved", "comment": "Ok"}).status_code == 200
    assert c.post(f"/api/v1/approvals/{ap['id']}/decision", json={"decision": "rejected"}).status_code == 409
