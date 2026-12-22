"""Idempotent Enterprise Governance Pack seed using real .doc/.xls/.pdf SOP documents."""

from datetime import datetime, timezone
import logging
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .models import (
    AgentProfile, AgentSkill, AutomationRoutine, AutomationWorkflow,
    Document, KnowledgeCollection, LearningModule, Organization, User, WatchNotice,
)
from .rag import ingest_version

log = logging.getLogger(__name__)
ALL_ROLES = ["staff", "lead", "ceo", "admin"]
MGR_ROLES = ["lead", "ceo", "admin"]

COLLECTIONS = [
    ("jd-to-chuc", "Cơ cấu Tổ chức & Mô tả Công việc (JD)", "Chức năng nhiệm vụ phòng ban và mô tả công việc các vị trí."),
    ("hanh-chinh-hc", "Hành chính & Biểu mẫu (HC)", "Quy định và biểu mẫu điều xe, công tác phí, tài sản, cuộc họp."),
    ("nhan-su-ns", "Nhân sự, Nội quy & Đào tạo (NS)", "Nội quy lao động, quy trình đào tạo và quy chế trả lương."),
    ("tai-chinh-tc", "Tài chính, Kế toán & Kiểm soát (TC)", "Quy trình mua hàng, thanh toán, tạm ứng, chứng từ và công nợ."),
    ("kinh-doanh-kd", "Kinh doanh, Bán hàng & KPI (KD)", "Quy trình bán hàng SREP và bộ chỉ số KPI đội ngũ kinh doanh."),
    ("cntt-bao-mat-it", "CNTT, ISO & An toàn Thông tin (IT)", "Chính sách bảo mật hệ thống, mật khẩu và an toàn thông tin."),
]

# (filename, collection_slug, title, issuer, security_level)
ENTERPRISE_DOCS = [
    ("jd_phong_ban_hang.doc", "jd-to-chuc", "Chức năng nhiệm vụ & Sơ đồ tổ chức Phòng Bán hàng", "Ban Giám đốc", "internal"),
    ("jd_truong_phong_tchc.doc", "jd-to-chuc", "Mô tả công việc Trưởng phòng Tổ chức Hành chính", "Phòng Hành chính – Nhân sự", "internal"),
    ("jd_giam_doc_tai_chinh.doc", "jd-to-chuc", "Mô tả công việc Giám đốc Tài chính", "Ban Giám đốc", "internal"),
    ("jd_phap_che.doc", "jd-to-chuc", "Mô tả công việc Nhân viên Pháp chế", "Phòng Hành chính – Nhân sự", "internal"),
    ("jd_truong_phong_it.doc", "jd-to-chuc", "Mô tả công việc Trưởng phòng Công nghệ Thông tin", "Phòng CNTT & Bảo mật", "internal"),
    ("jd_thu_kho.doc", "jd-to-chuc", "Mô tả công việc Nhân viên Thủ kho", "Phòng Kho vận", "internal"),
    ("hc13_quy_dinh_su_dung_xe.doc", "hanh-chinh-hc", "Quy định quản lý và sử dụng xe ô tô (HC-13)", "Phòng Hành chính – Nhân sự", "internal"),
    ("hc13_bm01_de_nghi_xe.doc", "hanh-chinh-hc", "Biểu mẫu HC-13-BM01: Giấy đề nghị sử dụng xe", "Phòng Hành chính – Nhân sự", "internal"),
    ("hc12_quy_dinh_cong_tac_phi.doc", "hanh-chinh-hc", "Quy định chế độ công tác và công tác phí (HC-12)", "Phòng Hành chính – Nhân sự", "internal"),
    ("hc19_quy_dinh_quan_ly_tai_san.doc", "hanh-chinh-hc", "Quy định quản lý tài sản và trang thiết bị (HC-19)", "Phòng Hành chính – Nhân sự", "internal"),
    ("hc19_ma_thiet_bi.xls", "hanh-chinh-hc", "Danh mục mã hóa thiết bị tài sản nội bộ (HC-19)", "Phòng Hành chính – Nhân sự", "internal"),
    ("hc05_quy_dinh_cuoc_hop.doc", "hanh-chinh-hc", "Quy định tổ chức và quản lý cuộc họp (HC-05)", "Phòng Hành chính – Nhân sự", "internal"),
    ("ns_noi_quy_lao_dong.doc", "nhan-su-ns", "Nội quy lao động Công ty", "Phòng Hành chính – Nhân sự", "internal"),
    ("ns_bmdt00_quy_trinh_dao_tao.doc", "nhan-su-ns", "Quy trình đào tạo nhân sự (BMDT-00)", "Phòng Hành chính – Nhân sự", "internal"),
    ("ns_quy_dinh_tinh_luong.doc", "nhan-su-ns", "Quy định tính và trả lương (Nhân sự)", "Phòng Hành chính – Nhân sự", "sensitive"),
    ("tc02_mua_hang_nhap_kho_thanh_toan.doc", "tai-chinh-tc", "Quy trình mua hàng, nhập kho và thanh toán người bán (TC-02)", "Phòng Tài chính – Kế toán", "internal"),
    ("tc15_quy_che_chi_tieu_noi_bo.doc", "tai-chinh-tc", "Quy chế chi tiêu nội bộ (TC-15)", "Phòng Tài chính – Kế toán", "sensitive"),
    ("tc18_tam_ung_duyet_chi_iso.doc", "tai-chinh-tc", "Quy trình lập kế hoạch chi phí, tạm ứng và duyệt chi ISO (TC-18)", "Phòng Tài chính – Kế toán", "internal"),
    ("tc20_chung_tu_thanh_toan.doc", "tai-chinh-tc", "Quy định về chứng từ thanh toán và xuất hóa đơn (TC-20)", "Phòng Tài chính – Kế toán", "internal"),
    ("tc08_ke_toan_phai_thu_kh.doc", "tai-chinh-tc", "Quy trình kế toán phải thu khách hàng (TC-08)", "Phòng Tài chính – Kế toán", "sensitive"),
    ("kd01_quy_trinh_ban_hang_srep.doc", "kinh-doanh-kd", "Quy trình bán hàng của Đại diện bán hàng SREP (KD-01)", "Phòng Kinh doanh", "internal"),
    ("kd_kpi01_nhan_vien_ban_hang.doc", "kinh-doanh-kd", "Bộ chỉ số KPI nhân viên bán hàng (BMKD-KPI-01)", "Phòng Kinh doanh", "internal"),
    ("it_security_policy.pdf", "cntt-bao-mat-it", "Chính sách An toàn Thông tin (IT Security Policy)", "Phòng CNTT & Bảo mật", "internal"),
    ("it_passwords_policy.pdf", "cntt-bao-mat-it", "Chính sách Quản lý Mật khẩu (Password Policy)", "Phòng CNTT & Bảo mật", "internal"),
]


def _mime_for(name: str) -> str:
    low = name.lower()
    if low.endswith(".pdf"):
        return "application/pdf"
    if low.endswith(".xls"):
        return "application/vnd.ms-excel"
    return "application/msword"


async def seed_enterprise_pack(db: AsyncSession) -> None:
    thh = (await db.execute(select(Organization).where(Organization.slug == "thh"))).scalar_one_or_none()
    if not thh:
        return
    cfg = dict(thh.settings_json or {})
    if cfg.get("enterprise_pack_version") == "v1":
        return

    owner = (await db.execute(select(User).where(User.email == "admin@thh.vn"))).scalar_one_or_none()
    if not owner:
        return

    # 1. Collections
    existing_colls = {
        c.slug: c
        for c in (await db.execute(select(KnowledgeCollection).where(KnowledgeCollection.organization_id == thh.id))).scalars()
    }
    for slug, name, desc in COLLECTIONS:
        if slug not in existing_colls:
            c = KnowledgeCollection(
                organization_id=thh.id, slug=slug, name=name, description=desc,
                scope="org", allowed_roles=list(ALL_ROLES),
            )
            db.add(c)
            await db.flush()
            existing_colls[slug] = c

    # 2. Ingest curated legacy .doc / .xls / .pdf enterprise docs
    existing_titles = set(
        (await db.execute(select(Document.title).where(Document.organization_id == thh.id))).scalars().all()
    )
    docs_dir = Path(__file__).resolve().parent.parent / "enterprise_docs"
    ingested_ids: dict[str, int] = {}
    if docs_dir.is_dir():
        for fname, cslug, title, issuer, level in ENTERPRISE_DOCS:
            fpath = docs_dir / fname
            if not fpath.is_file() or title in existing_titles:
                continue
            roles = list(MGR_ROLES if level in ("sensitive", "confidential") else ALL_ROLES)
            doc = Document(
                organization_id=thh.id,
                collection_id=existing_colls[cslug].id,
                title=title,
                filename=fname,
                scope="org",
                security_level=level,
                allowed_roles=roles,
                owner_user_id=owner.id,
                issuer=issuer,
                effective_date="2026",
                current_version=1,
            )
            db.add(doc)
            await db.flush()
            try:
                await ingest_version(db, doc, owner.id, fname, fpath.read_bytes(), _mime_for(fname))
                ingested_ids[fname] = doc.id
                existing_titles.add(title)
            except Exception as e:
                log.warning("Enterprise pack skip %s: %s", fname, e)
                await db.delete(doc)
                await db.flush()

    # 3. Specialist Agents grounded in enterprise JDs & SOPs
    existing_agents = set(
        (await db.execute(select(AgentProfile.agent_key).where(AgentProfile.organization_id == thh.id))).scalars().all()
    )
    new_agents = [
        ("hr_admin", "Hành chính – Nhân sự & Nội quy", "Hành chính – Nhân sự",
         "Hướng dẫn Nội quy lao động, đào tạo BMDT-00, điều xe HC-13, công tác phí HC-12 và tài sản HC-19.",
         "Bạn là trợ lý Hành chính – Nhân sự. Trả lời dựa trên Nội quy lao động, Quy trình đào tạo BMDT-00, Quy định điều xe HC-13, Công tác phí HC-12 và Quản lý tài sản HC-19 trong Kho tri thức; luôn nêu tên văn bản trích dẫn.",
         "C", "B", ["docs.search", "hr.policies", "admin.forms"]),
        ("it_security", "CNTT, ISO & An toàn Thông tin", "Công nghệ",
         "Giải đáp Chính sách An toàn Thông tin, Mật khẩu và hỗ trợ sự cố CNTT nội bộ.",
         "Bạn là trợ lý CNTT & An toàn Thông tin. Luôn đối chiếu Chính sách An toàn Thông tin (IT Security Policy) và Chính sách Mật khẩu (Password Policy) khi hướng dẫn nhân sự.",
         "B", "A", ["docs.search", "it.security_check"]),
    ]
    for k, n, d, desc, prompt, amax, acur, tools in new_agents:
        if k not in existing_agents:
            db.add(AgentProfile(
                organization_id=thh.id, agent_key=k, name=n, department=d, description=desc,
                system_prompt=prompt, autonomy_max=amax, autonomy_current=acur, scope="default", allowed_tools=tools,
            ))

    # 4. SOP Workflows
    now = datetime.now(timezone.utc)
    existing_wf = set(
        (await db.execute(select(AutomationWorkflow.name).where(AutomationWorkflow.organization_id == thh.id))).scalars().all()
    )
    workflows = [
        ("Quy trình Mua hàng → Nhập kho → Thanh toán NCC (TC-02)", "Khi có đề nghị mua sắm được duyệt",
         ["Lập Đề nghị mua hàng", "Đối chiếu báo giá & HĐ", "Nhập kho Thủ kho", "Kiểm tra hóa đơn TC-20", "Kế toán trưởng duyệt chi"], True, "finance_misa"),
        ("Quy trình Điều động & Xác nhận xe ô tô (HC-13)", "Khi nhân sự gửi HC-13-BM01",
         ["Nhận HC-13-BM01", "Kiểm tra lịch xe", "Tổ trưởng lái xe điều xe (BM02)", "Xác nhận hoàn tất (BM03)", "Quyết toán chi phí (BM06)"], True, "hr_admin"),
        ("Quy trình Đối chiếu chứng từ & Xuất hóa đơn (TC-20)", "Khi có yêu cầu xuất hóa đơn từ Kinh doanh",
         ["Lập phiếu yêu cầu xuất HĐ", "Đối chiếu HĐKT/ĐĐH", "Xử lý ngoại lệ (nếu lệch)", "Phát hành & lưu sổ kế toán"], True, "finance_misa"),
        ("Quy trình Đề xuất & Phê duyệt Đào tạo nhân sự (BMDT-00)", "Đầu quý hoặc có nhu cầu đột xuất",
         ["Lập BMDT-01 Nhu cầu đào tạo", "Tổng hợp BMDT-02", "HCNS thẩm định ngân sách", "Ban Giám đốc phê duyệt"], True, "hr_admin"),
    ]
    for name, trig, steps, req_app, ag in workflows:
        if name not in existing_wf:
            db.add(AutomationWorkflow(
                organization_id=thh.id, name=name, trigger_label=trig, steps_json=steps,
                requires_approval=req_app, agent_key=ag, enabled=True, run_count=3, last_run_at=now,
            ))

    # 5. Governance Routines
    existing_rt = set(
        (await db.execute(select(AutomationRoutine.name).where(AutomationRoutine.organization_id == thh.id))).scalars().all()
    )
    routines = [
        ("Tổng hợp KPI bán hàng & CSKH hàng tuần (BMKD-KPI-01)", "Thứ Sáu · 16:30", "sales_zalo",
         "Đối chiếu tỷ lệ phản hồi khách hàng, doanh số mở và báo giá chờ duyệt theo BMKD-KPI-01."),
        ("Đối soát tạm ứng, chứng từ thanh toán & công nợ cuối tuần (TC-18/20)", "Thứ Sáu · 17:00", "finance_misa",
         "Rà soát hồ sơ tạm ứng quá hạn hoàn ứng (TC-18) và chứng từ thanh toán còn thiếu (TC-20)."),
    ]
    for name, sched, ag, prompt in routines:
        if name not in existing_rt:
            db.add(AutomationRoutine(
                organization_id=thh.id, name=name, schedule_label=sched, agent_key=ag,
                prompt=prompt, enabled=True, last_run_at=now, last_status="completed",
            ))

    # 6. Agent Skills
    existing_sk = set(
        (await db.execute(select(AgentSkill.skill_key).where(AgentSkill.organization_id == thh.id))).scalars().all()
    )
    skills = [
        ("legacy_doc_ingest", "Đọc trực tiếp Office cũ (.doc/.xls/.ppt/.rtf) & OCR PDF", "Tri thức",
         "Tự động đọc hồ sơ Word/Excel/PowerPoint đời cũ của doanh nghiệp không cần chuyển đổi thủ công.", "Chỉ đọc · Tự động", False),
        ("sop_compliance_check", "Đối chiếu Quy trình & Biểu mẫu chuẩn ISO/HC/TC", "Kiểm soát",
         "Kiểm tra hồ sơ đề nghị, chứng từ thanh toán và biểu mẫu theo đúng quy định HC/TC hiện hành.", "Chỉ đọc · RBAC", False),
        ("personal_channels_mcp", "Tra cứu trực tiếp Gmail, Google Calendar & Telegram cá nhân", "Kết nối",
         "Đọc email, lịch họp và tin nhắn Telegram cá nhân đã liên kết theo đúng quyền riêng tư từng user.", "Chỉ đọc · Riêng tư", False),
    ]
    for skey, name, cat, desc, scope_lbl, req_app in skills:
        if skey not in existing_sk:
            db.add(AgentSkill(
                organization_id=thh.id, skill_key=skey, name=name, category=cat,
                description=desc, tool_scope=scope_lbl, requires_approval=req_app, enabled=True,
            ))

    # 7. WatchNotices & LearningModules grounded in real docs
    existing_wn = set(
        (await db.execute(select(WatchNotice.code).where(WatchNotice.organization_id == thh.id))).scalars().all()
    )
    notices = [
        ("HC-13-2026", "Chuẩn hóa quy trình điều động & thanh toán xe công tác (HC-13)", "Phòng Hành chính – Nhân sự", "Hành chính",
         "Áp dụng bộ biểu mẫu HC-13-BM01/02/03/06 cho toàn bộ chuyến công tác có sử dụng xe công ty.", "hc13_quy_dinh_su_dung_xe.doc"),
        ("TC-20-2026", "Quy định đối chiếu Hợp đồng & Chứng từ trước khi xuất hóa đơn (TC-20)", "Phòng Tài chính – Kế toán", "Tài chính",
         "Nhân viên theo dõi HĐKT phải đối chiếu đủ điều khoản trước khi Kế toán xuất hóa đơn.", "tc20_chung_tu_thanh_toan.doc"),
        ("IT-SEC-2026", "Tuân thủ Chính sách An toàn Thông tin & Mật khẩu nội bộ", "Phòng CNTT & Bảo mật", "Bảo mật",
         "Yêu cầu không chia sẻ mật khẩu/OTP và tuân thủ quy định truy cập từ xa của công ty.", "it_security_policy.pdf"),
    ]
    for code, title, issuer, cat, summary, fname in notices:
        if code not in existing_wn:
            db.add(WatchNotice(
                organization_id=thh.id, code=code, title=title, issuer=issuer, category=cat,
                effective_date="2026", impact_summary=summary, status="new", document_id=ingested_ids.get(fname),
            ))

    existing_lm = set(
        (await db.execute(select(LearningModule.title).where(LearningModule.organization_id == thh.id))).scalars().all()
    )
    modules = [
        ("Nội quy lao động & Quy trình đào tạo (BMDT-00)", "Phòng Hành chính – Nhân sự", 5,
         "Nắm vững giờ làm việc, kỷ luật lao động và quy trình đề xuất đào tạo tại doanh nghiệp.",
         ingested_ids.get("ns_noi_quy_lao_dong.doc"),
         [
             {"q": "Theo Quy trình đào tạo BMDT-00, biểu mẫu nào dùng để xác định nhu cầu đào tạo của bộ phận?",
              "options": ["BMDT-01", "HC-13-BM01", "TC-20"], "answer": 0},
             {"q": "Khi cần điều xe công tác theo HC-13, nhân sự gửi biểu mẫu nào trước?",
              "options": ["Giấy đề nghị sử dụng xe (HC-13-BM01)", "Không cần biểu mẫu", "Chỉ nhắn miệng"], "answer": 0},
         ]),
        ("Chính sách An toàn Thông tin & Chứng từ Thanh toán (TC-20)", "Phòng CNTT & Kế toán", 5,
         "Nguyên tắc bảo mật mật khẩu hệ thống và đối chiếu chứng từ hợp lệ khi thanh toán.",
         ingested_ids.get("it_security_policy.pdf"),
         [
             {"q": "Theo Quy định chứng từ thanh toán TC-20, nếu đối chiếu yêu cầu xuất hóa đơn không khớp HĐKT thì xử lý thế nào?",
              "options": ["Xuất hóa đơn ngay", "Chuyển xin ý kiến xem xét giải quyết trước khi xuất", "Tự sửa số liệu"], "answer": 1},
             {"q": "Theo Chính sách Mật khẩu, nhân viên có được dùng chung tài khoản cá nhân với người khác không?",
              "options": ["Được nếu cùng phòng", "Tuyệt đối không chia sẻ tài khoản và mật khẩu", "Chỉ chia sẻ qua chat"], "answer": 1},
         ]),
    ]
    for title, issuer, dur, summary, did, quiz in modules:
        if title not in existing_lm:
            db.add(LearningModule(
                organization_id=thh.id, document_id=did, title=title, issuer=issuer,
                duration_min=dur, summary=summary, quiz_json=quiz,
            ))

    cfg["enterprise_pack_version"] = "v1"
    thh.settings_json = cfg
    await db.commit()
