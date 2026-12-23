"""Idempotent seed: two tenants, real users, 13 enterprise apps, agents, customers, sample requests."""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .auth import hash_password
from .models import (AgentProfile, AppCatalogItem, ApprovalRecord, AuditLog, Customer, Membership, Organization,
                     ServiceRequest, User)

SHARED = ["staff", "lead", "ceo", "admin"]
BUSINESS = ["staff", "lead", "ceo", "admin"]
CUSTOMER = ["staff", "lead", "ceo", "admin"]
REQUESTS = {"leave", "time", "advance", "it", "vehicle", "purchase"}
PLANS = {"business", "contract", "tender", "rollout"}
AGENT_MAP = {"stock": "sales_zalo", "sales": "sales_zalo", "finance": "finance_misa", "docs": "tender_docs",
             "review": "tender_docs", "project": "exec_brief", "personal": "exec_brief"}

# key, name, dept, icon, tone, desc, agent, source, review, example, roles
APPS = [
    ("inventory", "Tra tồn kho", "Kho hàng", "PackageSearch", "blue", "Kiểm tra hàng có thể giao theo mã và kho.", "stock", "Tồn kho đang chọn", "Chỉ tra cứu, chưa giữ hàng.", "Tra tồn kho ST-01 tại Hà Nội", SHARED),
    ("quote", "Lập báo giá", "Kinh doanh", "FilePenLine", "mint", "Lập bản nháp theo số lượng và giá bán.", "sales", "Danh mục và giá bán đang chọn", "Nhân viên kiểm tra, Trưởng phòng duyệt trước khi gửi.", "Lập báo giá 10 bộ ST-01 cho Trường An Phúc", BUSINESS),
    ("debt", "Kiểm tra công nợ", "Tài chính", "Wallet", "gold", "Đối chiếu khoản phải thu theo khách hàng.", "finance", "Khách hàng 360° · MISA", "Chỉ người có quyền tài chính được xem số dư và chứng từ.", "Kiểm tra công nợ THCS Sao Khuê", CUSTOMER),
    ("business", "Lập phương án kinh doanh", "Kinh doanh", "ChartNoAxesCombined", "mint", "So sánh hai phương án về sản lượng và doanh thu.", "sales", "Yêu cầu kinh doanh và số liệu đã nhập", "Kiểm tra giả định và xác nhận phương án nội bộ.", "Lập phương án kinh doanh bộ robot STEM, so sánh hai mức sản lượng và doanh thu dự kiến.", BUSINESS),
    ("contract", "Soạn hợp đồng", "Pháp chế", "Signature", "violet", "Chuẩn bị điều khoản giao hàng và thanh toán.", "docs", "Yêu cầu và điều khoản", "Bản nháp để Pháp chế rà soát. Chưa ký hoặc gửi cho đối tác.", "Soạn hợp đồng cung cấp thiết bị STEM, tách điều khoản bàn giao, nghiệm thu và thanh toán.", BUSINESS),
    ("tender", "Rà hồ sơ mời thầu", "Đấu thầu", "FileSearch", "blue", "Đối chiếu tiêu chí và minh chứng còn thiếu.", "review", "Hồ sơ mời thầu và phụ lục", "Xác minh yêu cầu còn thiếu trước khi dùng kết quả.", "Rà hồ sơ mời thầu thiết bị giáo dục, lập bảng tiêu chí và minh chứng còn thiếu.", BUSINESS),
    ("rollout", "Lập kế hoạch triển khai", "Dự án", "ChartGantt", "blue", "Lên mốc khảo sát, lắp đặt và bàn giao.", "project", "Yêu cầu dự án và lịch", "Xác nhận đầu mối và lịch trước khi phân công.", "Lập kế hoạch triển khai phòng STEM, từ khảo sát tới bàn giao và hướng dẫn sử dụng.", BUSINESS),
    ("vehicle", "Đề nghị điều xe", "Hành chính", "Car", "teal", "Ghi tuyến đường, giờ đón và số người.", "personal", "Thông tin chuyến đi", "Trình duyệt nội bộ. Chưa điều xe.", "", SHARED),
    ("purchase", "Đề nghị mua hàng", "Mua hàng", "Package", "gold", "Ghi mặt hàng, số lượng và ngân sách đề xuất.", "personal", "Đề nghị mua hàng", "Trình duyệt nội bộ. Chưa đặt hàng.", "", SHARED),
    ("leave", "Nghỉ phép", "Nhân sự", "CalendarCheck", "violet", "Đăng ký ngày nghỉ và theo dõi phê duyệt.", "personal", "Thông tin nghỉ phép", "Trình quản lý. Chưa trừ phép trong HRM.", "", SHARED),
    ("time", "Bổ sung công", "Nhân sự", "Clock3", "violet", "Giải trình giờ vào hoặc ra còn thiếu.", "personal", "Ngày và thời gian chấm công", "Nhân sự tiếp nhận. Chưa sửa bảng công.", "", SHARED),
    ("advance", "Tạm ứng công tác", "Tài chính", "ReceiptText", "gold", "Lập đề nghị tạm ứng cho chuyến đi.", "personal", "Thông tin công tác và số tiền", "Trình duyệt nội bộ. Chưa chi tiền.", "", SHARED),
    ("it", "Hỗ trợ IT", "Công nghệ", "MonitorCog", "teal", "Báo lỗi thiết bị, phần mềm hoặc kết nối.", "personal", "Mô tả sự cố", "Chuyển đến IT tiếp nhận.", "", SHARED),
]
WARD_APPS = {"vehicle", "it", "leave"}


def category(key: str) -> str:
    if key in REQUESTS:
        return "Phiếu nội bộ"
    if key in PLANS:
        return "Kế hoạch phối hợp"
    if key == "quote":
        return "Báo giá"
    return "Tra cứu"


AGENTS = [
    ("sales_zalo", "Kinh doanh", "Kinh doanh", "Tiếp nhận yêu cầu khách hàng, tra tồn kho, soạn báo giá nháp có dẫn nguồn.",
     "Bạn là trợ lý Kinh doanh. Luôn tra tồn kho và giá trước khi trả lời. Không tự chốt giảm giá, không gửi khi chưa được duyệt.", "C", "B", ["inventory.lookup", "quote.draft", "zalo.draft_reply"]),
    ("finance_misa", "Kế toán & Công nợ", "Tài chính", "Đối soát công nợ và chứng từ MISA theo quyền người hỏi.",
     "Bạn là trợ lý Kế toán. Chỉ trả số dư khi người hỏi có quyền tài chính. Luôn nêu mã chứng từ.", "B", "B", ["debt.lookup", "misa.vouchers"]),
    ("tender_docs", "Đấu thầu & Hồ sơ", "Đấu thầu", "Rà hồ sơ mời thầu, lập bảng tiêu chí và minh chứng còn thiếu.",
     "Bạn là trợ lý Đấu thầu. Chỉ kết luận dựa trên đoạn tài liệu được trích dẫn; thiếu căn cứ thì nói rõ.", "B", "B", ["docs.search", "tender.checklist"]),
    ("exec_brief", "Trợ lý Ban Giám đốc", "Điều hành", "Tổng hợp việc cần quyết định, trễ hạn và báo cáo giao ban.",
     "Bạn là trợ lý điều hành. Chỉ tổng hợp phần dữ liệu người hỏi được phép xem.", "C", "A", ["today.summary", "approvals.list"]),
]

THH_CUSTOMERS = [
    ("KH-0001", "THCS Sao Khuê", "Giáo dục công lập", "Cô Lê Thu", "0903 112 233", 320_000_000, 165_000_000, 48_500_000, 18_000_000,
     [{"code": "MISA-2611-017", "date": "12/11/2026", "amount": 30_500_000, "status": "Đã quá hạn 18.000.000 đ"}, {"code": "MISA-2612-004", "date": "05/12/2026", "amount": 18_000_000, "status": "Trong hạn"}]),
    ("KH-0002", "Bệnh viện Đa khoa Phương Đông", "Y tế", "Ông Trần Quang", "0912 445 566", 2_450_000_000, 1_200_000_000, 0, 0, []),
    ("KH-0003", "Trường An Phúc", "Giáo dục tư thục", "Bà Phạm Hà", "0987 654 321", 85_000_000, 85_000_000, 12_300_000, 0,
     [{"code": "MISA-2612-011", "date": "10/12/2026", "amount": 12_300_000, "status": "Trong hạn"}]),
    ("KH-0004", "Tập đoàn Thiết bị Giáo dục Bắc Nam", "Doanh nghiệp", "Ông Đỗ Nam", "0966 778 899", 780_000_000, 0, 214_000_000, 96_000_000,
     [{"code": "MISA-2610-088", "date": "28/10/2026", "amount": 96_000_000, "status": "Quá hạn 52 ngày"}, {"code": "MISA-2612-020", "date": "15/12/2026", "amount": 118_000_000, "status": "Trong hạn"}]),
]
WARD_CUSTOMERS = [
    ("HS-TB-001", "Trường THCS Tam Bình", "Cơ sở giáo dục", "Cô Nguyễn Hạnh", "0901 000 111", 0, 0, 0, 0, []),
    ("HS-TB-002", "Trạm Y tế phường Tam Bình", "Y tế cơ sở", "Bác sĩ Lê Hoàng", "0901 000 222", 0, 0, 0, 0, []),
]


async def seed(db: AsyncSession) -> None:
    if (await db.execute(select(Organization.id).limit(1))).first():
        return
    thh = Organization(slug="thh", name="THH Holdings", org_type="enterprise", domain="runin.one")
    ward = Organization(slug="tambinh", name="UBND phường Tam Bình", org_type="ward", domain="congvu.runin.one")
    db.add_all([thh, ward])
    await db.flush()

    pw = hash_password("RunIn@2026")
    people = {
        "minh": User(email="minh@thh.vn", full_name="Nguyễn Minh", title="Chuyên viên Kinh doanh", department="Kinh doanh", password_hash=pw),
        "lan": User(email="lan@thh.vn", full_name="Trần Phương Lan", title="Trưởng phòng Kinh doanh", department="Kinh doanh", password_hash=pw),
        "dang": User(email="dang@thh.vn", full_name="Lê Công Đăng", title="Giám đốc điều hành", department="Ban Giám đốc", password_hash=pw),
        "admin": User(email="admin@thh.vn", full_name="Quản trị Hệ thống", title="Quản trị viên CNTT", department="Công nghệ", password_hash=pw),
    }
    db.add_all(people.values())
    await db.flush()
    db.add_all([
        Membership(user_id=people["minh"].id, organization_id=thh.id, role="staff", is_default=True),
        Membership(user_id=people["lan"].id, organization_id=thh.id, role="lead", is_default=True),
        Membership(user_id=people["dang"].id, organization_id=thh.id, role="ceo", is_default=True),
        Membership(user_id=people["dang"].id, organization_id=ward.id, role="admin"),
        Membership(user_id=people["admin"].id, organization_id=thh.id, role="admin", is_default=True),
    ])

    for org in (thh, ward):
        for key, name, dept, icon, tone, desc, ag, src, review, ex, roles in APPS:
            if org is ward and key not in WARD_APPS:
                continue
            db.add(AppCatalogItem(organization_id=org.id, app_key=key, name=name, department=dept, icon=icon, tone=tone,
                                  description=desc, category=category(key), agent_key=AGENT_MAP[ag], source_label=src,
                                  review_rule=review, example_prompt=ex, allowed_roles=list(roles), enabled=True))
        for k, n, d, desc, prompt, amax, acur, tools in AGENTS:
            if org is ward and k not in ("exec_brief", "tender_docs"):
                continue
            db.add(AgentProfile(organization_id=org.id, agent_key=k, name=n, department=d, description=desc, system_prompt=prompt,
                                autonomy_max=amax, autonomy_current=acur, scope="default", allowed_tools=tools))

    for org, rows in ((thh, THH_CUSTOMERS), (ward, WARD_CUSTOMERS)):
        for code, name, seg, cn, ph, opp, quo, debt, over, vouchers in rows:
            db.add(Customer(organization_id=org.id, customer_code=code, name=name, segment=seg, contact_name=cn, contact_phone=ph,
                            open_opportunities_vnd=opp, active_quotes_vnd=quo, debt_total_vnd=debt, debt_overdue_vnd=over, misa_vouchers=vouchers))
    await db.flush()

    samples = [
        ("BG-0001", "quote", "Báo giá 10 bộ ST-01 cho Trường An Phúc", {"text": "Lập báo giá 10 bộ ST-01, đơn giá 8.500.000 đ", "total_vnd": 85_000_000}, "pending_approval", "minh"),
        ("MH-0001", "purchase", "Đề nghị mua 10 bộ ST-01 (165 triệu)", {"text": "Mua 10 bộ ST-01, ngân sách 165.000.000 đ"}, "pending_approval", "minh"),
        ("DX-0001", "vehicle", "Điều xe khảo sát trường An Linh", {"text": "Khảo sát An Linh 08:30, 4 người"}, "approved", "minh"),
    ]
    for code, key, title, payload, status, who in samples:
        r = ServiceRequest(organization_id=thh.id, request_code=code, app_key=key, title=title, payload=payload, status=status,
                           created_by_id=people[who].id, assigned_role="lead", idempotency_key=f"seed-{code}")
        db.add(r)
        await db.flush()
        decided = status == "approved"
        db.add(ApprovalRecord(organization_id=thh.id, request_id=r.id, version=1, decision="approved" if decided else "pending",
                              comment="Đồng ý." if decided else "", decided_by_id=people["lan"].id if decided else None))
    db.add(AuditLog(organization_id=thh.id, action="seed", resource_type="organization", resource_id=str(thh.id)))
    await db.commit()


# --------------------------------------------------------------- knowledge
ALL = ["staff", "lead", "ceo", "admin"]
MGR = ["lead", "ceo", "admin"]

KB_DOCS = [
    ("thh", "Quy định & Chính sách", "Quy chế công tác phí", "Phòng Nhân sự", "15/12/2026", "org", "internal", ALL, 3, """# Quy chế công tác phí v3.0

## Điều 2 · Phạm vi áp dụng
Áp dụng cho nhân viên kinh doanh đi công tác trong nước theo lịch đã được trưởng phòng phê duyệt.

## Điều 5 · Chi phí lưu trú
Mức thanh toán khách sạn tối đa là 800.000 đồng/đêm cho mỗi nhân viên. Khi quyết toán cần hóa đơn và lịch công tác đã được duyệt.

## Điều 6 · Phụ cấp và di chuyển
Phụ cấp công tác là 300.000 đồng/ngày. Chi phí di chuyển được xem xét riêng theo chứng từ hợp lệ.

## Điều 7 · Hồ sơ tạm ứng
Gửi phiếu tạm ứng ghi rõ thời gian, nơi công tác và dự toán. Trưởng phòng xem xét trước khi chuyển kế toán.
"""),
    ("thh", "Quy định & Chính sách", "Chính sách bán hàng & Phê duyệt báo giá", "Phòng Kinh doanh", "17/12/2026", "dept", "internal", ALL, 2, """# Chính sách bán hàng v2.1

## Mục 1 · Báo giá
Đối chiếu mã hàng, giá, tồn khả dụng từng kho trước khi trình. Nếu thiếu hàng, ghi rõ phần cần kho xác nhận.

## Mục 2 · Duyệt và gửi
Trưởng phòng duyệt phiên bản báo giá trước khi nhân viên gửi. Thay đổi số lượng hay giá bán phải trình lại.
"""),
    ("thh", "Hồ sơ Dự án & Đấu thầu", "Biên bản khảo sát THCS Sao Khuê", "Dự án STEM Sao Khuê", "17/12/2026", "project", "internal", ALL, 1, """# Biên bản khảo sát THCS Sao Khuê

## Mục 1 · Thiết bị có sẵn
Trường đã có máy chiếu và màn chiếu. Cần xác nhận cả hai còn sử dụng được trước khi loại khỏi danh mục mua mới.

## Mục 2 · Đề xuất
Khảo sát vị trí cấp điện, mạng và không gian thực hành. Tách hạng mục chưa xác nhận khỏi báo giá trình duyệt.
"""),
    ("thh", "Quy định & Chính sách", "Bảng khung giá vốn & biên lợi nhuận 2026", "Ban Tài chính", "01/12/2026", "org", "confidential", MGR, 1, """# Bảng khung giá vốn 2026

## Mục 1 · Biên lợi nhuận tối thiểu
Biên lợi nhuận gộp tối thiểu cho thiết bị giáo dục là 18%. Giá vốn bộ robot ST-01 là 6.200.000 đồng.

## Mục 2 · Phạm vi sử dụng
Tài liệu mật, chỉ dành cho Trưởng phòng và Ban Giám đốc.
"""),
    ("tambinh", "Văn bản & Thủ tục hành chính", "Hướng dẫn rà soát hồ sơ STEM Tam Bình", "UBND phường Tam Bình", "18/12/2026", "org", "internal", ALL, 2, """# Hướng dẫn rà soát hồ sơ STEM Tam Bình

## Mục 1 · Hồ sơ khảo sát
Lập danh mục theo từng điểm trường. Xác nhận số phòng, hiện trạng hạ tầng và thiết bị tại từng địa chỉ.

## Mục 2 · Căn cứ cần kiểm tra
Chưa có văn bản gốc để xác minh hiệu lực và nguồn kinh phí. Chuyển chuyên viên phụ trách kiểm tra trước khi trình hồ sơ.
"""),
]


async def seed_knowledge(db: AsyncSession) -> None:
    from .models import Document, KnowledgeCollection
    from .rag import ingest_version

    orgs = {o.slug: o for o in (await db.execute(select(Organization))).scalars()}
    if "thh" not in orgs:
        return
    if (await db.execute(select(KnowledgeCollection.id).where(KnowledgeCollection.organization_id == orgs["thh"].id).limit(1))).first():
        return
    lan = (await db.execute(select(User).where(User.email == "lan@thh.vn"))).scalar_one()
    dang = (await db.execute(select(User).where(User.email == "dang@thh.vn"))).scalar_one()
    cols = {}
    for slug, name in [("thh", "Quy định & Chính sách"), ("thh", "Hồ sơ Dự án & Đấu thầu"), ("thh", "Đào tạo Kinh doanh"), ("tambinh", "Văn bản & Thủ tục hành chính")]:
        c = KnowledgeCollection(organization_id=orgs[slug].id, slug=name.lower().replace(" & ", "-").replace(" ", "-"), name=name, scope="org", allowed_roles=list(ALL))
        db.add(c)
        cols[(slug, name)] = c
    await db.flush()
    for slug, coll, title, issuer, eff, scope, level, roles, ver, body in KB_DOCS:
        owner = dang if slug == "tambinh" else lan
        d = Document(organization_id=orgs[slug].id, collection_id=cols[(slug, coll)].id, title=title, scope=scope, security_level=level,
                     allowed_roles=list(roles), owner_user_id=owner.id, issuer=issuer, effective_date=eff, current_version=ver)
        db.add(d)
        await db.flush()
        await ingest_version(db, d, owner.id, f"{title}.md", body.encode(), "text/markdown")
    await db.commit()


async def seed_sprint5(db: AsyncSession) -> None:
    from .models import Document, ListeningConversation, ListeningMessage, Quote

    orgs = {o.slug: o for o in (await db.execute(select(Organization))).scalars()}
    if "thh" not in orgs:
        return
    thh, ward = orgs["thh"], orgs.get("tambinh")
    minh = (await db.execute(select(User).where(User.email == "minh@thh.vn"))).scalar_one()
    lan = (await db.execute(select(User).where(User.email == "lan@thh.vn"))).scalar_one()
    custs = {c.customer_code: c for c in (await db.execute(select(Customer))).scalars()}

    if not (await db.execute(select(Quote.id).limit(1))).first():
        bg1 = (await db.execute(select(ServiceRequest).where(ServiceRequest.organization_id == thh.id, ServiceRequest.request_code == "BG-0001"))).scalar_one_or_none()
        kh3 = custs.get("KH-0003")
        items1 = [
            {"sku": "ST-01", "name": "Bộ thực hành robot STEM ST-01", "qty": 10, "unit_price_vnd": 7_000_000, "vat_rate": 8,
             "line_subtotal_vnd": 70_000_000, "line_vat_vnd": 5_600_000, "line_total_vnd": 75_600_000},
            {"sku": "ST-TRN", "name": "Gói tập huấn giáo viên tại trường", "qty": 1, "unit_price_vnd": 10_000_000, "vat_rate": 0,
             "line_subtotal_vnd": 10_000_000, "line_vat_vnd": 0, "line_total_vnd": 10_000_000},
        ]
        sched1 = [
            {"batch": "Đợt 1", "date": "28/12/2026", "location": "Cơ sở chính Trường An Phúc", "note": "Giao 10 bộ ST-01 và nghiệm thu"},
            {"batch": "Đợt 2", "date": "05/01/2027", "location": "Phòng STEM Trường An Phúc", "note": "Tập huấn giáo viên vận hành"},
        ]
        if bg1 and kh3:
            bg1.customer_id = kh3.id
            bg1.payload = {"text": "Báo giá 10 bộ ST-01 kèm gói tập huấn giáo viên (đã tách VAT 8% & 0%, giao 2 đợt).",
                           "customer_id": kh3.id, "customer_name": kh3.name, "items": items1, "delivery_schedule": sched1,
                           "subtotal_vnd": 80_000_000, "vat_total_vnd": 5_600_000, "total_vnd": 85_600_000}
            ap1 = (await db.execute(select(ApprovalRecord).where(ApprovalRecord.request_id == bg1.id, ApprovalRecord.version == 1))).scalar_one_or_none()
            if ap1:
                ap1.payload_snapshot = {"title": bg1.title, "payload": bg1.payload}
            kh3.active_quotes_vnd = 85_600_000
            db.add(Quote(organization_id=thh.id, customer_id=kh3.id, request_id=bg1.id, quote_code="BG-0001", title=bg1.title,
                         version=1, status="pending_approval", items_json=items1, delivery_schedule_json=sched1,
                         subtotal_vnd=80_000_000, vat_total_vnd=5_600_000, grand_total_vnd=85_600_000, created_by_id=minh.id))

        kh1 = custs.get("KH-0001")
        if kh1:
            items2 = [
                {"sku": "ST-01", "name": "Bộ thực hành robot STEM ST-01", "qty": 15, "unit_price_vnd": 7_500_000, "vat_rate": 8,
                 "line_subtotal_vnd": 112_500_000, "line_vat_vnd": 9_000_000, "line_total_vnd": 121_500_000},
                {"sku": "ST-ACC", "name": "Bộ cảm biến mở rộng phòng lab", "qty": 5, "unit_price_vnd": 8_000_000, "vat_rate": 10,
                 "line_subtotal_vnd": 40_000_000, "line_vat_vnd": 4_000_000, "line_total_vnd": 44_000_000},
            ]
            sched2 = [
                {"batch": "Đợt 1", "date": "30/12/2026", "location": "THCS Sao Khuê", "note": "Bàn giao 15 bộ ST-01"},
                {"batch": "Đợt 2", "date": "10/01/2027", "location": "THCS Sao Khuê", "note": "Lắp đặt cảm biến mở rộng"},
            ]
            payload2 = {"text": "Báo giá 15 bộ ST-01 và 5 bộ cảm biến mở rộng cho THCS Sao Khuê (giao 2 đợt).",
                        "customer_id": kh1.id, "customer_name": kh1.name, "items": items2, "delivery_schedule": sched2,
                        "subtotal_vnd": 152_500_000, "vat_total_vnd": 13_000_000, "total_vnd": 165_500_000}
            bg2 = ServiceRequest(organization_id=thh.id, request_code="BG-0002", app_key="quote", customer_id=kh1.id,
                                 title="Báo giá thiết bị STEM đợt 1 cho THCS Sao Khuê", payload=payload2, status="approved",
                                 version=1, created_by_id=minh.id, assigned_role="lead", idempotency_key="seed-BG-0002")
            db.add(bg2)
            await db.flush()
            db.add(ApprovalRecord(organization_id=thh.id, request_id=bg2.id, version=1, decision="approved",
                                  comment="Đồng ý đơn giá và lịch giao 2 đợt.", decided_by_id=lan.id,
                                  payload_snapshot={"title": bg2.title, "payload": payload2}))
            kh1.active_quotes_vnd = 165_500_000
            db.add(Quote(organization_id=thh.id, customer_id=kh1.id, request_id=bg2.id, quote_code="BG-0002", title=bg2.title,
                         version=1, status="approved", items_json=items2, delivery_schedule_json=sched2,
                         subtotal_vnd=152_500_000, vat_total_vnd=13_000_000, grand_total_vnd=165_500_000, created_by_id=minh.id))

    if not (await db.execute(select(ListeningConversation.id).limit(1))).first():
        doc_sk = (await db.execute(select(Document).where(Document.organization_id == thh.id,
                                                          Document.title.ilike("%Sao Khuê%")).limit(1))).scalar_one_or_none()
        cit1 = [{"n": 1, "document_id": doc_sk.id, "document_title": doc_sk.title, "version": f"v{doc_sk.current_version}.0",
                 "section_title": "Mục 1 · Thiết bị có sẵn", "location_label": "Mục 1"}] if doc_sk else []
        c1 = ListeningConversation(
            organization_id=thh.id, external_thread_id="zalo-oa-saokhue-01", channel="zalo_oa",
            sender_name="Cô Lê Thu", sender_phone="0903 112 233", customer_id=custs["KH-0001"].id if "KH-0001" in custs else None,
            intent="hoi_gia", status="waiting_approval", ai_paused=False, draft_citations_json=cit1,
            draft_reply=("Dạ chào cô Lê Thu, theo biên bản khảo sát THCS Sao Khuê [1], trường đã có sẵn máy chiếu và màn chiếu "
                         "nên bên em sẽ tách riêng hạng mục này để xác nhận hiện trạng trước khi chốt báo giá 15 bộ ST-01 ạ."),
        )
        c2 = ListeningConversation(
            organization_id=thh.id, external_thread_id="zalo-pers-anphuc-01", channel="zalo_personal",
            sender_name="Bà Phạm Hà", sender_phone="0987 654 321", customer_id=custs["KH-0003"].id if "KH-0003" in custs else None,
            intent="dat_hang", status="waiting_approval", ai_paused=False, draft_citations_json=[],
            draft_reply="Dạ chào chị Phạm Hà, báo giá BG-0001 (10 bộ ST-01 kèm gói tập huấn) đang được Trưởng phòng kiểm tra và sẽ phản hồi chị trong hôm nay ạ.",
        )
        c3 = ListeningConversation(
            organization_id=thh.id, external_thread_id="viber-bacnam-01", channel="viber",
            sender_name="Ông Đỗ Nam", sender_phone="0966 778 899", customer_id=custs["KH-0004"].id if "KH-0004" in custs else None,
            intent="khieu_nai", status="human_handling", ai_paused=True, paused_by_id=lan.id, draft_reply="",
        )
        db.add_all([c1, c2, c3])
        await db.flush()
        db.add_all([
            ListeningMessage(organization_id=thh.id, conversation_id=c1.id, direction="inbound", sender_type="customer",
                             sender_name="Cô Lê Thu", content="Chào em, trường mình cần báo giá bổ sung cho phòng STEM, lưu ý trường đã có máy chiếu rồi nhé."),
            ListeningMessage(organization_id=thh.id, conversation_id=c2.id, direction="inbound", sender_type="customer",
                             sender_name="Bà Phạm Hà", content="Bên em duyệt xong báo giá 10 bộ ST-01 chưa để trường làm thủ tục đặt hàng đợt 1?"),
            ListeningMessage(organization_id=thh.id, conversation_id=c3.id, direction="inbound", sender_type="customer",
                             sender_name="Ông Đỗ Nam", content="Phiếu công nợ MISA-2610-088 bên anh đang đối soát lại, đề nghị trưởng phòng liên hệ trực tiếp."),
            ListeningMessage(organization_id=thh.id, conversation_id=c3.id, direction="outbound", sender_type="staff",
                             sender_name="Trần Phương Lan", content="Dạ em Lan đã tiếp nhận trực tiếp hồ sơ đối soát MISA-2610-088 và sẽ gọi trao đổi với anh trong 15 phút ạ.",
                             delivery_status="sent", created_by_id=lan.id),
        ])
        if ward and "HS-TB-001" in custs:
            c_w = ListeningConversation(
                organization_id=ward.id, external_thread_id="zalo-oa-tambinh-01", channel="zalo_oa",
                sender_name="Cô Nguyễn Hạnh", sender_phone="0901 000 111", customer_id=custs["HS-TB-001"].id,
                intent="ho_tro", status="waiting_approval", ai_paused=False,
                draft_reply="UBND phường Tam Bình đã tiếp nhận đề nghị rà soát hồ sơ điểm trường và đang chuyển chuyên viên phụ trách kiểm tra.",
            )
            db.add(c_w)
            await db.flush()
            db.add(ListeningMessage(organization_id=ward.id, conversation_id=c_w.id, direction="inbound", sender_type="customer",
                                    sender_name="Cô Nguyễn Hạnh", content="Nhờ phường kiểm tra giúp tiến độ hồ sơ khảo sát phòng STEM của trường ạ."))

    await db.commit()
