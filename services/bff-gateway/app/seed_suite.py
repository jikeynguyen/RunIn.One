from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .models import (
    AgentSkill, AutomationRoutine, AutomationWorkflow, CalendarEvent,
    InboxMessage, Document, LearningModule, Organization, User,
    WatchNotice, WorkProject, WorkTask,
)

DEFAULT_AUTHORITY_MATRIX = {
    "max_discount_pct": 3,
    "min_margin_pct": 15,
    "bod_expense_vnd": 50_000_000,
    "bod_bid_vnd": 5_000_000_000,
    "sla_hours": 48,
    "urgent_sla_hours": 4,
}

DEFAULT_POLICY = {
    "pii_masking": True,
    "autonomy_ceiling": "C",
    "require_approval_external_send": True,
    "blocked_keywords": ["mật khẩu", "otp", "api key", "giá vốn", "bảng lương", "chuyển tiền"],
    "session_hours": 12,
    "authority_matrix": dict(DEFAULT_AUTHORITY_MATRIX),
}

DEFAULT_CONNECTIONS = [
    {"id": "misa_amis", "name": "MISA AMIS", "category": "Kế toán & Công nợ", "status": "standby_internal_ledger", "endpoint": "Sổ nội bộ (NocoBase)", "note": "Cấp OAuth/API Key để đồng bộ chứng từ thật"},
    {"id": "eshop_inventory", "name": "eShop & Kho", "category": "Kho vận & SKU", "status": "standby_internal_ledger", "endpoint": "Danh mục 30 SKU nội bộ", "note": "Sẵn sàng gắn webhook tồn kho thời gian thực"},
    {"id": "zalo_oa", "name": "Zalo OA Doanh nghiệp", "category": "CSKH & Listening", "status": "standby_internal_ledger", "endpoint": "/api/v1/listening/webhook", "note": "Đang giữ cơ chế duyệt trước khi gửi (ZAL-09/ZAL-10)"},
    {"id": "mail_smtp", "name": "Email doanh nghiệp (IMAP/SMTP)", "category": "Hộp thư & Thông báo", "status": "standby_internal_ledger", "endpoint": "Hộp thư nội bộ", "note": "Cấu hình IMAP/SMTP để nhận & tóm tắt mail thật"},
]


async def seed_suite(db: AsyncSession) -> None:
    if (await db.execute(select(WorkProject.id).limit(1))).first():
        return
    orgs = (await db.execute(select(Organization).order_by(Organization.id))).scalars().all()
    if not orgs:
        return
    thh = next((o for o in orgs if o.slug == "thh"), orgs[0])
    ward = next((o for o in orgs if o.slug == "tambinh"), None)
    users = {u.email: u for u in (await db.execute(select(User))).scalars()}
    minh = users.get("minh@thh.vn")
    lan = users.get("lan@thh.vn")
    dang = users.get("dang@thh.vn")

    for org in orgs:
        cfg = dict(org.settings_json or {})
        cfg.setdefault("security_policy", dict(DEFAULT_POLICY))
        cfg.setdefault("connections", [dict(c) for c in DEFAULT_CONNECTIONS])
        org.settings_json = cfg

    # ---- THH Holdings ----
    thh_docs = {d.title: d.id for d in (await db.execute(select(Document).where(Document.organization_id == thh.id))).scalars()}
    p1 = WorkProject(organization_id=thh.id, code="PRJ-BM200", name="Dự án 200 Kiosk Bình Minh", department="Kinh doanh",
                     owner_name="Trần Phương Lan", status="active", progress_pct=68, deadline="30/12/2026",
                     summary="Lập báo giá nhiều đợt, rà tiến độ lắp đặt và kiểm tra công nợ Trường/Sở.", is_pinned=True)
    p2 = WorkProject(organization_id=thh.id, code="PRJ-STEM-SK", name="Phòng STEM THCS Sao Khuê", department="Đấu thầu",
                     owner_name="Nguyễn Minh", status="active", progress_pct=45, deadline="05/01/2027",
                     summary="Khảo sát mặt bằng, đối chiếu HSMT 10 bộ ST-01 và chuẩn bị minh chứng.", is_pinned=True)
    db.add_all([p1, p2])
    await db.flush()

    db.add_all([
        InboxMessage(organization_id=thh.id, source="mail", sender_name="Trần Phương Lan", sender_title="Trưởng phòng Kinh doanh",
                     subject="Báo giá dự án 200 Kiosk Bình Minh",
                     body="Em rà lại báo giá BG-0001 chia 2 đợt giao hàng, kiểm tra VAT 8% và trình chị duyệt trước 15h hôm nay nhé.",
                     is_unread=True, is_pinned=True, linked_project="PRJ-BM200"),
        InboxMessage(organization_id=thh.id, source="internal", sender_name="Huy Kỹ thuật", sender_title="Phòng Triển khai",
                     subject="Biên bản khảo sát điện & mạng phòng STEM Sao Khuê",
                     body="Đã cập nhật ảnh mặt bằng và sơ đồ điện 3 pha trong Kho tri thức. Nhờ Kinh doanh đối chiếu số lượng ổ cắm mạng.",
                     is_unread=True, is_pinned=False, linked_project="PRJ-STEM-SK"),
        InboxMessage(organization_id=thh.id, source="zalo", sender_name="Cô Mai · Trường An Phúc", sender_title="Khách hàng",
                     subject="Hỏi tiến độ báo giá 10 bộ ST-01",
                     body="Nhờ bên em xác nhận giúp lịch giao đợt 1 và điều khoản bảo hành 24 tháng để trường trình Ban giám hiệu.",
                     is_unread=False, is_pinned=False, linked_project="PRJ-BM200"),
    ])

    db.add_all([
        WorkTask(organization_id=thh.id, project_id=p1.id, title="Hoàn thiện báo giá nhiều đợt BG-0001",
                 detail="Kiểm tra đơn giá 10 bộ ST-01, VAT 8% và lịch giao 2 đợt.", assignee_user_id=minh.id if minh else None,
                 assignee_name="Nguyễn Minh", priority="high", status="doing", due_label="Hôm nay 15:00", is_goal=False, created_by_id=lan.id if lan else None),
        WorkTask(organization_id=thh.id, project_id=p2.id, title="Đối chiếu minh chứng HSMT Sao Khuê",
                 detail="Rà ISO 9001, CO/CQ và năng lực bảo hành 24 tháng.", assignee_user_id=minh.id if minh else None,
                 assignee_name="Nguyễn Minh", priority="medium", status="todo", due_label="Ngày mai 10:00", is_goal=False, created_by_id=lan.id if lan else None),
        WorkTask(organization_id=thh.id, project_id=p1.id, title="Mục tiêu Q4: Rút ngắn thời gian phản hồi Zalo OA dưới 2 phút",
                 detail="Áp dụng duyệt 1 chạm ZAL-09 và tự động tra tồn kho qua MCP.", assignee_user_id=lan.id if lan else None,
                 assignee_name="Trần Phương Lan", priority="high", status="doing", due_label="31/12/2026", is_goal=True, created_by_id=dang.id if dang else None),
    ])

    db.add_all([
        CalendarEvent(organization_id=thh.id, title="Họp chốt báo giá Bình Minh & tiến độ giao hàng", event_date="22/12/2026",
                      time_range="14:00 – 15:00", location="Phòng họp A · Tầng 3", attendees=["Lê Công Đăng", "Trần Phương Lan", "Nguyễn Minh"],
                      project_code="PRJ-BM200", note="Rà lại điều khoản thanh toán và chiết khấu.", created_by_id=lan.id if lan else None),
        CalendarEvent(organization_id=thh.id, title="Khảo sát thực địa phòng STEM THCS Sao Khuê", event_date="23/12/2026",
                      time_range="09:00 – 11:00", location="THCS Sao Khuê · Q.1", attendees=["Nguyễn Minh", "Huy Kỹ thuật"],
                      project_code="PRJ-STEM-SK", note="Mang theo mẫu ST-01 demo.", created_by_id=minh.id if minh else None),
    ])

    db.add_all([
        WatchNotice(organization_id=thh.id, code="QC-CTP-2026", title="Quy chế công tác phí (v3.0) — Cập nhật mức lưu trú 800.000đ/đêm",
                    issuer="Phòng Nhân sự", category="Nội bộ", effective_date="15/12/2026",
                    impact_summary="Áp dụng cho toàn bộ nhân sự đi khảo sát, giao hàng liên tỉnh; giữ nguyên mức phụ cấp ăn 250.000đ/ngày.",
                    status="new", document_id=thh_docs.get("Quy chế công tác phí")),
        WatchNotice(organization_id=thh.id, code="CS-BH-2026", title="Chính sách bán hàng & ngưỡng duyệt báo giá trên 150 triệu",
                    issuer="Phòng Kinh doanh", category="Bán hàng", effective_date="17/12/2026",
                    impact_summary="Mọi báo giá từ 150 triệu đồng trở lên bắt buộc qua Trưởng phòng và Ban Giám đốc trước khi gửi khách.",
                    status="new", document_id=thh_docs.get("Chính sách bán hàng & Phê duyệt báo giá")),
    ])

    db.add_all([
        LearningModule(
            organization_id=thh.id, document_id=thh_docs.get("Quy chế công tác phí"),
            title="Kiểm tra nhanh: Quy chế công tác phí v3.0", issuer="Phòng Nhân sự", duration_min=5,
            summary="Nắm vững định mức lưu trú, di chuyển và chứng từ thanh toán khi đi công tác.",
            quiz_json=[
                {"q": "Theo Điều 5 Quy chế công tác phí, định mức tiền phòng ngủ tối đa mỗi đêm là bao nhiêu?",
                 "options": ["500.000 đồng/đêm", "800.000 đồng/đêm", "1.200.000 đồng/đêm"], "answer": 1},
                {"q": "Nhân sự cần nộp chứng từ gì sau khi kết thúc chuyến công tác?",
                 "options": ["Chỉ cần tin nhắn Zalo", "Hóa đơn/chứng từ hợp lệ kèm phiếu đề nghị thanh toán", "Không cần chứng từ"], "answer": 1},
            ],
        ),
        LearningModule(
            organization_id=thh.id, document_id=thh_docs.get("Chính sách bán hàng & Phê duyệt báo giá"),
            title="Quy trình phê duyệt báo giá & Bảo mật công nợ MISA", issuer="Phòng Kinh doanh", duration_min=5,
            summary="Nguyên tắc che số liệu công nợ theo vai trò và quy định phê duyệt trước khi gửi Zalo OA.",
            quiz_json=[
                {"q": "Ai được phép nhấn 'Duyệt & Gửi' phản hồi Zalo OA cho khách hàng từ bản nháp AI?",
                 "options": ["AI tự động gửi luôn", "Nhân sự phụ trách hoặc Trưởng phòng kiểm tra và xác nhận", "Khách hàng tự duyệt"], "answer": 1},
                {"q": "Khi AI tạm dừng (ZAL-10) vì nhân sự tiếp quản, hệ thống sẽ làm gì với tin nhắn mới?",
                 "options": ["Tiếp tục để AI tự soạn và gửi", "Không kích hoạt AI tự động, giữ hội thoại cho người xử lý", "Xóa hội thoại"], "answer": 1},
            ],
        ),
    ])

    now = datetime.now(timezone.utc)
    db.add_all([
        AutomationWorkflow(organization_id=thh.id, name="Tiếp nhận Zalo OA → Tra kho → Soạn báo giá chờ duyệt",
                           trigger_label="Khi có tin nhắn hỏi giá trên Zalo OA",
                           steps_json=["Đọc ý định khách", "Gắn Khách hàng 360°", "Tra tồn kho MCP", "Soạn báo giá nháp", "Chờ Trưởng phòng duyệt"],
                           requires_approval=True, agent_key="sales_zalo", enabled=True, run_count=14, last_run_at=now),
        AutomationWorkflow(organization_id=thh.id, name="Rà hồ sơ mời thầu PDF → Bảng tiêu chí & minh chứng thiếu",
                           trigger_label="Khi tải lên HSMT mới vào Kho tri thức",
                           steps_json=["OCR & Tách mục PDF", "Đối chiếu danh mục SKU", "Lập bảng tiêu chí", "Gửi cảnh báo thiếu hồ sơ"],
                           requires_approval=True, agent_key="tender_docs", enabled=True, run_count=6, last_run_at=now),
    ])

    db.add_all([
        AutomationRoutine(organization_id=thh.id, name="Bản tin giao ban sáng 08:00", schedule_label="08:00 · Thứ Hai – Thứ Sáu",
                          agent_key="exec_brief", prompt="Tổng hợp phiếu chờ duyệt quá 24h, công nợ đến hạn và hội thoại Zalo cần tiếp quản.",
                          enabled=True, last_run_at=now, last_status="completed"),
        AutomationRoutine(organization_id=thh.id, name="Đối soát tồn kho & báo giá mở", schedule_label="17:00 · Hằng ngày",
                          agent_key="finance_misa", prompt="Kiểm tra các báo giá đang mở và cảnh báo SKU dưới mức tồn tối thiểu.",
                          enabled=True, last_run_at=now, last_status="completed"),
    ])

    db.add_all([
        AgentSkill(organization_id=thh.id, skill_key="rag_citation", name="Trích dẫn Kho tri thức (Local E5)", category="Tri thức",
                   description="Tìm kiếm lai vector + từ khóa tiếng Việt và gắn trích dẫn đúng Điều/Mục.", tool_scope="Chỉ đọc · 0đ Cloud", requires_approval=False, enabled=True),
        AgentSkill(organization_id=thh.id, skill_key="mcp_readonly", name="Tra cứu MISA & Kho qua MCP Sandbox", category="Dữ liệu",
                   description="Chạy truy vấn chỉ đọc trong sandbox Cloudflare Code Mode giữ nguyên RBAC.", tool_scope="Chỉ đọc · RBAC", requires_approval=False, enabled=True),
        AgentSkill(organization_id=thh.id, skill_key="quote_draft", name="Soạn báo giá nhiều dòng & xuất PDF", category="Bán hàng",
                   description="Tính tạm tính, VAT từng dòng, lịch giao nhiều đợt và tạo bản nháp chờ duyệt.", tool_scope="Tạo nháp · Cần duyệt", requires_approval=True, enabled=True),
        AgentSkill(organization_id=thh.id, skill_key="zalo_reply_guard", name="Soạn phản hồi Zalo OA (ZAL-09 / ZAL-10)", category="CSKH",
                   description="Soạn gợi ý trả lời có dẫn nguồn và tự động ngừng khi nhân sự Tiếp quản.", tool_scope="Cần duyệt gửi", requires_approval=True, enabled=True),
    ])

    # ---- UBND phường Tam Bình (tối thiểu để cô lập sạch) ----
    if ward:
        pw1 = WorkProject(organization_id=ward.id, code="TB-SOHOA", name="Số hóa hồ sơ hành chính công Q4", department="Văn phòng UBND",
                          owner_name="Lê Công Đăng", status="active", progress_pct=75, deadline="28/12/2026",
                          summary="Chuẩn hóa biểu mẫu tiếp nhận hồ sơ công dân và quy trình 1 cửa.", is_pinned=True)
        db.add(pw1)
        await db.flush()
        db.add_all([
            InboxMessage(organization_id=ward.id, source="internal", sender_name="Bộ phận Một cửa", sender_title="UBND phường Tam Bình",
                         subject="Tổng hợp hồ sơ tiếp nhận tuần 51", body="Đã tiếp nhận 42 hồ sơ trực tuyến, không có hồ sơ trễ hạn.",
                         is_unread=True, is_pinned=True, linked_project="TB-SOHOA"),
            WorkTask(organization_id=ward.id, project_id=pw1.id, title="Rà soát quy trình chứng thực bản sao điện tử",
                     detail="Kiểm tra biểu mẫu mới áp dụng từ 01/01/2027.", assignee_name="Lê Công Đăng",
                     priority="high", status="doing", due_label="26/12/2026", is_goal=False),
            CalendarEvent(organization_id=ward.id, title="Giao ban đầu tuần UBND phường Tam Bình", event_date="22/12/2026",
                          time_range="08:00 – 09:00", location="Phòng họp UBND phường", attendees=["Lê Công Đăng", "Tổ Một cửa"],
                          project_code="TB-SOHOA", note="Kiểm điểm tiến độ dịch vụ công trực tuyến."),
            WatchNotice(organization_id=ward.id, code="TB-HCNN-01", title="Hướng dẫn tiếp nhận hồ sơ phi địa giới hành chính",
                        issuer="UBND Thành phố", category="Hành chính công", effective_date="20/12/2026",
                        impact_summary="Áp dụng tiếp nhận hồ sơ trực tuyến mức độ 4 tại bộ phận Một cửa.", status="new"),
            AgentSkill(organization_id=ward.id, skill_key="rag_citation", name="Tra cứu văn bản hành chính (Local E5)", category="Công vụ",
                       description="Tra cứu quy trình, biểu mẫu và thẩm quyền xử lý tại phường.", tool_scope="Chỉ đọc · Nội bộ", requires_approval=False, enabled=True),
        ])

    await db.commit()
