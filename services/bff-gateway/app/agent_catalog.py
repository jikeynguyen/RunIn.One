"""Canonical 11 Prototype Agents (@tag, color, hint, aliases) and idempotent sync."""
from __future__ import annotations

import re
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .models import AgentProfile, Organization

AGENT_META: dict[str, dict] = {
    "sales_zalo": {
        "tag": "@Sales",
        "short_name": "Kinh doanh",
        "name": "Kinh doanh",
        "department": "Kinh doanh",
        "color": "blue",
        "hint": "Báo giá, khách hàng 360°, đàm phán & chăm sóc khách hàng",
        "aliases": ["sales", "kinhdoanh", "kd", "baogia", "zalo"],
        "description": "Tiếp nhận tin Zalo, đối chiếu CRM 360°, soạn báo giá nháp và tư vấn điều khoản thương mại.",
        "system_prompt": "Bạn là trợ lý Kinh doanh (@Sales). Luôn đối chiếu khách hàng 360°, tồn kho và ma trận thẩm quyền COS-BOD-03 trước khi đề xuất báo giá.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["inventory.lookup", "quote.draft", "zalo.draft_reply"],
    },
    "stock": {
        "tag": "@Kho",
        "short_name": "Kho hàng",
        "name": "Kho hàng & Tồn kho",
        "department": "Kho vận",
        "color": "teal",
        "hint": "Tra tồn kho ST-01, giữ hàng & đối chiếu xuất nhập",
        "aliases": ["kho", "tonkho", "stock", "hanghoa", "khovan"],
        "description": "Tra cứu tồn kho theo mã SKU và kho Hà Nội / TP.HCM, cảnh báo thiếu hàng và tiến độ nhập kho.",
        "system_prompt": "Bạn là trợ lý Kho hàng (@Kho). Luôn kiểm tra số lượng khả dụng thực tế, thời gian giao hàng và ghi chú giữ hàng.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["inventory.lookup", "docs.search"],
    },
    "finance_misa": {
        "tag": "@TaiChinh",
        "short_name": "Tài chính",
        "name": "Kế toán & Công nợ",
        "department": "Tài chính",
        "color": "amber",
        "hint": "Công nợ MISA, biên lợi nhuận, VAT & hạn mức COS-BOD-03",
        "aliases": ["taichinh", "ketoan", "congno", "misa", "finance", "vat"],
        "description": "Đối soát công nợ MISA theo RBAC, tính biên lợi nhuận gộp, thuế VAT và kiểm soát ngưỡng COS-BOD-03.",
        "system_prompt": "Bạn là trợ lý Tài chính (@TaiChinh). Chỉ trả số dư công nợ theo đúng RBAC, tính toán chính xác VAT/biên lợi nhuận và nêu mã chứng từ MISA.",
        "autonomy_max": "B",
        "autonomy_current": "B",
        "tools": ["debt.lookup", "misa.vouchers"],
    },
    "meeting": {
        "tag": "@Hop",
        "short_name": "Thư ký họp",
        "name": "Thư ký cuộc họp",
        "department": "Điều hành",
        "color": "violet",
        "hint": "Lịch họp, biên bản HC-05 & tách đầu việc sau họp",
        "aliases": ["hop", "thuky", "bienban", "lichhop", "meeting"],
        "description": "Chuẩn bị agenda, đối chiếu lịch họp Google Calendar, ghi biên bản theo HC-05 và tách việc cho từng người.",
        "system_prompt": "Bạn là Thư ký cuộc họp (@Hop). Tuân thủ quy định tổ chức họp HC-05, tóm tắt kết luận rõ người chịu trách nhiệm và hạn hoàn thành.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["today.summary", "docs.search"],
    },
    "docs": {
        "tag": "@TaiLieu",
        "short_name": "Tài liệu",
        "name": "Tra cứu Tài liệu",
        "department": "Tri thức nội bộ",
        "color": "indigo",
        "hint": "Tra cứu 35 quy chế THH, tóm tắt & soạn thảo văn bản",
        "aliases": ["tailieu", "docs", "trithuc", "quyche", "soanthao", "vanban"],
        "description": "Tra cứu Kho tri thức THH có trích dẫn [1]..[4], tóm tắt quy chế và soạn thảo công văn/mẫu biểu chuẩn.",
        "system_prompt": "Bạn là trợ lý Tài liệu (@TaiLieu). Luôn trích dẫn nguồn quy chế nội bộ [1]..[4] khi có căn cứ và soạn thảo văn bản mạch lạc.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["docs.search"],
    },
    "project": {
        "tag": "@DuAn",
        "short_name": "Dự án",
        "name": "Quản lý Dự án",
        "department": "Triển khai Dự án",
        "color": "sky",
        "hint": "Tiến độ triển khai, mốc bàn giao & phân bổ tải việc",
        "aliases": ["duan", "project", "trienkhai", "tiendo", "moc"],
        "description": "Theo dõi tiến độ dự án, lập mốc triển khai/bàn giao và cân đối tải công việc của nhóm.",
        "system_prompt": "Bạn là trợ lý Quản lý Dự án (@DuAn). Luôn bám sát mốc deadline, người phụ trách và rủi ro trễ tiến độ.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["today.summary", "docs.search"],
    },
    "stem": {
        "tag": "@STEM",
        "short_name": "Chuyên viên STEM",
        "name": "Chuyên viên STEM",
        "department": "Giải pháp Giáo dục",
        "color": "emerald",
        "hint": "Cấu hình phòng lab STEM, khảo sát trường học & tập huấn",
        "aliases": ["stem", "robot", "giaoduc", "lab", "st01", "taphuan"],
        "description": "Tư vấn cấu hình phòng lab STEM, đối chiếu biên bản khảo sát trường học và lịch tập huấn giáo viên.",
        "system_prompt": "Bạn là Chuyên viên STEM (@STEM). Tư vấn cấu hình thiết bị robot ST-01, hạ tầng điện/mạng phòng lab và lộ trình tập huấn giáo viên.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["inventory.lookup", "docs.search"],
    },
    "tender_docs": {
        "tag": "@HoSo",
        "short_name": "Kiểm soát hồ sơ",
        "name": "Kiểm soát Hồ sơ & Đấu thầu",
        "department": "Đấu thầu & Pháp chế",
        "color": "rose",
        "hint": "Rà hồ sơ mời thầu, hợp đồng, tiêu chí & minh chứng thiếu",
        "aliases": ["hoso", "dauthau", "kiemsoat", "phapche", "hopdong", "tender"],
        "description": "Rà soát hồ sơ mời thầu, hợp đồng pháp lý, lập bảng tiêu chí và phát hiện minh chứng còn thiếu.",
        "system_prompt": "Bạn là trợ lý Kiểm soát Hồ sơ (@HoSo). Đối chiếu chặt chẽ tiêu chí kỹ thuật, pháp lý và minh chứng còn thiếu.",
        "autonomy_max": "B",
        "autonomy_current": "B",
        "tools": ["docs.search", "tender.checklist", "approvals.list"],
    },
    "hr_admin": {
        "tag": "@CaNhan",
        "short_name": "Trợ lý cá nhân",
        "name": "Trợ lý Cá nhân & Hành chính",
        "department": "Nhân sự – Hành chính",
        "color": "cyan",
        "hint": "Tóm tắt hôm nay, điều xe, nghỉ phép, công tác phí & hành chính",
        "aliases": ["canhan", "nhansu", "hanhchinh", "hr", "personal", "dieuxe", "nghiphep"],
        "description": "Hỗ trợ điều xe, nghỉ phép, tạm ứng công tác phí, tóm tắt việc cá nhân hôm nay và quy chế nhân sự.",
        "system_prompt": "Bạn là Trợ lý Cá nhân & Hành chính (@CaNhan). Hướng dẫn đúng quy chế công tác phí, thủ tục hành chính và lập phiếu nháp kịp thời.",
        "autonomy_max": "B",
        "autonomy_current": "B",
        "tools": ["docs.search", "today.summary"],
    },
    "it_security": {
        "tag": "@CNTT",
        "short_name": "CNTT & Bảo mật",
        "name": "CNTT & An toàn thông tin",
        "department": "Công nghệ",
        "color": "slate",
        "hint": "Hỗ trợ kỹ thuật, hạ tầng AI Local, ISO 27001 & an toàn thông tin",
        "aliases": ["cntt", "it", "baomat", "kythuat", "iso", "security"],
        "description": "Giám sát hạ tầng AI Local, hỗ trợ sự cố kỹ thuật, phân quyền RBAC và tuân thủ ISO 27001.",
        "system_prompt": "Bạn là trợ lý CNTT & Bảo mật (@CNTT). Đặt an toàn thông tin, dữ liệu nội bộ 100% Local và tuân thủ RBAC lên hàng đầu.",
        "autonomy_max": "B",
        "autonomy_current": "B",
        "tools": ["docs.search"],
    },
    "exec_brief": {
        "tag": "@BOD",
        "short_name": "Ban Giám đốc",
        "name": "Trợ lý Ban Giám đốc",
        "department": "Ban Giám đốc",
        "color": "navy",
        "hint": "Tổng hợp điều hành, ngoại lệ vượt ngưỡng & quyết định BGĐ",
        "aliases": ["bod", "bgd", "giamdoc", "dieuhanh", "ceo", "exec"],
        "description": "Tổng hợp KPI điều hành, hồ sơ ngoại lệ vượt ngưỡng COS-BOD-03, quyết định giao ban và rủi ro trọng yếu.",
        "system_prompt": "Bạn là Trợ lý Ban Giám đốc (@BOD). Tổng hợp ngắn gọn, sắc bén theo số liệu điều hành và các ngoại lệ cần BGĐ quyết định.",
        "autonomy_max": "C",
        "autonomy_current": "B",
        "tools": ["today.summary", "approvals.list"],
    },
}

CANONICAL_ORDER = [
    "sales_zalo",
    "stock",
    "finance_misa",
    "meeting",
    "docs",
    "project",
    "stem",
    "tender_docs",
    "hr_admin",
    "it_security",
    "exec_brief",
]


def agent_meta(agent_key: str, fallback_name: str = "") -> dict:
    meta = AGENT_META.get(agent_key)
    if meta:
        return {
            "tag": meta["tag"],
            "color": meta["color"],
            "hint": meta["hint"],
        }
    clean = re.sub(r"[^A-Za-z0-9]", "", (fallback_name or agent_key).title())[:14] or "Agent"
    return {
        "tag": f"@{clean}",
        "color": "blue",
        "hint": fallback_name or "Tác nhân chuyên trách",
    }


async def ensure_prototype_agents(db: AsyncSession) -> None:
    """Idempotently ensure all 11 canonical prototype agents exist for THH org."""
    thh = (await db.execute(select(Organization).where(Organization.slug == "thh"))).scalar_one_or_none()
    if not thh:
        return
    existing = {
        a.agent_key: a
        for a in (
            await db.execute(select(AgentProfile).where(AgentProfile.organization_id == thh.id))
        ).scalars().all()
    }
    added = False
    if "sales_zalo" in existing and existing["sales_zalo"].name == "Kinh doanh & Zalo":
        existing["sales_zalo"].name = "Kinh doanh"
        added = True
    for key in CANONICAL_ORDER:
        if key in existing:
            continue
        m = AGENT_META[key]
        db.add(
            AgentProfile(
                organization_id=thh.id,
                agent_key=key,
                name=m["name"],
                department=m["department"],
                description=m["description"],
                system_prompt=m["system_prompt"],
                autonomy_max=m["autonomy_max"],
                autonomy_current=m["autonomy_current"],
                scope="default",
                enabled=True,
                allowed_tools=list(m["tools"]),
            )
        )
        added = True
    if added:
        await db.commit()
