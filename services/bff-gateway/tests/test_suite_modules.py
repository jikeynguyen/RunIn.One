def _login(c, email="dang@thh.vn"):
    r = c.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
    assert r.status_code == 200
    return r.json()


def test_bootstrap_has_24_plus_items_and_nav_prefs(c):
    _login(c, "admin@thh.vn")
    bs = c.get("/api/v1/bootstrap").json()
    keys = [it["key"] for g in bs["menu"] for it in g["items"]]
    for expected in ("inbox", "tasks", "projects", "calendar", "tables", "docs", "watch", "learning", "workflows", "routines", "skills", "library", "connections", "security"):
        assert expected in keys, f"missing {expected} in {keys}"
    assert "nav_preferences" in bs
    assert len(bs["pinned_projects"]) >= 1
    assert len(bs["agents_brief"]) >= 4


def test_nav_preferences_and_suite_crud(c):
    _login(c, "minh@thh.vn")
    r = c.put("/api/v1/nav-preferences", json={"pins": ["tasks", "inbox"], "hidden": ["watch"], "closed_groups": ["Quản trị"], "pinned_agents": ["sales_zalo"]})
    assert r.status_code == 200
    assert r.json()["pins"] == ["tasks", "inbox"]

    # Inbox summarize ($0 OpenAI)
    msgs = c.get("/api/v1/inbox").json()["messages"]
    assert len(msgs) >= 1
    sr = c.post(f"/api/v1/inbox/{msgs[0]['id']}/summarize")
    assert sr.status_code == 200 and "summary" in sr.json()

    # Tasks: staff cannot create goal, can create normal task
    assert c.post("/api/v1/tasks", json={"title": "Mục tiêu trái quyền", "is_goal": True}).status_code == 403
    tr = c.post("/api/v1/tasks", json={"title": "Kiểm tra tồn kho pytest", "is_goal": False})
    assert tr.status_code == 200

    # Learning quiz grading
    mods = c.get("/api/v1/learning").json()["modules"]
    assert len(mods) >= 1
    sub = c.post(f"/api/v1/learning/{mods[0]['id']}/submit", json={"answers": [1, 1]})
    assert sub.status_code == 200 and sub.json()["status"] == "passed"


def test_tables_staff_debt_hidden_and_admin_security(c):
    _login(c, "minh@thh.vn")
    tb = c.get("/api/v1/tables/customers")
    assert tb.status_code == 200
    for row in tb.json()["rows"]:
        assert "debtTotalVnd" not in row

    # Staff cannot read security policy or connections
    assert c.get("/api/v1/security/policy").status_code == 403
    assert c.get("/api/v1/connections").status_code == 403

    _login(c, "admin@thh.vn")
    pol = c.get("/api/v1/security/policy").json()["policy"]
    assert pol["pii_masking"] is True
    upd = c.patch("/api/v1/security/policy", json={
        "pii_masking": True, "autonomy_ceiling": "C", "require_approval_external_send": True, "blocked_keywords": ["mật khẩu", "otp"],
    })
    assert upd.status_code == 200

    # Library install
    tpls = c.get("/api/v1/library").json()["templates"]
    assert len(tpls) >= 2
    inst = c.post(f"/api/v1/library/{tpls[0]['key']}/install")
    assert inst.status_code == 200


def test_suite_multi_tenant_isolation(c):
    res = _login(c, "dang@thh.vn")
    thh_projs = {p["code"] for p in c.get("/api/v1/projects").json()["projects"]}
    assert "PRJ-BM200" in thh_projs

    ward = next(o for o in res["organizations"] if "Tam Bình" in o["name"])
    c.post("/api/v1/auth/switch-org", json={"organization_id": ward["organization_id"]})
    ward_projs = {p["code"] for p in c.get("/api/v1/projects").json()["projects"]}
    assert "TB-SOHOA" in ward_projs
    assert "PRJ-BM200" not in ward_projs
