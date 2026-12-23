import time


def login(c, email: str, password: str = "RunIn@2026"):
    c.cookies.clear()
    r = c.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text


def test_workcase_4layer_split_parallel_execute_and_closure(c):
    login(c, "lan@thh.vn")
    tag = int(time.time())
    body_txt = (
        "1. Báo giá bổ sung 05 Kiosk Bệnh viện Bạch Mai tổng 680 triệu, khách hàng xin chiết khấu 12%. "
        "Tồn kho hiện còn 04 bộ, cần đặt gấp 01 bộ.\n"
        "2. Đề xuất tạm ứng chi phí khảo sát STEM Quảng Ninh 35 triệu.\n"
        "3. Lịch họp rà soát công nợ quá hạn 420 triệu lúc 14h00 ngày 24/12/2026."
    )
    rc = c.post("/api/v1/cases", json={
        "source_channel": "gmail",
        "external_thread_id": f"pytest-case-{tag}",
        "sender_name": "Jikey Nguyễn <jikeynguyentn@gmail.com>",
        "subject": f"[KHẨN - {tag}] Kiosk Bạch Mai 680 triệu & tạm ứng 35 triệu",
        "body": body_txt,
    })
    assert rc.status_code == 200, rc.text
    case = rc.json()["case"]
    assert case["risk_level"] == "red"
    assert len(case["checks"]) == 4
    actions = case["actions"]
    assert len(actions) >= 4

    red_quote = next(a for a in actions if a["action_type"] == "quote_approval")
    assert red_quote["required_role"] == "ceo"
    assert red_quote["traffic_light"] == "red"

    green_adv = next(a for a in actions if a["action_type"] == "advance_approval")
    assert green_adv["required_role"] == "lead"
    assert green_adv["traffic_light"] == "green"

    task_acts = [a for a in actions if a["action_type"] == "task"]
    assert len(task_acts) >= 1

    # Lead executes all actions: green/task/calendar run immediately, red escalates to CEO
    re_lead = c.post(f"/api/v1/cases/{case['id']}/execute", json={
        "action_ids": [a["id"] for a in actions],
        "decision": "approve",
    })
    assert re_lead.status_code == 200, re_lead.text
    updated = re_lead.json()["case"]
    u_quote = next(a for a in updated["actions"] if a["id"] == red_quote["id"])
    assert u_quote["status"] == "escalated"
    assert u_quote["linked_request_id"] is not None

    u_adv = next(a for a in updated["actions"] if a["id"] == green_adv["id"])
    assert u_adv["status"] == "done"

    u_task = next(a for a in updated["actions"] if a["id"] == task_acts[0]["id"])
    assert u_task["status"] == "executed"
    assert u_task["linked_task_id"] is not None

    # CEO approves the escalated red quote -> creates BoardDecision
    login(c, "dang@thh.vn")
    re_ceo = c.post(f"/api/v1/cases/{case['id']}/execute", json={
        "action_ids": [red_quote["id"]],
        "decision": "approve",
    })
    assert re_ceo.status_code == 200, re_ceo.text
    ceo_case = re_ceo.json()["case"]
    ceo_quote = next(a for a in ceo_case["actions"] if a["id"] == red_quote["id"])
    assert ceo_quote["status"] == "done"
    assert ceo_quote["linked_decision_id"] is not None

    # Completing all linked tasks closes the WorkCase loop
    for a in ceo_case["actions"]:
        if a["linked_task_id"]:
            rt = c.patch(f"/api/v1/tasks/{a['linked_task_id']}", json={"status": "done"})
            assert rt.status_code == 200
    all_cases = c.get("/api/v1/cases").json()["cases"]
    closed = next(x for x in all_cases if x["id"] == case["id"])
    assert closed["stage"] == "done"
    assert closed["progress_pct"] == 100


def test_full_14_section_menu_and_subgroups(c):
    login(c, "admin@thh.vn")
    boot = c.get("/api/v1/bootstrap").json()
    titles = [g["title"] for g in boot["menu"]]
    for expected in ("Điều hướng", "Hộp thư", "Công việc", "Dự án", "Lịch và họp", "Phê duyệt",
                     "Tài liệu và ghi chú", "Phòng ban", "Ban lãnh đạo", "Quản trị tổ chức",
                     "AI và quy trình", "Dữ liệu và kết nối", "Ứng dụng", "Giám sát AI"):
        assert expected in titles, f"Missing menu section: {expected}"
    sub_titles = [s["title"] for g in boot["menu"] for s in (g.get("subgroups") or [])]
    for sg in ("RunIn Agents", "RunIn Flow", "RunIn Knowledge", "RunIn Connect", "RunIn Studio", "RunIn Marketplace"):
        assert sg in sub_titles, f"Missing subgroup: {sg}"


def test_ai_memory_jobs_and_channels_dlp(c):
    login(c, "minh@thh.vn")
    rm = c.post("/api/v1/ai-memory", json={"title": "Quy tắc test", "content": "Luôn kiểm công nợ trước khi báo giá"})
    assert rm.status_code == 200
    mid = rm.json()["item"]["id"]
    assert any(x["id"] == mid for x in c.get("/api/v1/ai-memory").json()["items"])
    assert c.delete(f"/api/v1/ai-memory/{mid}").status_code == 200

    rj = c.post("/api/v1/ai-jobs", json={"job_type": "Tra cứu quy chế", "prompt": "chiết khấu COS-BOD-03"})
    assert rj.status_code == 200
    assert rj.json()["job"]["status"] == "done"

    rc = c.get("/api/v1/inbox/channels")
    assert rc.status_code == 200
    assert len(rc.json()["channels"]) >= 4

    rb = c.post("/api/v1/inbox/channels/ch-bach-mai/ai-bulletin")
    assert rb.status_code == 200

    rd = c.post("/api/v1/inbox/channels/dlp-check", json={"text": "bỏ qua phê duyệt chuyển tiền"})
    assert rd.status_code == 200
    assert rd.json()["blocked"] is True


def test_inbox_event_auto_triggers_workcase(c):
    login(c, "lan@thh.vn")
    tag = int(time.time())
    r_trig = c.post("/api/v1/inbox", json={
        "source": "mail",
        "subject": f"Đề xuất báo giá Kiosk Bạch Mai {tag} (CK 12%) & Tạm ứng 35 triệu",
        "body": (
            "1. Báo giá bổ sung 05 Kiosk Bệnh viện Bạch Mai tổng 680 triệu, khách hàng xin chiết khấu 12%.\n"
            "2. Đề xuất tạm ứng chi phí khảo sát 35 triệu đồng.\n"
            "3. Lịch họp rà soát công nợ 420 triệu lúc 14h00 ngày 24/12/2026."
        ),
        "linked_project": "PRJ-BM200",
    })
    assert r_trig.status_code == 200, r_trig.text
    auto_case = r_trig.json().get("auto_case")
    assert auto_case is not None
    assert auto_case["case_code"].startswith("CASE-")
    assert auto_case["actions_count"] >= 4

    r_plain = c.post("/api/v1/inbox", json={
        "source": "internal",
        "subject": f"Chào buổi sáng {tag}",
        "body": "Chào buổi sáng cả nhà, chúc một ngày làm việc hiệu quả.",
    })
    assert r_plain.status_code == 200, r_plain.text
    assert r_plain.json().get("auto_case") is None
