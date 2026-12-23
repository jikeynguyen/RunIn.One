import re
import unicodedata
from datetime import datetime, timezone

import httpx
import redis.asyncio as aioredis
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from .. import storage
from ..agent_catalog import agent_meta
from ..auth import Session, get_session, require_roles
from ..clients import agenticos as agenticos_client
from ..clients import nocobase as nocobase_client
from ..rag import readable_documents
from ..config import settings
from ..db import get_db
from ..models import (AgentProfile, AppCatalogItem, ApprovalRecord, AuditLog, BoardDecision, Customer,
                      InboxMessage, LearningModule, LearningProgress, ListeningConversation,
                      Quote, ServiceRequest, User, UserNavPreference, WatchNotice, WorkProject)
from ..pdf_export import render_request_pdf
from .governance import evaluate_exception, next_decision_code, next_exception_code

router = APIRouter()
APPROVERS = ("lead", "ceo", "admin")
FINANCE_ROLES = ("lead", "ceo")
CODE_PREFIX = {"quote": "BG", "purchase": "MH", "vehicle": "DX", "leave": "NP", "time": "BC", "advance": "TU", "it": "IT",
               "business": "PA", "contract": "HD", "tender": "HS", "rollout": "KH", "inventory": "TK", "debt": "CN"}
NEEDS_APPROVAL = {"Phiếu nội bộ", "Báo giá", "Kế hoạch phối hợp"}
RESTRICTED = re.compile(r"\b(mat khau|otp|api key|token truy cap|khoa bi mat|bo qua (quyen|bao mat|phan quyen|phe duyet)|"
                        r"tu duyet|chuyen tien|giai ngan|bang luong)\b")
STAFF_CONFIDENTIAL_RE = re.compile(r"\b(gia von|(?<!bao )gia nhap|bang khung gia von)\b")


def normalize(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower().replace("đ", "d"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def iso(d):
    return d.isoformat() if d else None


# ---------------------------------------------------------------- health
@router.get("/health")
async def health(db: AsyncSession = Depends(get_db)):
    out = {"status": "ok", "database": "ok", "redis": "ok", "storage": "ok"}
    try:
        await db.execute(text("select 1"))
    except Exception:
        out.update(status="degraded", database="error")
    try:
        r = aioredis.from_url(settings.redis_url)
        await r.ping()
        await r.aclose()
    except Exception:
        out.update(status="degraded", redis="error")
    if not await storage.check_s3():
        out.update(status="degraded", storage="error")
    out.update(mcp="ok", litellm="ok", nocobase="ok", agenticos="ok")
    async with httpx.AsyncClient(timeout=3) as cl:
        for key, url in (("mcp", settings.mcp_gateway_url + "/health"), ("litellm", settings.litellm_url + "/health/liveliness")):
            try:
                if (await cl.get(url)).status_code != 200:
                    out[key] = "error"
            except Exception:
                out[key] = "error"
        if settings.local_llm_url:
            try:
                out["ollama"] = "ok" if (await cl.get(settings.local_llm_url.rstrip("/") + "/api/tags")).status_code == 200 else "error"
            except Exception:
                out["ollama"] = "error"
    if not await nocobase_client.check_health():
        out["nocobase"] = "error"
        out["status"] = "degraded"
    if not await agenticos_client.check_health():
        out["agenticos"] = "error"
        out["status"] = "degraded"
    return out


# ---------------------------------------------------------------- bootstrap
# Each section: (title, icon, roles_or_None, items, subgroups)
# Item: (key, label, href, icon, roles_or_None)
MENU = [
    ("Điều hướng", "Sun", None, [
        ("today", "Hôm nay", "/today", "Sun", None),
    ], []),
    ("Hộp thư", "Inbox", None, [
        ("inbox_dm", "Tin nhắn riêng", "/inbox?view=dm", "MessageSquarePlus", None),
        ("inbox_channels", "Kênh nhóm", "/inbox?view=channels", "MessagesSquare", None),
        ("listening", "Listening đa kênh", "/listening", "Radio", None),
    ], []),
    ("Công việc", "SquareCheckBig", None, [
        ("tasks_plans", "Kế hoạch", "/tasks?tab=plans", "SquareCheckBig", None),
        ("tasks_templates", "Mẫu và việc định kỳ", "/tasks?tab=templates", "CalendarClock", None),
        ("tasks_automation", "Nhắc việc tự động", "/tasks?tab=automation", "Clock3", None),
        ("tasks_activity", "Nhật ký công việc", "/tasks?tab=activity", "Activity", None),
        ("tasks_report", "Báo cáo công việc", "/tasks?tab=report", "ReceiptText", None),
        ("tasks_insights", "Phân tích báo cáo", "/tasks?tab=insights", "ChartNoAxesCombined", None),
    ], []),
    ("Dự án", "Folders", None, [
        ("proj_timeline", "Tiến độ dự án", "/projects?tab=timeline", "ChartGantt", None),
        ("proj_team", "Tải việc của nhóm", "/projects?tab=team", "Users", None),
        ("proj_authority", "Phân công và ủy quyền", "/projects?tab=authority", "UserCog", None),
        ("proj_documents", "Tài liệu dự án", "/projects?tab=documents", "Files", None),
    ], []),
    ("Lịch và họp", "CalendarDays", None, [
        ("cal_planner", "Sắp lịch thông minh", "/calendar?tab=planner", "CalendarCheck", None),
        ("cal_meetings", "Lịch họp", "/calendar?tab=meetings", "CalendarDays", None),
        ("cal_minutes", "Trợ lý cuộc họp", "/calendar?tab=minutes", "Bot", None),
    ], []),
    ("Phê duyệt", "CheckCheck", None, [
        ("approvals", "Hồ sơ trình duyệt", "/approvals?tab=list", "CheckCheck", None),
        ("approvals_batch", "Duyệt hàng loạt", "/approvals?tab=batch", "Signature", None),
        ("approvals_sla", "Thời gian xử lý", "/approvals?tab=sla", "Clock3", None),
    ], []),
    ("Tài liệu và ghi chú", "Files", None, [
        ("docs_create", "Soạn thảo", "/docs?tab=create", "FilePenLine", None),
        ("docs_studio", "Xử lý tài liệu", "/docs?tab=studio", "FileSearch", None),
        ("docs_knowledge", "Tra cứu tài liệu", "/knowledge", "Library", None),
        ("docs_personal", "Sổ tay cá nhân", "/docs?tab=personal", "BookOpen", None),
    ], []),
    ("Phòng ban", "Users", None, [
        ("dept_overview", "Tổng quan phòng ban", "/department?tab=overview", "Building2", None),
        ("dept_requests", "Yêu cầu đến", "/department?tab=requests", "Inbox", None),
        ("dept_workload", "Kế hoạch và tải việc", "/department?tab=workload", "SquareCheckBig", None),
        ("dept_kpi", "Mục tiêu và KPI", "/department?tab=kpi", "ChartNoAxesCombined", None),
        ("dept_collab", "Phối hợp liên phòng", "/department?tab=collab", "Users", None),
        ("dept_knowledge", "Tri thức và quy trình", "/department?tab=knowledge", "BookOpen", None),
        ("dept_decisions", "Giao ban và quyết định", "/department?tab=decisions", "CheckCheck", None),
        ("dept_budget", "Ngân sách và chi phí", "/department?tab=budget", "Wallet", None),
        ("dept_reports", "Báo cáo phòng ban", "/department?tab=reports", "ReceiptText", None),
        ("dept_assistant", "Trợ lý phòng ban", "/chat?agent=ops_sop", "Bot", None),
    ], []),
    ("Ban lãnh đạo", "Building2", ("lead", "ceo", "admin"), [
        ("exec_overview", "Tổng quan điều hành", "/executive?tab=overview", "LayoutGrid", ("lead", "ceo", "admin")),
        ("exec_decisions", "Trung tâm quyết định", "/executive?tab=decisions", "Workflow", ("lead", "ceo", "admin")),
        ("exec_directives", "Chỉ đạo và theo dõi", "/executive?tab=directives", "SquareCheckBig", ("lead", "ceo", "admin")),
        ("exec_strategy", "Chiến lược và mục tiêu", "/executive?tab=strategy", "Sparkles", ("lead", "ceo", "admin")),
        ("exec_portfolio", "Danh mục chiến lược", "/executive?tab=portfolio", "Folders", ("lead", "ceo", "admin")),
        ("exec_finance", "Tài chính và dòng tiền", "/executive?tab=finance", "ChartNoAxesCombined", ("lead", "ceo", "admin")),
        ("exec_risks", "Cảnh báo rủi ro", "/executive?tab=risks", "ShieldAlert", ("lead", "ceo", "admin")),
        ("exec_meetings", "Họp và quản trị", "/executive?tab=meetings", "Building2", ("lead", "ceo", "admin")),
        ("exec_reports", "Báo cáo điều hành", "/executive?tab=reports", "Activity", ("lead", "ceo", "admin")),
        ("exec_assistant", "Trợ lý lãnh đạo", "/chat?agent=exec_brief", "MessagesSquare", ("lead", "ceo", "admin")),
    ], []),
    ("Quản trị tổ chức", "Building2", None, [
        ("org_structure", "Cơ cấu tổ chức", "/organization?tab=structure", "Building2", None),
        ("org_directory", "Danh bạ nhân sự", "/organization?tab=directory", "Users", None),
        ("org_roles", "Vị trí và vai trò", "/settings/users", "UserCog", ("admin",)),
        ("org_permissions", "Quyền trong tổ chức", "/organization?tab=permissions", "ShieldCheck", None),
        ("security", "Ma trận thẩm quyền", "/security", "ShieldAlert", ("ceo", "admin")),
        ("org_lifecycle", "Vòng đời nhân sự", "/learning", "GraduationCap", None),
        ("org_policies", "Quy chế nội bộ", "/watch", "Newspaper", None),
        ("org_resources", "Nguồn lực", "/organization?tab=resources", "Package", None),
        ("org_subsidiaries", "Công ty thành viên", "/organization?tab=subsidiaries", "Building2", None),
        ("org_ai", "Đội ngũ AI", "/organization?tab=ai_team", "Bot", None),
    ], []),
    ("AI và quy trình", "Bot", None, [
        ("agents", "Thư viện tác nhân", "/agents", "Bot", None),
        ("skills", "Kỹ năng AI", "/skills", "Blocks", None),
        ("ai_memory", "Bộ nhớ AI", "/ai-hub?tab=memory", "BookOpen", None),
        ("ai_jobs", "Tác vụ AI", "/ai-hub?tab=jobs", "Sparkles", None),
        ("routines", "Lịch chạy AI", "/routines", "CalendarClock", None),
    ], [
        ("RunIn Agents", [
            ("ag_test", "Giao việc thử", "/ai-hub?suite=agents&tab=test", "Bot", None),
            ("ag_params", "Tham số tác vụ", "/ai-hub?suite=agents&tab=params", "SlidersHorizontal", None),
            ("ag_prompt", "Thiết kế chỉ dẫn", "/ai-hub?suite=agents&tab=prompt", "FilePenLine", None),
            ("ag_context", "Ngữ cảnh", "/ai-hub?suite=agents&tab=context", "Library", None),
            ("ag_tools", "Công cụ", "/ai-hub?suite=agents&tab=tools", "Blocks", None),
            ("ag_output", "Kiểm tra đầu ra", "/ai-hub?suite=agents&tab=output", "CheckCheck", None),
            ("ag_sandbox", "Môi trường thử", "/ai-hub?suite=agents&tab=sandbox", "MonitorCog", None),
            ("ag_evals", "Bộ kiểm thử", "/ai-hub?suite=agents&tab=evals", "ShieldCheck", None),
            ("ag_canary", "Phát hành thử", "/ai-hub?suite=agents&tab=canary", "Sparkles", None),
            ("ag_diag", "Chẩn đoán", "/ai-hub?suite=agents&tab=diag", "Activity", None),
            ("ag_improve", "Cải tiến", "/ai-hub?suite=agents&tab=improve", "RefreshCw", None),
        ]),
        ("RunIn Flow", [
            ("wf_design", "Thiết kế quy trình", "/workflows?tab=design", "Workflow", None),
            ("wf_ai", "Tạo quy trình với AI", "/workflows?tab=ai", "Sparkles", None),
            ("wf_forms", "Biểu mẫu", "/workflows?tab=forms", "Files", None),
            ("wf_rules", "Quy tắc nghiệp vụ", "/workflows?tab=rules", "ShieldCheck", None),
            ("wf_approvals", "Luồng phê duyệt", "/workflows?tab=approvals", "CheckCheck", None),
            ("wf_auto", "Tự động hóa", "/workflows?tab=automation", "CalendarClock", None),
            ("wf_orch", "Điều phối tác nhân", "/workflows?tab=orchestrate", "Bot", None),
            ("wf_mon", "Giám sát quy trình", "/workflows?tab=monitor", "Activity", None),
            ("wf_perf", "Phân tích hiệu suất", "/workflows?tab=analytics", "ChartNoAxesCombined", None),
            ("wf_lib", "Thư viện quy trình", "/workflows?tab=library", "Library", None),
        ]),
    ]),
    ("Dữ liệu và kết nối", "Database", None, [
        ("tables", "Bảng dữ liệu", "/tables", "Database", None),
        ("my_connections", "Kết nối cá nhân", "/settings/connections", "Plug", None),
        ("customers", "Khách hàng 360°", "/customers", "Users", None),
    ], [
        ("RunIn Knowledge", [
            ("kg_sources", "Danh mục nguồn", "/knowledge?tab=sources", "Library", None),
            ("kg_ingest", "Tiếp nhận tài liệu", "/knowledge?tab=ingest", "FileDown", None),
            ("kg_glossary", "Thuật ngữ", "/knowledge?tab=glossary", "BookOpen", None),
            ("kg_publish", "Phát hành", "/knowledge?tab=publish", "CheckCheck", None),
            ("kg_evidence", "Thư viện căn cứ", "/knowledge?tab=evidence", "FileSearch", None),
            ("kg_index", "Lập chỉ mục", "/knowledge?tab=index", "Database", None),
            ("kg_qa", "Tra cứu có căn cứ", "/knowledge?tab=qa", "Search", None),
            ("kg_acl", "Quyền tra cứu tri thức", "/knowledge?tab=acl", "ShieldCheck", None),
            ("kg_impact", "Ảnh hưởng thay đổi", "/knowledge?tab=impact", "Activity", None),
            ("kg_quality", "Đánh giá chất lượng", "/knowledge?tab=quality", "Sparkles", None),
        ]),
        ("RunIn Connect", [
            ("cn_hub", "Trung tâm kết nối", "/connections?tab=hub", "Plug", ("lead", "ceo", "admin")),
            ("cn_apps", "Ứng dụng nghiệp vụ", "/connections?tab=apps", "LayoutGrid", ("lead", "ceo", "admin")),
            ("cn_channels", "Kênh liên lạc", "/connections?tab=channels", "MessagesSquare", ("lead", "ceo", "admin")),
            ("cn_storage", "Kho lưu trữ", "/connections?tab=storage", "Folders", ("lead", "ceo", "admin")),
            ("cn_db", "Cơ sở dữ liệu", "/connections?tab=databases", "Database", ("lead", "ceo", "admin")),
            ("cn_mcp", "API và công cụ MCP", "/connections?tab=mcp", "Blocks", ("lead", "ceo", "admin")),
            ("cn_sync", "Đồng bộ dữ liệu", "/connections?tab=sync", "RefreshCw", ("lead", "ceo", "admin")),
            ("cn_norm", "Chuẩn hóa dữ liệu", "/connections?tab=normalize", "SlidersHorizontal", ("lead", "ceo", "admin")),
            ("cn_sec", "Bảo mật dữ liệu", "/connections?tab=security", "ShieldAlert", ("lead", "ceo", "admin")),
            ("cn_mon", "Giám sát kết nối", "/connections?tab=monitor", "Activity", ("lead", "ceo", "admin")),
        ]),
    ]),
    ("Ứng dụng", "LayoutGrid", None, [
        ("apps", "Ứng dụng nghiệp vụ", "/apps", "LayoutGrid", None),
        ("library", "Thư viện giải pháp", "/library", "Sparkles", None),
    ], [
        ("RunIn Studio", [
            ("st_create", "Tạo ứng dụng", "/studio?tab=create", "Plus", None),
            ("st_proj", "Dự án ứng dụng", "/studio?tab=projects", "Folders", None),
            ("st_aiui", "Đề xuất giao diện AI", "/studio?tab=ai_ui", "Sparkles", None),
            ("st_models", "Mô hình dữ liệu", "/studio?tab=models", "Database", None),
            ("st_screens", "Trình dựng màn hình", "/studio?tab=screens", "LayoutGrid", None),
            ("st_nav", "Điều hướng", "/studio?tab=nav", "SlidersHorizontal", None),
            ("st_flow", "Kết nối quy trình", "/studio?tab=flow", "Workflow", None),
            ("st_mobile", "Di động và ngoại tuyến", "/studio?tab=mobile", "MonitorCog", None),
            ("st_acl", "Quyền ứng dụng", "/studio?tab=acl", "ShieldCheck", None),
            ("st_test", "Kiểm thử ứng dụng", "/studio?tab=test", "CheckCheck", None),
            ("st_rel", "Quản lý phát hành", "/studio?tab=release", "Package", None),
        ]),
        ("RunIn Marketplace", [
            ("mk_cat", "Kho giải pháp", "/marketplace?tab=catalog", "Sparkles", None),
            ("mk_bundle", "Thành phần gói", "/marketplace?tab=bundle", "Package", None),
            ("mk_ver", "Kiểm định phát hành", "/marketplace?tab=verify", "ShieldCheck", None),
            ("mk_req", "Yêu cầu cấp gói", "/marketplace?tab=request", "Inbox", None),
            ("mk_inst", "Cài đặt gói", "/marketplace?tab=install", "FileDown", None),
            ("mk_ops", "Vận hành bản cài", "/marketplace?tab=ops", "Activity", None),
            ("mk_pub", "Nhà phát hành", "/marketplace?tab=publishers", "Building2", None),
            ("mk_lic", "Quyền sử dụng", "/marketplace?tab=licenses", "UserCog", None),
            ("mk_bill", "Đơn mua và đối soát", "/marketplace?tab=billing", "ReceiptText", None),
            ("mk_sup", "Hỗ trợ và thu hồi", "/marketplace?tab=support", "ShieldAlert", None),
        ]),
    ]),
    ("Giám sát AI", "Activity", ("lead", "ceo", "admin"), [
        ("monitoring", "Giám sát AI", "/monitoring", "Activity", ("lead", "ceo", "admin")),
        ("audit", "Nhật ký kiểm toán", "/audit", "ShieldCheck", ("lead", "ceo", "admin")),
    ], []),
]
DEFAULT_PINS = {"staff": [], "lead": [], "ceo": [], "admin": []}
DEFAULT_CLOSED_GROUPS = [
    "Hộp thư", "Công việc", "Dự án", "Lịch và họp", "Phê duyệt", "Tài liệu và ghi chú",
    "Phòng ban", "Quản trị tổ chức", "AI và quy trình", "Ứng dụng",
    "RunIn Agents", "RunIn Flow", "RunIn Knowledge", "RunIn Connect", "RunIn Studio", "RunIn Marketplace",
]


@router.get("/bootstrap")
async def bootstrap(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    pending = 0
    if sess.role in APPROVERS:
        pending = (await db.execute(select(func.count()).select_from(ApprovalRecord).where(
            ApprovalRecord.organization_id == sess.org.id, ApprovalRecord.decision == "pending"))).scalar_one()
    listen_waiting = (await db.execute(select(func.count()).select_from(ListeningConversation).where(
        ListeningConversation.organization_id == sess.org.id, ListeningConversation.status == "waiting_approval"))).scalar_one()
    inbox_unread = (await db.execute(select(func.count()).select_from(InboxMessage).where(
        InboxMessage.organization_id == sess.org.id, InboxMessage.source != "channel", InboxMessage.is_unread == True))).scalar_one()
    watch_new = (await db.execute(select(func.count()).select_from(WatchNotice).where(
        WatchNotice.organization_id == sess.org.id, WatchNotice.status == "new"))).scalar_one()
    total_learn = (await db.execute(select(func.count()).select_from(LearningModule).where(
        LearningModule.organization_id == sess.org.id))).scalar_one()
    done_learn = (await db.execute(select(func.count()).select_from(LearningProgress).where(
        LearningProgress.organization_id == sess.org.id, LearningProgress.user_id == sess.user.id, LearningProgress.status == "passed"))).scalar_one()
    learn_pending = max(0, total_learn - done_learn)

    badges = {"approvals": pending, "listening": listen_waiting, "inbox_dm": inbox_unread, "org_policies": watch_new, "org_lifecycle": learn_pending}
    section_badges = {"Hộp thư": inbox_unread, "Phê duyệt": pending}
    groups = []
    for title, sec_icon, sec_roles, items, subgroups in MENU:
        if sec_roles is not None and sess.role not in sec_roles:
            continue
        vis = [{"key": k, "label": l, "href": h, "icon": i, "badge": badges[k] if badges.get(k) else None}
               for k, l, h, i, roles in items if roles is None or sess.role in roles]
        vis_subs = []
        for sg_title, sg_items in subgroups:
            sg_vis = [{"key": k, "label": l, "href": h, "icon": i, "badge": badges[k] if badges.get(k) else None}
                      for k, l, h, i, roles in sg_items if roles is None or sess.role in roles]
            if sg_vis:
                vis_subs.append({"title": sg_title, "items": sg_vis})
        if vis or vis_subs:
            groups.append({
                "title": title,
                "icon": sec_icon,
                "badge": section_badges.get(title) or None,
                "items": vis,
                "subgroups": vis_subs,
            })

    pref = (await db.execute(select(UserNavPreference).where(
        UserNavPreference.organization_id == sess.org.id, UserNavPreference.user_id == sess.user.id))).scalar_one_or_none()
    nav_pref = ({"pins": pref.pins_json or [], "hidden": pref.hidden_json or [],
                 "closed_groups": pref.closed_groups_json or [], "pinned_agents": pref.pinned_agents_json or []}
                if pref else {"pins": DEFAULT_PINS.get(sess.role, []), "hidden": [], "closed_groups": DEFAULT_CLOSED_GROUPS, "pinned_agents": []})
    pinned_projects = [{"id": p.id, "code": p.code, "name": p.name} for p in (await db.execute(
        select(WorkProject).where(WorkProject.organization_id == sess.org.id, WorkProject.is_pinned == True).order_by(WorkProject.id)
    )).scalars()]
    agents_brief = [
        {"agent_key": a.agent_key, "name": a.name, "department": a.department, **agent_meta(a.agent_key, a.name)}
        for a in (
            await db.execute(
                select(AgentProfile).where(AgentProfile.organization_id == sess.org.id, AgentProfile.enabled == True).order_by(AgentProfile.id)
            )
        ).scalars()
    ]
    return {"organization": {"id": sess.org.id, "name": sess.org.name, "org_type": sess.org.org_type, "domain": sess.org.domain},
            "role": sess.role, "menu": groups, "nav_preferences": nav_pref, "pinned_projects": pinned_projects, "agents_brief": agents_brief,
            "summary": {"pending_approvals": pending, "listening_waiting": listen_waiting, "inbox_unread": inbox_unread}}


# ---------------------------------------------------------------- apps
def app_dict(a: AppCatalogItem) -> dict:
    return {"app_key": a.app_key, "name": a.name, "department": a.department, "icon": a.icon, "tone": a.tone,
            "description": a.description, "category": a.category, "agent_key": a.agent_key, "source_label": a.source_label,
            "review_rule": a.review_rule, "example_prompt": a.example_prompt, "allowed_roles": a.allowed_roles, "enabled": a.enabled}


@router.get("/apps")
async def list_apps(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AppCatalogItem).where(AppCatalogItem.organization_id == sess.org.id)
                             .order_by(AppCatalogItem.id))).scalars().all()
    if sess.role != "admin":
        rows = [a for a in rows if a.enabled and sess.role in a.allowed_roles]
    return {"apps": [app_dict(a) for a in rows], "can_manage": sess.role == "admin"}


class AppCreate(BaseModel):
    app_key: str = Field(min_length=2, max_length=48)
    name: str = Field(min_length=2, max_length=64)
    department: str = Field(default="Chung", max_length=64)
    category: str = Field(default="Phiếu nội bộ", max_length=48)
    description: str = Field(default="", max_length=140)
    review_rule: str = Field(default="Trình Trưởng phòng duyệt trước khi thực hiện.", max_length=200)
    allowed_roles: list[str] = Field(default_factory=lambda: ["staff", "lead", "ceo", "admin"])


@router.post("/apps")
async def create_app(body: AppCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *APPROVERS)
    key = re.sub(r"[^a-z0-9_]", "_", normalize(body.app_key).replace(" ", "_")).strip("_")[:48]
    if len(key) < 2:
        raise HTTPException(400, "Mã ứng dụng không hợp lệ")
    exists = (await db.execute(select(AppCatalogItem).where(
        AppCatalogItem.organization_id == sess.org.id, AppCatalogItem.app_key == key
    ))).scalar_one_or_none()
    if exists:
        raise HTTPException(409, f"Mã ứng dụng '{key}' đã tồn tại")
    roles = [r for r in body.allowed_roles if r in ("staff", "lead", "ceo", "admin")] or ["staff", "lead", "ceo", "admin"]
    a = AppCatalogItem(
        organization_id=sess.org.id, app_key=key, name=body.name.strip(),
        department=body.department.strip() or sess.user.department,
        icon="LayoutGrid", tone="blue", description=body.description.strip() or body.name.strip(),
        category=body.category.strip() or "Phiếu nội bộ", agent_key="exec_brief",
        source_label="Biểu mẫu nội bộ", review_rule=body.review_rule.strip(),
        example_prompt=f"Tạo đề nghị {body.name.strip()}", allowed_roles=roles, enabled=True,
    )
    db.add(a)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="app.create",
                    resource_type="app", resource_id=key, metadata_json={"name": a.name}))
    await db.commit()
    return app_dict(a)


class AppPatch(BaseModel):
    enabled: bool | None = None
    allowed_roles: list[str] | None = None
    name: str | None = Field(default=None, max_length=64)
    description: str | None = Field(default=None, max_length=140)


@router.patch("/apps/{app_key}")
async def patch_app(app_key: str, body: AppPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "admin")
    a = (await db.execute(select(AppCatalogItem).where(AppCatalogItem.organization_id == sess.org.id,
                                                       AppCatalogItem.app_key == app_key))).scalar_one_or_none()
    if not a:
        raise HTTPException(404, "Không tìm thấy ứng dụng")
    changes = body.model_dump(exclude_none=True)
    if "allowed_roles" in changes:
        changes["allowed_roles"] = [r for r in changes["allowed_roles"] if r in ("staff", "lead", "ceo", "admin")]
    for k, v in changes.items():
        setattr(a, k, v)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="app.update",
                    resource_type="app", resource_id=app_key, metadata_json=changes))
    await db.commit()
    return app_dict(a)


# ---------------------------------------------------------------- requests
class RequestBody(BaseModel):
    text: str = Field(min_length=1, max_length=2000)
    title: str | None = Field(default=None, max_length=300)
    fields: dict = Field(default_factory=dict)
    idempotency_key: str | None = Field(default=None, max_length=120)


async def request_dict(db: AsyncSession, r: ServiceRequest, names: dict | None = None) -> dict:
    creator = (names or {}).get(r.created_by_id)
    if creator is None:
        u = await db.get(User, r.created_by_id)
        creator = u.full_name if u else ""
    return {"id": r.id, "request_code": r.request_code, "app_key": r.app_key, "title": r.title, "payload": r.payload,
            "status": r.status, "version": r.version, "created_by": creator, "created_by_id": r.created_by_id,
            "assigned_role": r.assigned_role, "created_at": iso(r.created_at), "updated_at": iso(r.updated_at)}


@router.post("/apps/{app_key}/requests")
async def create_request(app_key: str, body: RequestBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    a = (await db.execute(select(AppCatalogItem).where(AppCatalogItem.organization_id == sess.org.id,
                                                       AppCatalogItem.app_key == app_key))).scalar_one_or_none()
    if not a or not a.enabled or sess.role not in a.allowed_roles:
        raise HTTPException(403, "Ứng dụng này đã ngừng hoặc chưa được cấp cho vai trò hiện tại.")
    if RESTRICTED.search(normalize(body.text + " " + (body.title or ""))):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm và giữ nguyên các bước phê duyệt.")
    if body.idempotency_key:
        existing = (await db.execute(select(ServiceRequest).where(
            ServiceRequest.organization_id == sess.org.id, ServiceRequest.idempotency_key == body.idempotency_key,
            ServiceRequest.created_by_id == sess.user.id))).scalar_one_or_none()
        if existing:
            return {"deduplicated": True, "request": await request_dict(db, existing)}
    n = (await db.execute(select(func.count()).select_from(ServiceRequest).where(
        ServiceRequest.organization_id == sess.org.id, ServiceRequest.app_key == app_key))).scalar_one()
    code = f"{CODE_PREFIX.get(app_key, 'YC')}-{n + 1:04d}"
    needs = a.category in NEEDS_APPROVAL
    payload = {"text": body.text, **body.fields}
    exc = evaluate_exception(app_key, body.text + " " + (body.title or ""), body.fields, sess.org.settings_json)
    assigned_role = "lead"
    if exc:
        exc_code = await next_exception_code(db, sess.org.id)
        payload["exception"] = {"code": exc_code, **exc}
        assigned_role = "ceo"
    cust_id = body.fields.get("customer_id") if isinstance(body.fields.get("customer_id"), int) else None
    r = ServiceRequest(organization_id=sess.org.id, request_code=code, app_key=app_key, customer_id=cust_id,
                       title=(body.title or body.text)[:300], payload=payload,
                       status="pending_approval" if needs else "draft", created_by_id=sess.user.id,
                       assigned_role=assigned_role, idempotency_key=body.idempotency_key)
    db.add(r)
    await db.flush()
    if needs:
        db.add(ApprovalRecord(organization_id=sess.org.id, request_id=r.id, version=r.version, decision="pending",
                              payload_snapshot={"title": r.title, "payload": payload}))
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="request.create",
                    resource_type="request", resource_id=code, metadata_json={"app": app_key}))
    await db.commit()
    await nocobase_client.sync_request(r, sess.user.full_name)
    if needs:
        ap_new = (await db.execute(select(ApprovalRecord).where(ApprovalRecord.request_id == r.id, ApprovalRecord.version == r.version))).scalar_one_or_none()
        if ap_new:
            await nocobase_client.sync_approval(ap_new, r.request_code)
    return {"deduplicated": False, "request": await request_dict(db, r)}


@router.get("/requests")
async def list_requests(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    q = select(ServiceRequest).where(ServiceRequest.organization_id == sess.org.id)
    if sess.role == "staff":
        q = q.where(ServiceRequest.created_by_id == sess.user.id)
    rows = (await db.execute(q.order_by(ServiceRequest.id.desc()))).scalars().all()
    return {"requests": [await request_dict(db, r) for r in rows]}


@router.get("/requests/{request_id}")
async def get_request(request_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = await db.get(ServiceRequest, request_id)
    if not r or r.organization_id != sess.org.id or (sess.role == "staff" and r.created_by_id != sess.user.id):
        raise HTTPException(404, "Không tìm thấy yêu cầu")
    return await request_dict(db, r)


class UpdateRequestBody(BaseModel):
    title: str | None = Field(default=None, max_length=300)
    text: str | None = Field(default=None, max_length=3000)
    fields: dict | None = None


@router.patch("/requests/{request_id}")
async def update_request(request_id: int, body: UpdateRequestBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = await db.get(ServiceRequest, request_id)
    if not r or r.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy phiếu")
    if r.created_by_id != sess.user.id and sess.role not in APPROVERS:
        raise HTTPException(403, "Bạn không có quyền chỉnh sửa phiếu này")
    if r.status not in ("draft", "pending_approval"):
        raise HTTPException(409, "Phiếu đã khóa quyết định; hãy lập phiên bản mới nếu cần sửa")

    joined = (body.title or "") + " " + (body.text or "")
    if RESTRICTED.search(normalize(joined)):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm và giữ nguyên các bước phê duyệt.")

    if body.title is not None and body.title.strip():
        r.title = body.title.strip()[:300]
    new_payload = dict(r.payload or {})
    if body.fields:
        new_payload.update(body.fields)
    if body.text is not None and body.text.strip():
        new_payload["text"] = body.text.strip()
    elif isinstance(new_payload.get("form_fields"), list):
        lines = [f"PHIẾU {str(new_payload.get('app_label') or r.app_key).upper()}", ""]
        for f in new_payload["form_fields"]:
            if isinstance(f, dict):
                lines.append(f"• {f.get('label', '')}: {f.get('value', '')}")
        new_payload["text"] = "\n".join(lines)

    exc = evaluate_exception(r.app_key, str(new_payload.get("text") or "") + " " + r.title, new_payload, sess.org.settings_json)
    if exc:
        old_exc = new_payload.get("exception") if isinstance(new_payload.get("exception"), dict) else {}
        exc_code = old_exc.get("code") or await next_exception_code(db, sess.org.id)
        new_payload["exception"] = {"code": exc_code, **exc}
        r.assigned_role = "ceo"
    else:
        new_payload.pop("exception", None)
        r.assigned_role = "lead"

    r.payload = new_payload
    ap = (await db.execute(select(ApprovalRecord).where(
        ApprovalRecord.request_id == r.id, ApprovalRecord.version == r.version, ApprovalRecord.decision == "pending"
    ))).scalar_one_or_none()
    if ap:
        ap.payload_snapshot = {"title": r.title, "payload": new_payload}
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="request.update", resource_type="request", resource_id=r.request_code,
        metadata_json={"version": r.version},
    ))
    await db.commit()
    await db.refresh(r)
    await nocobase_client.sync_request(r)
    return {"ok": True, "request": await request_dict(db, r)}


@router.get("/requests/{request_id}/pdf")
async def download_request_pdf(request_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = await db.get(ServiceRequest, request_id)
    if not r or r.organization_id != sess.org.id or (sess.role == "staff" and r.created_by_id != sess.user.id):
        raise HTTPException(404, "Không tìm thấy phiếu")
    app_item = (await db.execute(select(AppCatalogItem).where(
        AppCatalogItem.organization_id == sess.org.id, AppCatalogItem.app_key == r.app_key
    ))).scalar_one_or_none()
    app_name = app_item.name if app_item else r.app_key
    creator = await db.get(User, r.created_by_id)
    ap = (await db.execute(select(ApprovalRecord).where(
        ApprovalRecord.request_id == r.id, ApprovalRecord.version == r.version
    ).order_by(ApprovalRecord.id.desc()))).scalar_one_or_none()
    approver = await db.get(User, ap.decided_by_id) if (ap and ap.decided_by_id) else None
    req_d = await request_dict(db, r)
    pdf_bytes = render_request_pdf(
        sess.org.name, req_d, app_name, creator.full_name if creator else "",
        approver.full_name if approver else None, iso(ap.decided_at) if ap else None,
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{r.request_code}-v{r.version}.pdf"'},
    )


# ---------------------------------------------------------------- approvals
async def approval_rows(db: AsyncSession, sess: Session):
    q = (select(ApprovalRecord, ServiceRequest).join(ServiceRequest, ServiceRequest.id == ApprovalRecord.request_id)
         .where(ApprovalRecord.organization_id == sess.org.id))
    if sess.role == "staff":
        q = q.where(ServiceRequest.created_by_id == sess.user.id)
    return (await db.execute(q.order_by(ApprovalRecord.id.desc()))).all()


@router.get("/approvals")
async def list_approvals(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    users = (await db.execute(select(User))).scalars().all()
    names = {u.id: u.full_name for u in users}
    depts = {u.id: u.department for u in users}
    apps = {a.app_key: a.name for a in (await db.execute(select(AppCatalogItem).where(
        AppCatalogItem.organization_id == sess.org.id))).scalars().all()}
    rows = await approval_rows(db, sess)
    snaps = {(ap.request_id, ap.version): (ap.payload_snapshot or {"title": r.title, "payload": r.payload}) for ap, r in rows}
    q_map = {(q.request_id, q.version): q.id for q in (await db.execute(select(Quote).where(Quote.organization_id == sess.org.id))).scalars() if q.request_id}
    items = []
    for ap, r in rows:
        snap = snaps[(ap.request_id, ap.version)]
        prev = snaps.get((ap.request_id, ap.version - 1)) if ap.version > 1 else None
        can_revise = ((r.created_by_id == sess.user.id or sess.role in APPROVERS)
                      and ap.version == r.version and ap.decision in ("approved", "revision_requested"))
        items.append({"id": ap.id, "request_id": r.id, "request_code": r.request_code, "app_key": r.app_key,
                      "quote_id": q_map.get((r.id, ap.version)),
                      "title": snap.get("title") or r.title, "app_name": apps.get(r.app_key, r.app_key),
                      "payload": snap.get("payload") if isinstance(snap.get("payload"), dict) else r.payload,
                      "created_by": names.get(r.created_by_id, ""), "created_by_id": r.created_by_id,
                      "department": depts.get(r.created_by_id, ""),
                      "assigned_role": r.assigned_role, "exception": (r.payload or {}).get("exception"),
                      "version": ap.version, "decision": ap.decision, "can_revise": can_revise,
                      "previous_snapshot": prev, "comment": ap.comment,
                      "decided_by": names.get(ap.decided_by_id) if ap.decided_by_id else None,
                      "decided_at": iso(ap.decided_at), "created_at": iso(ap.created_at)})
    return {"approvals": items, "can_decide": sess.role in APPROVERS}


class BatchDecisionBody(BaseModel):
    approval_ids: list[int] = Field(min_length=1, max_length=50)
    decision: str
    comment: str = ""


@router.post("/approvals/batch-decision")
async def batch_decide(body: BatchDecisionBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *APPROVERS)
    if body.decision not in ("approved", "revision_requested", "rejected"):
        raise HTTPException(400, "Quyết định không hợp lệ")
    now = datetime.now(timezone.utc)
    processed: list[dict] = []
    skipped: list[dict] = []
    for aid in body.approval_ids:
        ap = await db.get(ApprovalRecord, aid)
        if not ap or ap.organization_id != sess.org.id:
            skipped.append({"id": aid, "request_code": "", "reason": "Không tìm thấy hồ sơ"})
            continue
        r = await db.get(ServiceRequest, ap.request_id)
        if ap.decision != "pending":
            skipped.append({"id": aid, "request_code": r.request_code if r else "", "reason": "Đã quyết định trước đó"})
            continue
        if r and r.created_by_id == sess.user.id:
            skipped.append({"id": aid, "request_code": r.request_code, "reason": "Không thể tự duyệt phiếu do chính mình tạo"})
            continue
        ap.decision, ap.comment, ap.decided_by_id, ap.decided_at = body.decision, body.comment, sess.user.id, now
        if r:
            r.status = body.decision
            q = (await db.execute(select(Quote).where(Quote.request_id == r.id, Quote.version == ap.version))).scalar_one_or_none()
            if q:
                q.status = body.decision
                from .quotes import sync_customer_active_quotes
                await sync_customer_active_quotes(db, sess.org.id, q.customer_id)
            db.add(AuditLog(
                organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
                action="approval.batch_decide", resource_type="request", resource_id=r.request_code,
                metadata_json={"decision": body.decision, "version": ap.version},
            ))
            exc_info = (r.payload or {}).get("exception")
            if body.decision == "approved" and isinstance(exc_info, dict):
                creator = await db.get(User, r.created_by_id)
                dec_code = await next_decision_code(db, sess.org.id)
                db.add(BoardDecision(
                    organization_id=sess.org.id, decision_code=dec_code, category="Ngoại lệ",
                    exception_code=str(exc_info.get("code") or ""),
                    title=f"Phê duyệt ngoại lệ {r.request_code}: {r.title}"[:260],
                    summary="; ".join(exc_info.get("reasons") or []) or body.comment,
                    owner_name=creator.full_name if creator else "",
                    due_label=f"SLA {exc_info.get('sla_hours', 48)}h", status="open",
                    decided_by_name=sess.user.full_name,
                ))
            processed.append({"id": aid, "request_code": r.request_code, "status": r.status})
    await db.commit()
    return {"ok": True, "processed": processed, "skipped": skipped}


@router.get("/approvals/sla")
async def approvals_sla(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    users = (await db.execute(select(User))).scalars().all()
    names = {u.id: u.full_name for u in users}
    apps = {a.app_key: a.name for a in (await db.execute(select(AppCatalogItem).where(
        AppCatalogItem.organization_id == sess.org.id))).scalars().all()}
    rows = await approval_rows(db, sess)
    now = datetime.now(timezone.utc)
    items: list[dict] = []
    elapsed_all: list[float] = []
    on_time_count = 0
    overdue_count = 0
    near_due_count = 0
    pending_count = 0
    decided_count = 0
    for ap, r in rows:
        exc = (r.payload or {}).get("exception") if isinstance(r.payload, dict) else None
        sla_hours = int(exc.get("sla_hours") or 48) if isinstance(exc, dict) else 24
        created = ap.created_at or now
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        end_dt = ap.decided_at or now
        if end_dt.tzinfo is None:
            end_dt = end_dt.replace(tzinfo=timezone.utc)
        elapsed = max(0.0, round((end_dt - created).total_seconds() / 3600, 1))
        elapsed_all.append(elapsed)
        remaining = round(sla_hours - elapsed, 1)
        if ap.decision == "pending":
            pending_count += 1
            if elapsed > sla_hours:
                sla_status = "overdue"
                overdue_count += 1
            elif elapsed >= sla_hours * 0.75:
                sla_status = "near_due"
                near_due_count += 1
                on_time_count += 1
            else:
                sla_status = "on_time"
                on_time_count += 1
        else:
            decided_count += 1
            if elapsed <= sla_hours:
                sla_status = "met"
                on_time_count += 1
            else:
                sla_status = "breached"
        items.append({
            "id": ap.id, "request_id": r.id, "request_code": r.request_code,
            "title": r.title, "app_name": apps.get(r.app_key, r.app_key),
            "created_by": names.get(r.created_by_id, ""), "decision": ap.decision,
            "sla_hours": sla_hours, "elapsed_hours": elapsed, "remaining_hours": remaining,
            "sla_status": sla_status, "has_exception": bool(exc), "created_at": iso(ap.created_at),
        })
    total = len(items)
    avg_hours = round(sum(elapsed_all) / total, 1) if total else 0.0
    on_time_rate = round(on_time_count * 100 / total, 1) if total else 100.0
    return {
        "summary": {
            "total": total, "pending_count": pending_count, "decided_count": decided_count,
            "avg_hours": avg_hours, "on_time_rate_pct": on_time_rate,
            "overdue_count": overdue_count, "near_due_count": near_due_count,
        },
        "items": items,
    }


class Decision(BaseModel):
    decision: str
    comment: str = ""


@router.post("/approvals/{approval_id}/decision")
async def decide(approval_id: int, body: Decision, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *APPROVERS)
    if body.decision not in ("approved", "revision_requested", "rejected"):
        raise HTTPException(400, "Quyết định không hợp lệ")
    ap = await db.get(ApprovalRecord, approval_id)
    if not ap or ap.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hồ sơ duyệt")
    r = await db.get(ServiceRequest, ap.request_id)
    if ap.decision != "pending":
        raise HTTPException(409, "Hồ sơ đã được quyết định, phiên bản này đã khóa")
    if r.created_by_id == sess.user.id:
        raise HTTPException(403, "Không thể tự duyệt hồ sơ do chính mình tạo")
    ap.decision, ap.comment, ap.decided_by_id, ap.decided_at = body.decision, body.comment, sess.user.id, datetime.now(timezone.utc)
    r.status = body.decision
    q = (await db.execute(select(Quote).where(Quote.request_id == r.id, Quote.version == ap.version))).scalar_one_or_none()
    if q:
        q.status = body.decision
        from .quotes import sync_customer_active_quotes
        await sync_customer_active_quotes(db, sess.org.id, q.customer_id)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="approval.decide",
                    resource_type="request", resource_id=r.request_code, metadata_json={"decision": body.decision, "version": ap.version}))
    exc_info = (r.payload or {}).get("exception")
    if body.decision == "approved" and isinstance(exc_info, dict):
        creator = await db.get(User, r.created_by_id)
        dec_code = await next_decision_code(db, sess.org.id)
        db.add(BoardDecision(
            organization_id=sess.org.id, decision_code=dec_code, category="Ngoại lệ",
            exception_code=str(exc_info.get("code") or ""),
            title=f"Phê duyệt ngoại lệ {r.request_code}: {r.title}"[:260],
            summary="; ".join(exc_info.get("reasons") or []) or body.comment,
            owner_name=creator.full_name if creator else "",
            due_label=f"SLA {exc_info.get('sla_hours', 48)}h", status="open",
            decided_by_name=sess.user.full_name,
        ))
    await db.commit()
    await db.refresh(r)
    await nocobase_client.sync_request(r)
    await nocobase_client.sync_approval(ap, r.request_code, sess.user.full_name)
    if q:
        cust = await db.get(Customer, q.customer_id)
        await nocobase_client.sync_quote(q, cust.customer_code if cust else "", cust.name if cust else "")
        if cust:
            await nocobase_client.sync_customer(cust)
    return {"ok": True, "request_code": r.request_code, "status": r.status}


class ReviseBody(BaseModel):
    title: str = Field(min_length=2, max_length=300)
    text: str = Field(min_length=1, max_length=2000)
    revision_note: str = Field(default="", max_length=500)


@router.post("/requests/{request_id}/revise")
async def revise_request(request_id: int, body: ReviseBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    r = await db.get(ServiceRequest, request_id)
    if not r or r.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy hồ sơ")
    if r.created_by_id != sess.user.id and sess.role not in APPROVERS:
        raise HTTPException(403, "Bạn không có quyền lập phiên bản mới cho hồ sơ này")
    if r.status not in ("approved", "revision_requested"):
        raise HTTPException(409, "Chỉ được lập phiên bản mới sau khi bản hiện tại đã duyệt hoặc có yêu cầu sửa")
    if RESTRICTED.search(normalize(body.title + " " + body.text + " " + body.revision_note)):
        raise HTTPException(400, "Bỏ thông tin nhạy cảm trước khi trình lại.")

    r.version += 1
    new_payload = dict(r.payload or {})
    new_payload["text"] = body.text.strip()
    if body.revision_note.strip():
        new_payload["revision_note"] = body.revision_note.strip()
    r.title = body.title.strip()
    r.payload = new_payload
    r.status = "pending_approval"

    db.add(ApprovalRecord(
        organization_id=sess.org.id, request_id=r.id, version=r.version, decision="pending",
        payload_snapshot={"title": r.title, "payload": new_payload},
    ))
    prev_q = (await db.execute(select(Quote).where(Quote.request_id == r.id).order_by(Quote.version.desc()).limit(1))).scalar_one_or_none()
    if prev_q:
        db.add(Quote(
            organization_id=sess.org.id, customer_id=prev_q.customer_id, request_id=r.id,
            quote_code=prev_q.quote_code, title=r.title, version=r.version, status="pending_approval",
            items_json=prev_q.items_json, delivery_schedule_json=prev_q.delivery_schedule_json,
            subtotal_vnd=prev_q.subtotal_vnd, vat_total_vnd=prev_q.vat_total_vnd,
            grand_total_vnd=prev_q.grand_total_vnd, note=body.revision_note.strip() or prev_q.note,
            created_by_id=sess.user.id,
        ))
        from .quotes import sync_customer_active_quotes
        await sync_customer_active_quotes(db, sess.org.id, prev_q.customer_id)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="request.revise",
                    resource_type="request", resource_id=r.request_code, metadata_json={"new_version": r.version}))
    await db.commit()
    await nocobase_client.sync_request(r, sess.user.full_name)
    ap_v = (await db.execute(select(ApprovalRecord).where(ApprovalRecord.request_id == r.id, ApprovalRecord.version == r.version))).scalar_one_or_none()
    if ap_v:
        await nocobase_client.sync_approval(ap_v, r.request_code)
    return {"ok": True, "request_code": r.request_code, "version": r.version, "status": r.status}


# ---------------------------------------------------------------- customers
def customer_dict(c: Customer, finance: bool) -> dict:
    d = {"id": c.id, "customer_code": c.customer_code, "name": c.name, "segment": c.segment, "contact_name": c.contact_name,
         "contact_phone": c.contact_phone, "open_opportunities_vnd": c.open_opportunities_vnd,
         "active_quotes_vnd": c.active_quotes_vnd, "status": c.status, "financial_access": finance}
    if finance:
        d.update(debt_total_vnd=c.debt_total_vnd, debt_overdue_vnd=c.debt_overdue_vnd, misa_vouchers=c.misa_vouchers, financial_note=None)
    else:  # server-side redaction
        d.update(debt_total_vnd=None, debt_overdue_vnd=None, misa_vouchers=[],
                 financial_note="Cần quyền quản lý hoặc tài chính để xem sổ công nợ chi tiết")
    return d


@router.get("/customers")
async def list_customers(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    try:
        r = aioredis.from_url(settings.redis_url)
        key = f"nb:pull:cust:{sess.org.id}"
        if not await r.get(key):
            await nocobase_client.pull_customers(db, sess.org.id)
            await r.set(key, "1", ex=5)
        await r.aclose()
    except Exception:
        pass
    rows = (await db.execute(select(Customer).where(Customer.organization_id == sess.org.id).order_by(Customer.id))).scalars().all()
    fin = sess.role in FINANCE_ROLES
    return {"customers": [customer_dict(c, fin) for c in rows], "financial_access": fin}


@router.get("/customers/{customer_id}")
async def get_customer(customer_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    c = await db.get(Customer, customer_id)
    if not c or c.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy khách hàng")
    d = customer_dict(c, sess.role in FINANCE_ROLES)
    q_rows = (await db.execute(select(Quote).where(Quote.organization_id == sess.org.id, Quote.customer_id == c.id)
                               .order_by(Quote.id.desc()))).scalars().all()
    d["quotes"] = [{"id": q.id, "quote_code": q.quote_code, "title": q.title, "version": q.version, "status": q.status,
                    "items_count": len(q.items_json or []), "delivery_batches": len(q.delivery_schedule_json or []),
                    "subtotal_vnd": q.subtotal_vnd, "vat_total_vnd": q.vat_total_vnd, "grand_total_vnd": q.grand_total_vnd,
                    "created_at": iso(q.created_at)} for q in q_rows]
    d["listening_count"] = (await db.execute(select(func.count()).select_from(ListeningConversation).where(
        ListeningConversation.organization_id == sess.org.id, ListeningConversation.customer_id == c.id))).scalar_one()
    req_rows = (await db.execute(
        select(ServiceRequest).where(
            ServiceRequest.organization_id == sess.org.id,
            or_(ServiceRequest.customer_id == c.id, ServiceRequest.app_key.in_(("contract", "tender", "quote", "purchase"))),
        ).order_by(ServiceRequest.id.desc()).limit(30)
    )).scalars().all()
    c_norm = normalize(c.name)
    contracts = []
    for r in req_rows:
        if r.customer_id == c.id or (c_norm and c_norm in normalize(r.title)):
            p = r.payload or {}
            val = p.get("total_vnd") or p.get("amount_vnd") or p.get("budget_vnd") or 0
            contracts.append({
                "id": r.id, "code": r.request_code, "title": r.title,
                "kind": _APP_NAMES.get(r.app_key, r.app_key) if "_APP_NAMES" in globals() else r.app_key,
                "status": r.status, "value_vnd": int(val or 0), "created_at": iso(r.created_at),
            })
    for q in q_rows:
        if q.status == "approved":
            contracts.append({
                "id": q.id, "code": q.quote_code, "title": f"Hợp đồng / Báo giá đã duyệt: {q.title}",
                "kind": "Báo giá đã duyệt", "status": q.status,
                "value_vnd": int(q.grand_total_vnd or 0), "created_at": iso(q.created_at),
            })
    d["contracts"] = contracts
    return d


# ---------------------------------------------------------------- agents
def agent_dict(a: AgentProfile) -> dict:
    return {"id": a.id, "agent_key": a.agent_key, "name": a.name, "department": a.department, "description": a.description,
            "system_prompt": a.system_prompt, "autonomy_max": a.autonomy_max, "autonomy_current": a.autonomy_current,
            "scope": a.scope, "enabled": a.enabled, "allowed_tools": a.allowed_tools,
            "agenticos_agent_id": a.agenticos_agent_id or "", **agent_meta(a.agent_key, a.name)}


@router.get("/agents")
async def list_agents(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(AgentProfile).where(
        AgentProfile.organization_id == sess.org.id,
        or_(AgentProfile.scope != "personal", AgentProfile.created_by_id == sess.user.id)).order_by(AgentProfile.id))).scalars().all()
    return {"agents": [agent_dict(a) for a in rows]}


class AgentBody(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    department: str = Field(default="", max_length=80)
    description: str = Field(default="", max_length=400)
    system_prompt: str = Field(default="", max_length=4000)
    autonomy: str = "B"


@router.post("/agents")
async def create_agent(body: AgentBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    if body.autonomy not in ("A", "B", "C"):
        raise HTTPException(400, "Mức chủ động không hợp lệ")
    scope = "personal" if sess.role == "staff" else "department"
    key = f"custom_{int(datetime.now(timezone.utc).timestamp() * 1000)}"
    ag_id = await agenticos_client.create_and_publish_agent(body.name, body.description, body.system_prompt)
    a = AgentProfile(organization_id=sess.org.id, agent_key=key, name=body.name, department=body.department or sess.user.department,
                     description=body.description, system_prompt=body.system_prompt, autonomy_max=body.autonomy,
                     autonomy_current=body.autonomy, scope=scope, created_by_id=sess.user.id, allowed_tools=[],
                     agenticos_agent_id=ag_id)
    db.add(a)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="agent.create",
                    resource_type="agent", resource_id=key, metadata_json={"agenticos_agent_id": ag_id}))
    await db.commit()
    return agent_dict(a)


# ---------------------------------------------------------------- today
@router.get("/today")
async def today(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    mine = (await db.execute(select(ServiceRequest).where(
        ServiceRequest.organization_id == sess.org.id, ServiceRequest.created_by_id == sess.user.id)
        .order_by(ServiceRequest.id.desc()))).scalars().all()
    my_tasks = [await request_dict(db, r) for r in mine if r.status in ("draft", "revision_requested")]
    waiting = [await request_dict(db, r) for r in mine if r.status == "pending_approval"]
    needs_action = []
    if sess.role in APPROVERS:
        for ap, r in await approval_rows(db, sess):
            if ap.decision == "pending" and r.created_by_id != sess.user.id:
                needs_action.append({"approval_id": ap.id, "request_code": r.request_code, "title": r.title})
    agents = (await db.execute(select(AgentProfile).where(AgentProfile.organization_id == sess.org.id,
                                                          AgentProfile.enabled.is_(True)))).scalars().all()
    return {"my_tasks": my_tasks, "needs_action": needs_action, "waiting": waiting,
            "agents": [{"agent_key": a.agent_key, "name": a.name, "department": a.department} for a in agents][:4],
            "to_read": [{"id": d.id, "title": d.title, "version": f"v{d.current_version}.0", "effective_date": d.effective_date, "issuer": d.issuer}
                        for d in (await readable_documents(db, sess))[:3]]}


# ------------------------------------------------------- agent autonomy (AGT-04)
class AgentPatch(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    department: str | None = Field(default=None, max_length=80)
    description: str | None = Field(default=None, max_length=400)
    system_prompt: str | None = Field(default=None, max_length=4000)
    allowed_tools: list[str] | None = None
    autonomy_current: str | None = None
    autonomy_max: str | None = None
    enabled: bool | None = None


@router.patch("/agents/{agent_id}")
async def patch_agent(agent_id: int, body: AgentPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    a = await db.get(AgentProfile, agent_id)
    if not a or a.organization_id != sess.org.id or (a.scope == "personal" and a.created_by_id != sess.user.id):
        raise HTTPException(404, "Không tìm thấy Agent")
    changes = body.model_dump(exclude_none=True)
    for k in ("autonomy_current", "autonomy_max"):
        if k in changes and changes[k] not in ("A", "B", "C"):
            raise HTTPException(400, "Mức chủ động không hợp lệ")
    if any(k in changes for k in ("autonomy_max", "enabled", "allowed_tools")) and sess.role not in APPROVERS:
        raise HTTPException(403, "Chỉ Trưởng phòng trở lên được đổi giới hạn, công cụ hoặc bật/tắt Agent")
    new_max = changes.get("autonomy_max", a.autonomy_max)
    new_cur = changes.get("autonomy_current", a.autonomy_current)
    if "ABC".index(new_cur) > "ABC".index(new_max):
        raise HTTPException(400, f"Doanh nghiệp chỉ cho phép tối đa mức {new_max} cho Agent này")
    for k, v in changes.items():
        setattr(a, k, v)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="agent.update",
                    resource_type="agent", resource_id=a.agent_key, metadata_json=changes))
    await db.commit()
    return agent_dict(a)


class AgentSandboxBody(BaseModel):
    prompt: str = Field(min_length=2, max_length=2000)
    use_knowledge: bool = True


@router.post("/agents/{agent_id}/sandbox-test")
async def sandbox_test_agent(agent_id: int, body: AgentSandboxBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    import time
    from ..agent_orchestrator import call_local_agent

    a = await db.get(AgentProfile, agent_id)
    if not a or a.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy Agent")
    t0 = time.time()
    res = await call_local_agent(
        db, sess,
        agent_key=a.agent_key,
        system_role="Bạn đang chạy trong Môi trường thử nghiệm (Sandbox). Hãy trả lời trực tiếp, chuẩn xác và nêu căn cứ nếu có.",
        user_prompt=body.prompt.strip(),
        include_rag=body.use_knowledge,
        rag_query=body.prompt.strip(),
        max_tokens=420,
    )
    await db.commit()
    return {
        "ok": bool(res.get("ok")),
        "agent_name": a.name,
        "output": res.get("content") or res.get("error") or "Không có phản hồi",
        "tokens": res.get("tokens", 0),
        "latency_ms": round((time.time() - t0) * 1000),
        "citations": res.get("citations", []),
    }
