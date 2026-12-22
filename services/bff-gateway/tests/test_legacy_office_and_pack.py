from pathlib import Path


def _login(c, email="admin@thh.vn"):
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200


def test_legacy_doc_xls_rtf_upload_and_rag_search(c):
    _login(c, "admin@thh.vn")
    docs_dir = Path(__file__).resolve().parent.parent / "enterprise_docs"

    # 1. Real binary OLE2 .doc upload
    doc_bytes = (docs_dir / "hc13_quy_dinh_su_dung_xe.doc").read_bytes()
    r1 = c.post(
        "/api/v1/documents/upload",
        data={"title": "Test Upload Quy dinh xe DOC cu", "scope": "org", "security_level": "internal"},
        files={"file": ("quy_dinh_xe_test.doc", doc_bytes, "application/msword")},
    )
    assert r1.status_code == 200, r1.text
    assert r1.json()["chunk_count"] > 0

    # 2. Real legacy .xls upload
    xls_bytes = (docs_dir / "hc19_ma_thiet_bi.xls").read_bytes()
    r2 = c.post(
        "/api/v1/documents/upload",
        data={"title": "Test Upload Ma thiet bi XLS cu", "scope": "org", "security_level": "internal"},
        files={"file": ("ma_thiet_bi_test.xls", xls_bytes, "application/vnd.ms-excel")},
    )
    assert r2.status_code == 200, r2.text
    assert r2.json()["chunk_count"] > 0

    # 3. RTF upload
    rtf_bytes = br"{\rtf1\ansi {\b Quy trinh ban giao} \par Ban giao thiet bi CNTT va nghiem thu.}"
    r3 = c.post(
        "/api/v1/documents/upload",
        data={"title": "Test Upload RTF", "scope": "org", "security_level": "internal"},
        files={"file": ("ban_giao.rtf", rtf_bytes, "application/rtf")},
    )
    assert r3.status_code == 200, r3.text
    assert r3.json()["chunk_count"] > 0

    # 4. RAG search finds content inside uploaded .doc
    sr = c.post("/api/v1/knowledge/search", json={"query": "sử dụng xe ô tô điều động"})
    assert sr.status_code == 200
    assert len(sr.json()["citations"]) > 0


def test_enterprise_pack_seeded_with_rbac_and_specialist_agents(c):
    # Admin sees all 24+ enterprise docs including sensitive payroll/finance SOPs
    _login(c, "admin@thh.vn")
    admin_docs = c.get("/api/v1/documents").json()["documents"]
    titles = {d["title"] for d in admin_docs}
    assert len(admin_docs) >= 24
    assert "Quy định tính và trả lương (Nhân sự)" in titles
    assert "Quy chế chi tiêu nội bộ (TC-15)" in titles
    assert "Quy trình mua hàng, nhập kho và thanh toán người bán (TC-02)" in titles

    # Staff (minh@thh.vn) sees internal SOPs but sensitive finance/payroll docs are hidden by RBAC
    _login(c, "minh@thh.vn")
    staff_docs = c.get("/api/v1/documents").json()["documents"]
    staff_titles = {d["title"] for d in staff_docs}
    assert "Quy trình mua hàng, nhập kho và thanh toán người bán (TC-02)" in staff_titles
    assert "Quy định tính và trả lương (Nhân sự)" not in staff_titles
    assert "Quy chế chi tiêu nội bộ (TC-15)" not in staff_titles

    # New specialist agents and SOP workflows exist
    agents = c.get("/api/v1/agents").json()["agents"]
    akeys = {a["agent_key"] for a in agents}
    assert {"sales_zalo", "finance_misa", "tender_docs", "exec_brief", "hr_admin", "it_security"} <= akeys

    wfs = c.get("/api/v1/workflows").json()["workflows"]
    w_names = {w["name"] for w in wfs}
    assert "Quy trình Mua hàng → Nhập kho → Thanh toán NCC (TC-02)" in w_names
    assert "Quy trình Điều động & Xác nhận xe ô tô (HC-13)" in w_names
