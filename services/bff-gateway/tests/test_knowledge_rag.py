import uuid

import pytest
PW = "RunIn@2026"


def login(c, email):
    c.cookies.clear()
    assert c.post("/api/v1/auth/login", json={"email": email, "password": PW}).status_code == 200


def docs(c):
    return {d["title"]: d for d in c.get("/api/v1/documents").json()["documents"]}


def search(c, q, **kw):
    return c.post("/api/v1/knowledge/search", json={"query": q, **kw}).json()


def test_seeded_policy_is_searchable_with_exact_citation(c):
    login(c, "minh@thh.vn")
    r = search(c, "mức chi khách sạn tối đa")
    assert r["citations"], r
    top = r["citations"][0]
    assert top["document_title"] == "Quy chế công tác phí" and "Điều 5" in top["section_title"] and "800.000" in top["excerpt"]


def test_document_filter_removes_citations(c):
    login(c, "minh@thh.vn")
    d = docs(c)
    policy = d["Quy chế công tác phí"]["id"]
    others = [x["id"] for t, x in d.items() if t != "Quy chế công tác phí"]
    assert search(c, "mức chi khách sạn", document_ids=[policy])["citations"]
    filtered_ids = [x["document_id"] for x in search(c, "mức chi khách sạn", document_ids=others)["citations"]]
    assert policy not in filtered_ids


def test_confidential_hidden_from_staff(c):
    login(c, "lan@thh.vn")
    secret = docs(c)["Bảng khung giá vốn & biên lợi nhuận 2026"]["id"]
    assert c.get(f"/api/v1/documents/{secret}").status_code == 200
    assert search(c, "biên lợi nhuận gộp tối thiểu")["citations"]
    login(c, "minh@thh.vn")
    assert "Bảng khung giá vốn & biên lợi nhuận 2026" not in docs(c)
    assert c.get(f"/api/v1/documents/{secret}").status_code == 403
    assert c.get(f"/api/v1/documents/{secret}/download").status_code == 403
    staff_hit_ids = [x["document_id"] for x in search(c, "biên lợi nhuận gộp tối thiểu")["citations"]]
    assert secret not in staff_hit_ids


def test_upload_store_download_search(c):
    login(c, "lan@thh.vn")
    marker = "zxq" + uuid.uuid4().hex[:6]
    body = f"# Quy trình thử\n\n## Điều 1 · Kiểm tra kho\nMọi lô hàng {marker} phải kiểm đếm trong 24 giờ.\n"
    r = c.post("/api/v1/documents/upload", data={"title": "Quy trình thử " + marker, "scope": "org", "security_level": "internal"},
               files={"file": (f"{marker}.md", body.encode(), "text/markdown")})
    assert r.status_code == 200, r.text
    doc_id = r.json()["document"]["id"]
    dl = c.get(f"/api/v1/documents/{doc_id}/download")
    assert dl.status_code == 200 and marker in dl.text
    hit = search(c, f"{marker} kiểm đếm")["citations"]
    assert hit and "Điều 1" in hit[0]["section_title"]
    assert c.post("/api/v1/documents/upload", data={"title": "x", "scope": "org"}, files={"file": ("a.exe", b"MZ", "application/octet-stream")}).status_code == 400


def test_immediate_revocation(c):
    login(c, "lan@thh.vn")
    marker = "rvk" + uuid.uuid4().hex[:6]
    r = c.post("/api/v1/documents/upload", data={"title": "Thu hồi " + marker, "scope": "org"},
               files={"file": ("t.md", f"## Điều 1 · Nội dung\nThông tin {marker} chỉ dùng thử.".encode(), "text/markdown")})
    doc_id = r.json()["document"]["id"]
    login(c, "minh@thh.vn")
    assert c.get(f"/api/v1/documents/{doc_id}").status_code == 200
    assert search(c, marker)["citations"]
    login(c, "admin@thh.vn")
    assert c.patch(f"/api/v1/documents/{doc_id}/access", json={"allowed_roles": ["lead", "ceo", "admin"]}).status_code == 200
    login(c, "minh@thh.vn")
    assert c.get(f"/api/v1/documents/{doc_id}").status_code == 403
    assert c.get(f"/api/v1/documents/{doc_id}/download").status_code == 403
    assert search(c, marker)["citations"] == []
    login(c, "admin@thh.vn")
    c.patch(f"/api/v1/documents/{doc_id}/access", json={"allowed_roles": ["staff", "lead", "ceo", "admin"]})
    login(c, "minh@thh.vn")
    assert c.get(f"/api/v1/documents/{doc_id}").status_code == 200


def test_cross_tenant_isolation(c):
    login(c, "minh@thh.vn")
    assert "Hướng dẫn rà soát hồ sơ STEM Tam Bình" not in docs(c)
    assert search(c, "điểm trường căn cứ cần kiểm tra văn bản gốc")["citations"] == [] or all(
        x["document_title"] != "Hướng dẫn rà soát hồ sơ STEM Tam Bình" for x in search(c, "điểm trường")["citations"])
    login(c, "dang@thh.vn")
    org = {o["slug"]: o["organization_id"] for o in c.get("/api/v1/auth/me").json()["organizations"]}
    thh_doc = docs(c)["Quy chế công tác phí"]["id"]
    c.post("/api/v1/auth/switch-org", json={"organization_id": org["tambinh"]})
    assert "Hướng dẫn rà soát hồ sơ STEM Tam Bình" in docs(c)
    assert c.get(f"/api/v1/documents/{thh_doc}").status_code == 404


def test_personal_documents_are_private(c):
    login(c, "minh@thh.vn")
    marker = "prv" + uuid.uuid4().hex[:6]
    r = c.post("/api/v1/documents/upload", data={"title": "Ghi chú " + marker, "scope": "personal"},
               files={"file": ("n.md", f"## Mục 1 · Riêng\nGhi chú {marker} của riêng tôi.".encode(), "text/markdown")})
    assert r.status_code == 200
    doc_id = r.json()["document"]["id"]
    assert search(c, marker)["citations"]
    for who in ("lan@thh.vn", "dang@thh.vn", "admin@thh.vn"):
        login(c, who)
        assert c.get(f"/api/v1/documents/{doc_id}").status_code == 403
        assert search(c, marker)["citations"] == []


def test_staff_cannot_publish_shared(c):
    login(c, "minh@thh.vn")
    r = c.post("/api/v1/documents/upload", data={"title": "x", "scope": "org"}, files={"file": ("a.md", b"## Muc 1\nabc", "text/markdown")})
    assert r.status_code == 403
