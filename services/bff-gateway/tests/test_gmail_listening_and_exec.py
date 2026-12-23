import base64
import os
import time
import httpx
from app.clients.google_live import _extract_gmail_body

MCP = os.environ.get("MCP_GATEWAY_URL", "http://mcp-gateway:8200")


def login(c, email: str, password: str = "RunIn@2026"):
    c.cookies.clear()
    r = c.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text


def test_gmail_body_decoder_plain_and_html():
    plain_b64 = base64.urlsafe_b64encode("Chào anh Trường,\n1. Báo giá 680 triệu".encode()).decode()
    assert "Báo giá 680 triệu" in _extract_gmail_body({"mimeType": "text/plain", "body": {"data": plain_b64}})

    html_b64 = base64.urlsafe_b64encode(b"<div>Chao <b>anh Truong</b><br>Muc 2</div>").decode()
    extracted = _extract_gmail_body({"mimeType": "multipart/alternative", "parts": [{"mimeType": "text/html", "body": {"data": html_b64}}]})
    assert "Chao anh Truong" in extracted
    assert "Muc 2" in extracted


def test_inbox_to_listening_task_and_exception_request(c):
    login(c, "minh@thh.vn")
    tag = int(time.time())
    r_in = c.post("/api/v1/inbox", json={
        "source": "mail",
        "subject": f"[KHẨN - {tag}] Báo giá Kiosk Bạch Mai 680 triệu chiết khấu 12%",
        "body": "Đề nghị duyệt báo giá 680 triệu và chiết khấu 12% cho Bệnh viện Bạch Mai trong tuần này.",
    })
    assert r_in.status_code == 200, r_in.text
    msg_id = r_in.json()["id"]

    # Summarize includes COS-BOD alert
    r_sum = c.post(f"/api/v1/inbox/{msg_id}/summarize")
    assert r_sum.status_code == 200
    assert "COS-BOD-03" in r_sum.json()["suggested_action"]

    # Push to Listening
    r_lst = c.post(f"/api/v1/inbox/{msg_id}/to-listening")
    assert r_lst.status_code == 200, r_lst.text
    conv_id = r_lst.json()["conversation_id"]
    assert r_lst.json()["ai_triggered"] is True
    assert "COS-BOD-03" in r_lst.json()["draft_reply"]

    # Create task from Listening & from Inbox
    r_lt = c.post(f"/api/v1/listening/conversations/{conv_id}/create-task")
    assert r_lt.status_code == 200
    assert r_lt.json()["ok"] is True

    r_it = c.post(f"/api/v1/inbox/{msg_id}/create-task")
    assert r_it.status_code == 200
    assert r_it.json()["task"]["priority"] == "high"

    # Create request from Inbox triggers EXC escalation to ceo
    r_req = c.post(f"/api/v1/inbox/{msg_id}/create-request")
    assert r_req.status_code == 200, r_req.text
    req = r_req.json()["request"]
    assert req["assigned_role"] == "ceo"
    assert req["payload"]["exception"]["code"].startswith("EXC-")


def test_mcp_sandbox_allows_bare_search_gmail_and_list_inbox(c):
    login(c, "admin@thh.vn")
    tok = c.cookies.get("runin_session")
    assert tok
    cookie = f"runin_session={tok}"

    mcp = httpx.Client(timeout=15)
    r1 = mcp.post(f"{MCP}/tools/execute", headers={"cookie": cookie}, json={"code": "return await searchGmail('Kiosk', 2);"})
    assert r1.status_code == 200, r1.text
    assert r1.json()["ok"] is True

    r2 = mcp.post(f"{MCP}/tools/execute", headers={"cookie": cookie}, json={"code": "const res = await api.listInbox(); return { count: res.messages.length };"})
    assert r2.status_code == 200, r2.text
    assert r2.json()["ok"] is True


def test_bootstrap_menu_and_overview_endpoints(c):
    login(c, "minh@thh.vn")
    b_staff = c.get("/api/v1/bootstrap").json()
    staff_keys = [it["key"] for g in b_staff["menu"] for it in g["items"]]
    assert "my_connections" in staff_keys
    assert "exec_overview" not in staff_keys

    dept = c.get("/api/v1/governance/department-overview")
    assert dept.status_code == 200
    org = c.get("/api/v1/governance/organization-overview")
    assert org.status_code == 200

    login(c, "admin@thh.vn")
    b_admin = c.get("/api/v1/bootstrap").json()
    exec_group = next(g for g in b_admin["menu"] if g["title"] == "Ban lãnh đạo")
    assert len(exec_group["items"]) == 10

    ev = c.get("/api/v1/governance/executive-overview")
    assert ev.status_code == 200, ev.text
    assert len(ev.json()["kpis"]) == 4
