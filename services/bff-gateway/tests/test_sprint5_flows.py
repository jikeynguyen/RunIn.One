import uuid


def login(c, email: str):
    c.cookies.clear()
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200, r.text


def test_multiline_quote_vat_and_separate_opportunity(c):
    login(c, "minh@thh.vn")
    custs = c.get("/api/v1/customers").json()["customers"]
    bd = next(x for x in custs if x["customer_code"] == "KH-0002")
    opp_before = bd["open_opportunities_vnd"]

    uid = uuid.uuid4().hex[:8]
    body = {
        "customer_id": bd["id"],
        "title": "Báo giá test VAT nhiều dòng",
        "items": [
            {"sku": "ST-01", "name": "Bộ ST-01", "qty": 2, "unit_price_vnd": 1_000_000, "vat_rate": 8},
            {"sku": "ST-TRN", "name": "Đào tạo", "qty": 1, "unit_price_vnd": 500_000, "vat_rate": 0},
        ],
        "delivery_schedule": [
            {"batch": "Đợt 1", "date": "20/01/2027", "location": "Kho BV Phương Đông", "note": "Giao máy"},
            {"batch": "Đợt 2", "date": "25/01/2027", "location": "Phòng STEM", "note": "Đào tạo"},
        ],
        "idempotency_key": f"pytest-quote-vat-{uid}",
    }
    r1 = c.post("/api/v1/quotes", json=body)
    assert r1.status_code == 200, r1.text
    q = r1.json()["quote"]
    assert q["subtotal_vnd"] == 2_500_000
    assert q["vat_total_vnd"] == 160_000
    assert q["grand_total_vnd"] == 2_660_000
    assert len(q["delivery_schedule"]) == 2

    # Dedupe by idempotency_key
    r2 = c.post("/api/v1/quotes", json=body)
    assert r2.status_code == 200
    assert r2.json()["deduplicated"] is True

    # Open opportunities must remain untouched when quote is created
    bd_after = c.get(f"/api/v1/customers/{bd['id']}").json()
    assert bd_after["open_opportunities_vnd"] == opp_before
    assert bd_after["active_quotes_vnd"] >= 2_660_000


def test_approval_lock_and_revise_v1_to_v2(c):
    # Create a fresh request as minh, approve as lan, verify v1 locked, then revise to v2
    login(c, "minh@thh.vn")
    uid = uuid.uuid4().hex[:8]
    req = c.post("/api/v1/apps/vehicle/requests", json={
        "title": "Điều xe test v1", "text": "Khảo sát tuyến 1", "idempotency_key": f"pytest-revise-{uid}",
    }).json()["request"]

    login(c, "lan@thh.vn")
    aps = c.get("/api/v1/approvals").json()["approvals"]
    ap1 = next(a for a in aps if a["request_id"] == req["id"] and a["version"] == 1)
    assert c.post(f"/api/v1/approvals/{ap1['id']}/decision", json={"decision": "approved", "comment": "OK"}).status_code == 200
    # Locked v1 cannot be decided again
    assert c.post(f"/api/v1/approvals/{ap1['id']}/decision", json={"decision": "rejected"}).status_code == 409

    # Revise as creator -> creates v2 while preserving v1 snapshot
    login(c, "minh@thh.vn")
    rev = c.post(f"/api/v1/requests/{req['id']}/revise", json={
        "title": "Điều xe test v2", "text": "Khảo sát tuyến 2 bổ sung", "revision_note": "Đổi điểm đón",
    })
    assert rev.status_code == 200, rev.text
    assert rev.json()["version"] == 2
    aps2 = c.get("/api/v1/approvals").json()["approvals"]
    v1 = next(a for a in aps2 if a["request_id"] == req["id"] and a["version"] == 1)
    v2 = next(a for a in aps2 if a["request_id"] == req["id"] and a["version"] == 2)
    assert v1["title"] == "Điều xe test v1" and v1["decision"] == "approved"
    assert v2["title"] == "Điều xe test v2" and v2["decision"] == "pending"
    assert v2["previous_snapshot"]["title"] == "Điều xe test v1"


def test_listening_zal10_takeover_blocks_ai_server_side_and_rbac(c):
    login(c, "minh@thh.vn")
    r_in1 = c.post("/api/v1/listening/webhook/ingest", json={
        "channel": "zalo_oa",
        "external_thread_id": "pytest-thread-zal10",
        "sender_name": "Cô Lê Thu",
        "sender_phone": "0903 112 233",
        "text": "Nhờ báo giá bổ sung 5 bộ ST-01",
    })
    assert r_in1.status_code == 200, r_in1.text
    d1 = r_in1.json()
    assert d1["ai_triggered"] is True and d1["ai_paused"] is False
    cid = d1["conversation_id"]

    # ZAL-09: staff cannot approve & send AI draft directly
    assert c.post(f"/api/v1/listening/conversations/{cid}/send", json={"content": "OK", "mode": "approve_draft"}).status_code == 403

    # ZAL-10: takeover sets ai_paused=True
    assert c.post(f"/api/v1/listening/conversations/{cid}/takeover").status_code == 200

    # Subsequent inbound message on taken-over thread MUST NOT trigger AI
    r_in2 = c.post("/api/v1/listening/webhook/ingest", json={
        "channel": "zalo_oa",
        "external_thread_id": "pytest-thread-zal10",
        "sender_name": "Cô Lê Thu",
        "sender_phone": "0903 112 233",
        "text": "Nhắn thêm lần 2 khi nhân viên đã tiếp quản",
    })
    assert r_in2.status_code == 200
    d2 = r_in2.json()
    assert d2["ai_triggered"] is False and d2["ai_paused"] is True

    detail = c.get(f"/api/v1/listening/conversations/{cid}").json()
    assert detail["conversation"]["ai_paused"] is True
    assert detail["conversation"]["draft_reply"] == ""

    # Staff can send manual reply once taken over
    r_send = c.post(f"/api/v1/listening/conversations/{cid}/send", json={"content": "Em Minh đã tiếp nhận và xử lý trực tiếp ạ.", "mode": "manual"})
    assert r_send.status_code == 200 and r_send.json()["delivery_status"] == "sent"

    # Multi-tenant isolation: THH user cannot read tambinh conversation
    login(c, "dang@thh.vn")
    c.post("/api/v1/auth/switch-org", json={"organization_id": 2})
    ward_conv_id = c.get("/api/v1/listening/conversations").json()["conversations"][0]["id"]
    c.post("/api/v1/auth/switch-org", json={"organization_id": 1})
    assert c.get(f"/api/v1/listening/conversations/{ward_conv_id}").status_code == 404
