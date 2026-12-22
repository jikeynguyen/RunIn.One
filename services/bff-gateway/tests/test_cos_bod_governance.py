def _login(c, email="admin@thh.vn"):
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200


def test_cos_bod_docs_ingested_and_searchable(c):
    _login(c, "dang@thh.vn")
    docs = c.get("/api/v1/documents").json()["documents"]
    titles = {d["title"] for d in docs}
    for prefix in ("COS-BOD-01", "COS-BOD-02", "COS-BOD-03", "COS-BOD-04", "COS-BOD-05", "COS-BOD-06"):
        assert any(t.startswith(prefix) for t in titles), f"Missing {prefix}"

    for q in [
        "ngưỡng chiết khấu ngoại lệ Ban Giám đốc",
        "Go-live 14 ngày Land Stabilize Expand",
        "BOD-KPI-05 DSO 45 ngày",
    ]:
        sr = c.post("/api/v1/knowledge/search", json={"query": q})
        assert sr.status_code == 200
        assert len(sr.json()["citations"]) > 0, f"No citations for {q}"


def test_authority_matrix_exception_and_decision_log_flow(c):
    # Staff cannot access board-pack
    _login(c, "minh@thh.vn")
    assert c.get("/api/v1/governance/board-pack").status_code == 403

    # Staff creates a purchase request >= 50M VND -> auto-escalates as EXC-... to ceo
    req = c.post(
        "/api/v1/apps/purchase/requests",
        json={
            "title": "Mua server AI nội bộ 80 triệu",
            "text": "Đề nghị mua máy chủ 80 triệu phục vụ triển khai dự án",
            "fields": {"total_vnd": 80_000_000},
        },
    )
    assert req.status_code == 200, req.text
    rj = req.json()["request"]
    assert rj["assigned_role"] == "ceo"
    assert rj["payload"]["exception"]["code"].startswith("EXC-")

    # CEO sees the exception on /approvals and approves it -> auto-creates BOD-DEC-...
    _login(c, "dang@thh.vn")
    bp = c.get("/api/v1/governance/board-pack")
    assert bp.status_code == 200
    bpj = bp.json()
    assert len(bpj["kpis"]) == 4

    approvals = c.get("/api/v1/approvals").json()["approvals"]
    target = next(a for a in approvals if a["request_code"] == rj["request_code"])
    assert target["exception"]["code"].startswith("EXC-")

    dec = c.post(f"/api/v1/approvals/{target['id']}/decision", json={"decision": "approved", "comment": "Đồng ý ngoại lệ"})
    assert dec.status_code == 200

    decs = c.get("/api/v1/governance/decisions").json()["decisions"]
    assert any(d["exception_code"] == target["exception"]["code"] and d["decision_code"].startswith("BOD-DEC-") for d in decs)

    # Admin can update authority_matrix via /security/policy
    _login(c, "admin@thh.vn")
    pol = c.get("/api/v1/security/policy").json()["policy"]
    pol["authority_matrix"]["max_discount_pct"] = 4
    upd = c.patch("/api/v1/security/policy", json=pol)
    assert upd.status_code == 200
    assert upd.json()["policy"]["authority_matrix"]["max_discount_pct"] == 4
    # Restore default 3%
    pol["authority_matrix"]["max_discount_pct"] = 3
    assert c.patch("/api/v1/security/policy", json=pol).status_code == 200
