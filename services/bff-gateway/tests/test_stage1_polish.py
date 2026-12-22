import io
import uuid
import fitz
import httpx
from PIL import Image, ImageDraw
from sqlalchemy import text

from app.config import settings
from app.db import SessionLocal


def login(c, email: str, password: str = "RunIn@2026"):
    c.cookies.clear()
    r = c.post("/api/v1/auth/login", json={"email": email, "password": password})
    return r


def _make_scan_pdf_bytes(lines: list[str]) -> bytes:
    img = Image.new("RGB", (1100, 420), "white")
    draw = ImageDraw.Draw(img)
    y = 40
    for ln in lines:
        draw.text((40, y), ln, fill=(10, 10, 10))
        y += 50
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    doc = fitz.open()
    page = doc.new_page(width=842, height=360)
    page.insert_image(page.rect, stream=buf.getvalue())
    return doc.tobytes()


def test_local_ocr_pdf_and_semantic_e5_search(c):
    assert login(c, "lan@thh.vn").status_code == 200
    pdf_bytes = _make_scan_pdf_bytes([
        "BIEN BAN KHAO SAT PHONG THUC HANH",
        "Trang bi bo kit Robot STEM ST-01 va tu sac tap trung 20 cong.",
        "Thoi han ban giao du kien ngay 20/01/2027.",
    ])
    uid = uuid.uuid4().hex[:6]
    up = c.post(
        "/api/v1/documents/upload",
        data={"title": f"Ghi chú OCR Scan {uid}", "scope": "org", "security_level": "internal", "issuer": "Test"},
        files={"file": ("scan_ocr_test.pdf", pdf_bytes, "application/pdf")},
    )
    assert up.status_code == 200, up.text
    doc_id = up.json()["document"]["id"]

    # Search for OCR-extracted phrase
    sr = c.post("/api/v1/knowledge/search", json={"query": "tu sac tap trung 20 cong"})
    assert sr.status_code == 200, sr.text
    cits = sr.json()["citations"]
    assert any(cit["document_id"] == doc_id for cit in cits), f"OCR text not searchable: {cits}"

    # Semantic synonym query using local multilingual-e5-small
    sr2 = c.post("/api/v1/knowledge/search", json={"query": "tiền phòng ngủ đêm khi đi công tác"})
    assert sr2.status_code == 200
    cits2 = sr2.json()["citations"]
    assert any("công tác phí" in cit["document_title"].lower() for cit in cits2), f"Semantic query missed: {cits2}"


def test_nocobase_postgresql_two_way_sync(c):
    assert login(c, "lan@thh.vn").status_code == 200
    custs = c.get("/api/v1/customers").json()["customers"]
    kh2 = next(x for x in custs if x["customer_code"] == "KH-0002")
    orig_contact = kh2["contact_name"]

    # Simulate Admin editing directly inside NocoBase Core
    new_contact = "Ông Trần Quang (NocoBase)"
    up = httpx.post(
        f"{settings.nocobase_url.rstrip('/')}/api/runinCore/customers/upsert",
        headers={"x-runin-service-key": settings.runin_nocobase_key},
        json={
            "organizationId": 1,
            "externalId": kh2["id"],
            "customerCode": kh2["customer_code"],
            "name": kh2["name"],
            "contactName": new_contact,
        },
        timeout=5,
    )
    assert up.status_code == 200, up.text

    # Ensure sync pulls it back to BFF PostgreSQL
    syn = c.post("/api/v1/admin/sync-nocobase")
    assert syn.status_code == 200, syn.text
    assert syn.json()["pulled_customers"] >= 1

    kh2_after = c.get(f"/api/v1/customers/{kh2['id']}").json()
    assert kh2_after["contact_name"] == new_contact

    # Restore original contact name cleanly in both DBs
    async def _restore():
        async with SessionLocal() as db:
            await db.execute(text("UPDATE customers SET contact_name = :cn WHERE id = :cid"), {"cn": orig_contact, "cid": kh2["id"]})
            await db.commit()

    c.portal.call(_restore)
    c.post("/api/v1/admin/sync-nocobase")


def test_audit_log_and_csv_export(c):
    assert login(c, "lan@thh.vn").status_code == 200
    r = c.get("/api/v1/audit-logs")
    assert r.status_code == 200, r.text
    assert len(r.json()["logs"]) >= 1

    csv_r = c.get("/api/v1/audit-logs/export.csv")
    assert csv_r.status_code == 200
    assert "text/csv" in csv_r.headers["content-type"]
    assert csv_r.text.startswith("\ufeff")

    # Staff cannot export org CSV
    assert login(c, "minh@thh.vn").status_code == 200
    assert c.get("/api/v1/audit-logs/export.csv").status_code == 403


def test_admin_user_management_lifecycle(c):
    assert login(c, "admin@thh.vn").status_code == 200
    uid = uuid.uuid4().hex[:6]
    email = f"pytest-{uid}@thh.vn"

    cr = c.post("/api/v1/admin/users", json={
        "email": email, "full_name": "Nhân sự Thử nghiệm", "title": "Chuyên viên",
        "department": "Kinh doanh", "role": "staff", "password": "TestUser@2026",
    })
    assert cr.status_code == 200, cr.text
    user_id = cr.json()["id"]

    # New user can sign in
    assert login(c, email, "TestUser@2026").status_code == 200

    # Admin locks user -> login rejected
    assert login(c, "admin@thh.vn").status_code == 200
    lk = c.patch(f"/api/v1/admin/users/{user_id}", json={"is_active": False})
    assert lk.status_code == 200 and lk.json()["is_active"] is False
    assert login(c, email, "TestUser@2026").status_code in (401, 403)

    # Cleanup synthetic test user
    async def _del():
        async with SessionLocal() as db:
            await db.execute(text("DELETE FROM audit_logs WHERE actor_user_id = :uid"), {"uid": user_id})
            await db.execute(text("DELETE FROM memberships WHERE user_id = :uid"), {"uid": user_id})
            await db.execute(text("DELETE FROM users WHERE id = :uid"), {"uid": user_id})
            await db.commit()

    c.portal.call(_del)


def test_quote_pdf_export_valid_vietnamese(c):
    assert login(c, "lan@thh.vn").status_code == 200
    quotes = c.get("/api/v1/quotes").json()["quotes"]
    assert quotes
    q_id = quotes[0]["id"]
    pdf_r = c.get(f"/api/v1/quotes/{q_id}/pdf")
    assert pdf_r.status_code == 200, pdf_r.text
    assert pdf_r.headers["content-type"].startswith("application/pdf")
    assert pdf_r.content.startswith(b"%PDF-")
    assert len(pdf_r.content) > 4000
