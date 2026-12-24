"""Anthropic Routing Pattern: classify intent before running RAG, DB, Web, or LLM."""
from __future__ import annotations

import json
import re
import httpx
from pydantic import BaseModel, Field

from ..config import settings
from ..routers.workspace import STAFF_CONFIDENTIAL_RE, normalize
from ..web_search import should_auto_search_web

_DRAFT_RE = re.compile(
    r"\b(?:tao|lap|gui|lam)\s+(?:giup\s+(?:toi|minh|em|anh|chi)\s+)?(?:mot\s+)?(?:phieu|de nghi|don xin|bao gia nhap|bao gia)\b"
    r"|\b(?:phieu nhap|de nghi dieu xe|de nghi tam ung|de nghi mua|xin nghi phep|xin duyet)\b"
)

_CREATIVE_OR_OFFTOPIC_RE = re.compile(
    r"\b(cau do|ke chuyen|an mon gi|nau an|mon ngon|dich sang|dich chi dao|rut gon|goi y \d+ cuon sach)\b"
)

_INTERNAL_KB_HINT_RE = re.compile(
    r"\b(quy che|quy dinh|noi quy|cong tac phi|hc-\d+|tc-\d+|cos-bod|bmdt|st-01|thh|tai san|dan tem|"
    r"khao sat|sao khue|bach mai|an linh|an phuc|bac nam|phuong dong|kho tri thuc|tai lieu|bieu mau|hop dong|dau thau|"
    r"bien ban|phe duyet|ho so|du an|phong lab|stem|bao mat|iso 27001|nghi phep|tam ung|dieu xe|gia von|bien loi nhuan|"
    r"chiet khau|bao gia|dieu kien|muc chi|dinh muc)\b"
)

_EXPLICIT_EXTERNAL_WEB_RE = re.compile(
    r"\b(internet|tren mang|google|tin tuc|bao chi|luat |nghi dinh|thong tu|gia vang|ty gia|thi truong|moi nhat|hom nay|thoi su|the gioi)\b"
)

_CURRENT_PUBLIC_INFO_RE = re.compile(
    r"\b(gia vang|ty gia|chung khoan|vn-index|thoi tiet|tin tuc hom nay|luat dau thau|luat lao dong|luat dat dai|nghi dinh \d+|thong tu \d+)\b"
)

_HR_SALARY_RE = re.compile(
    r"\b(luong giam doc|luong sep|luong cto|luong ceo|luong truong phong|bang luong|muc luong cua|thu nhap cua)\b"
)

_CALENDAR_CREATE_RE = re.compile(
    r"\b(?:tao|dat|len|set\s*up|setup)\s+(?:giup\s+(?:toi|minh|em|anh|chi)\s+)?(?:mot\s+)?(?:lich hop|cuoc hop)\b"
)

_SHORT_FOLLOWUP_RE = re.compile(
    r"^(?:co|dung|ok|oke|okay|u|uh|vang|tiep|tiep di|lam di|viet di|gui di|chuan|chinh xac|dong y|1|2|3|4|5)\b"
)

_EXPORT_TRIGGER_RE = re.compile(
    r"\b(xuat file|tai file|tao file|xuat bao cao|xuat bang|lam.*file.*tai|file tai ve|export|download|"
    r"xuat word|xuat excel|xuat pdf|xuat csv|xuat markdown|file word|file excel|file pdf|file csv|file md)\b"
    r"|\.(?:xlsx|docx|pdf|csv|md)\b"
)


def _detect_export_formats(nm: str) -> list[str]:
    if not _EXPORT_TRIGGER_RE.search(nm):
        return []
    fmts: list[str] = []
    if any(k in nm for k in ("excel", "xlsx", "bang tinh")):
        fmts.append("xlsx")
    if any(k in nm for k in ("word", "docx", "van ban word")):
        fmts.append("docx")
    if "pdf" in nm:
        fmts.append("pdf")
    if "csv" in nm:
        fmts.append("csv")
    if any(k in nm for k in ("markdown", "file md", ".md")):
        fmts.append("md")
    if not fmts:
        fmts.append("auto")
    return fmts[:3]

_AGENT_DEFAULT_CRM_TARGETS: dict[str, list[str]] = {
    "sales_zalo": ["customers"],
    "finance_misa": ["customers", "approvals"],
    "tender_docs": ["approvals", "requests"],
    "exec_brief": ["board_pack", "approvals"],
    "meeting": ["calendar"],
    "hr_admin": ["inbox", "requests"],
    "project": ["cases"],
}


class RouteDecision(BaseModel):
    intent: str = "general_expertise"
    run_kb: bool = True
    run_web: bool = False
    web_query: str = ""
    run_db_targets: list[str] = Field(default_factory=list)
    wants_draft: bool = False
    wants_task: bool = False
    wants_catalog: bool = False
    wants_calendar_create: bool = False
    export_formats: list[str] = Field(default_factory=list)
    is_smalltalk: bool = False
    is_rbac_confidential: bool = False
    is_rbac_debt: bool = False
    is_rbac_hr_salary: bool = False
    max_tokens: int = 440
    temperature: float = 0.2


_VALID_CRM_TARGETS = {"customers", "approvals", "requests", "inbox", "cases", "board_pack", "gmail", "calendar", "listening"}

_ROUTER_SYSTEM = (
    "Phân loại ý định câu hỏi của nhân viên THH Holdings và trả về DUY NHẤT 1 JSON hợp lệ (không giải thích thêm):\n"
    '{"action":"chat|kb|crm|web|draft|task|catalog","crm_target":"customers|approvals|cases|inbox|calendar|board_pack|none","web_query":""}\n'
    "Quy tắc:\n"
    '- "chat": chào hỏi, hỏi bạn là ai/biết làm gì/có chức năng gì, trò chuyện thông thường, dịch thuật, viết lại/rút gọn văn bản trước đó, câu đố, đời sống, hoặc hỏi kiến thức chung không cần tin mới.\n'
    '- "kb": hỏi quy chế, nội quy, quy định nội bộ THH (công tác phí, HC-05, HC-19, COS-BOD, tài sản, khảo sát STEM, giá vốn, hợp đồng mẫu).\n'
    '- "crm": hỏi dữ liệu vận hành công ty (deal, cơ hội bán hàng, pipeline, khách hàng, công nợ, báo giá mở, hồ sơ chờ duyệt, lịch họp, hộp thư, WorkCase, KPI BGĐ).\n'
    '- "web": CHỈ dùng khi cần tra cứu tin tức công khai, luật/nghị định mới, giá vàng/tỷ giá/thị trường hoặc sự kiện bên ngoài Internet — KHÔNG dùng cho các từ B2B nội bộ như "deal", "tìm deal", "khách hàng", hoặc câu gọi @Sales/@Kho/@TaiChinh/@HoSo/@DuAn/@BOD trừ khi người dùng nói rõ tìm trên Internet/tin tức/luật; điền từ khóa ngắn gọn vào web_query.\n'
    '- "draft": yêu cầu lập/tạo/làm phiếu đề nghị (tạm ứng, điều xe, mua hàng, nghỉ phép, báo giá nháp).\n'
    '- "task": yêu cầu giao việc / tạo công việc mới.\n'
    '- "catalog": hỏi trong Kho tri thức có những tài liệu nào.'
)


async def llm_classify_route(
    raw_msg: str,
    *,
    role: str,
    team: list[dict],
    history_msgs: list[dict],
    local_targets: list[str],
    use_knowledge: bool,
    use_enterprise_data: bool,
    use_web_search: bool,
    has_attachments: bool,
) -> RouteDecision:
    nm = normalize(raw_msg)
    has_history = bool(history_msgs)
    export_fmts = _detect_export_formats(nm)
    wants_cal_create = bool(_CALENDAR_CREATE_RE.search(nm))

    # 1. Deterministic RBAC, Short Follow-up, Pure Export & Multi-Agent fast paths (0ms)
    if _HR_SALARY_RE.search(nm):
        return RouteDecision(intent="rbac_hr_salary", run_kb=False, run_web=False, is_rbac_hr_salary=True)

    if role == "staff" and STAFF_CONFIDENTIAL_RE.search(nm):
        return RouteDecision(intent="rbac_confidential", run_kb=False, run_web=False, is_rbac_confidential=True)

    if role == "staff" and any(k in nm for k in ("cong no", "no qua han", "misa", "chung tu", "so du no", "thu hoi no")):
        return RouteDecision(
            intent="rbac_debt",
            run_kb=False,
            run_web=False,
            run_db_targets=["customers"] if use_enterprise_data else [],
            is_rbac_debt=True,
        )

    if has_history and len(nm.split()) <= 3 and _SHORT_FOLLOWUP_RE.match(nm) and not export_fmts and not _DRAFT_RE.search(nm):
        return RouteDecision(
            intent="chat",
            run_kb=False,
            run_web=False,
            is_smalltalk=True,
            max_tokens=480,
            temperature=0.25,
        )

    if export_fmts and has_history and len(nm.split()) <= 10 and not any(
        k in nm for k in ("khach hang", "cong no", "ton kho", "quy che", "du an", "lich hop", "luat", "gia vang")
    ):
        return RouteDecision(
            intent="export_previous",
            run_kb=False,
            run_web=False,
            export_formats=export_fmts,
            max_tokens=220,
            temperature=0.15,
        )

    if len(team) >= 2:
        return RouteDecision(
            intent="multi_agent",
            run_kb=bool(use_knowledge),
            run_web=False,
            run_db_targets=list(local_targets) if use_enterprise_data else [],
            wants_draft=bool(_DRAFT_RE.search(nm)),
            wants_calendar_create=wants_cal_create,
            export_formats=export_fmts,
            max_tokens=520,
            temperature=0.15,
        )

    # 2. Ask Local Qwen to classify natural Vietnamese intent (~2s, $0)
    hist_ctx = ""
    if history_msgs:
        last_two = [f"{m['role']}: {(m.get('content') or '')[:140]}" for m in history_msgs[-2:]]
        hist_ctx = "Ngữ cảnh gần nhất:\n" + "\n".join(last_two) + "\n\n"
    router_user = f"{hist_ctx}Câu hỏi hiện tại: {raw_msg[:500]}"

    parsed: dict | None = None
    try:
        async with httpx.AsyncClient(timeout=15.0) as cl:
            r = await cl.post(
                settings.litellm_url + "/v1/chat/completions",
                headers={"Authorization": f"Bearer {settings.litellm_master_key}"},
                json={
                    "model": "runin-local",
                    "messages": [
                        {"role": "system", "content": _ROUTER_SYSTEM},
                        {"role": "user", "content": router_user},
                    ],
                    "max_tokens": 75,
                    "temperature": 0.0,
                },
            )
        if r.status_code == 200:
            raw_out = (((r.json().get("choices") or [{}])[0].get("message") or {}).get("content") or "").strip()
            m_json = re.search(r"\{[\s\S]*\}", raw_out)
            if m_json:
                obj = json.loads(m_json.group(0))
                if isinstance(obj, dict):
                    parsed = obj
    except Exception:
        parsed = None

    if not parsed:
        # Graceful fallback to heuristic classifier
        return classify_route(
            raw_msg,
            role=role,
            team=team,
            is_smalltalk=False,
            local_targets=local_targets,
            use_knowledge=use_knowledge,
            use_enterprise_data=use_enterprise_data,
            use_web_search=use_web_search,
            has_attachments=has_attachments,
            has_history=has_history,
        )

    action = str(parsed.get("action") or "chat").lower().strip()
    crm_target = str(parsed.get("crm_target") or "none").lower().strip()
    web_q = str(parsed.get("web_query") or "").strip()

    # Single explicit @Agent enrichment & B2B grounding
    single_key = team[0]["agent_key"] if len(team) == 1 else ""
    if single_key and action == "web" and not _EXPLICIT_EXTERNAL_WEB_RE.search(nm):
        action = "crm" if single_key in _AGENT_DEFAULT_CRM_TARGETS else "kb"
    elif (
        not single_key
        and use_web_search
        and action in ("kb", "chat")
        and _CURRENT_PUBLIC_INFO_RE.search(nm)
        and not re.search(r"\b(thh|cos-bod|hc-\d+|tc-\d+|st-01|sao khue|bach mai|an phuc|bac nam|phuong dong|quy che)\b", nm)
    ):
        action = "web"
        web_q = web_q or raw_msg

    db_targets: list[str] = []
    if crm_target in _VALID_CRM_TARGETS and use_enterprise_data:
        db_targets.append(crm_target)
    if single_key == "exec_brief" and "board_pack" not in db_targets and use_enterprise_data:
        db_targets.append("board_pack")
    elif single_key == "meeting" and "calendar" not in db_targets and use_enterprise_data:
        db_targets.append("calendar")

    if action == "chat" and not has_attachments:
        is_clean_chat = not db_targets and not export_fmts and not wants_cal_create
        return RouteDecision(
            intent="chat",
            run_kb=False,
            run_web=False,
            run_db_targets=db_targets,
            wants_calendar_create=wants_cal_create,
            export_formats=export_fmts,
            is_smalltalk=is_clean_chat,
            max_tokens=380,
            temperature=0.3,
        )

    if action == "web":
        return RouteDecision(
            intent="external_web",
            run_kb=False,
            run_web=bool(use_web_search),
            web_query=web_q or raw_msg,
            export_formats=export_fmts,
            max_tokens=420,
            temperature=0.2,
        )

    if action == "draft" and (
        _DRAFT_RE.search(nm)
        or any(k in nm for k in ("phieu", "de nghi", "don xin", "tam ung", "dieu xe", "nghi phep", "bao gia nhap"))
    ):
        if "customers" not in db_targets and use_enterprise_data and any(k in nm for k in ("bao gia", "khach", "sao khue", "bach mai", "an phuc", "bac nam")):
            db_targets.append("customers")
        return RouteDecision(
            intent="action_draft",
            run_kb=bool(use_knowledge),
            run_web=False,
            run_db_targets=db_targets,
            wants_draft=True,
            export_formats=export_fmts,
            max_tokens=420,
            temperature=0.15,
        )

    if action == "task":
        return RouteDecision(intent="action_task", run_kb=False, run_web=False, wants_task=True, export_formats=export_fmts, max_tokens=360, temperature=0.15)

    if action == "catalog":
        return RouteDecision(intent="catalog", run_kb=False, run_web=False, wants_catalog=True, export_formats=export_fmts, max_tokens=420, temperature=0.15)

    if action == "crm" or db_targets or wants_cal_create or (single_key in _AGENT_DEFAULT_CRM_TARGETS and action not in ("chat", "draft", "task", "catalog", "web")):
        if not db_targets and use_enterprise_data:
            default_targets = _AGENT_DEFAULT_CRM_TARGETS.get(single_key)
            db_targets = list(default_targets) if default_targets else (list(local_targets) or ["customers"])
        return RouteDecision(
            intent="quote_simulation" if any(k in nm for k in ("mo phong", "cos-bod")) else "enterprise_crm",
            run_kb=bool(use_knowledge) and bool(_INTERNAL_KB_HINT_RE.search(nm)),
            run_web=False,
            run_db_targets=db_targets,
            wants_calendar_create=wants_cal_create,
            export_formats=export_fmts,
            max_tokens=440,
            temperature=0.15,
        )

    # Default: "kb"
    return RouteDecision(
        intent="internal_kb",
        run_kb=bool(use_knowledge),
        run_web=False,
        run_db_targets=db_targets,
        wants_calendar_create=wants_cal_create,
        export_formats=export_fmts,
        max_tokens=420,
        temperature=0.15,
    )


def classify_route(
    raw_msg: str,
    *,
    role: str,
    team: list[dict],
    is_smalltalk: bool,
    local_targets: list[str],
    use_knowledge: bool,
    use_enterprise_data: bool,
    use_web_search: bool,
    has_attachments: bool,
    has_history: bool,
) -> RouteDecision:
    nm = normalize(raw_msg)
    if is_smalltalk and not has_attachments:
        return RouteDecision(
            intent="smalltalk",
            run_kb=False,
            run_web=False,
            is_smalltalk=True,
            max_tokens=220,
            temperature=0.2,
        )

    if role == "staff" and STAFF_CONFIDENTIAL_RE.search(nm):
        return RouteDecision(
            intent="rbac_confidential",
            run_kb=False,
            run_web=False,
            is_rbac_confidential=True,
        )

    if role == "staff" and any(k in nm for k in ("cong no", "no qua han", "misa", "chung tu", "so du no", "thu hoi no")):
        return RouteDecision(
            intent="rbac_debt",
            run_kb=False,
            run_web=False,
            run_db_targets=["customers"] if use_enterprise_data else [],
            is_rbac_debt=True,
        )

    wants_catalog = any(
        k in nm
        for k in ("tai lieu gi", "nhung tai lieu", "danh sach tai lieu", "kho tri thuc co gi", "tra cuu duoc gi", "co tai lieu nao")
    )
    wants_draft = bool(_DRAFT_RE.search(nm)) and not ("mo phong" in nm and "phieu" not in nm and "tao bao gia" not in nm)
    wants_task = any(k in nm for k in ("tao viec", "giao viec", "tao cong viec", "them viec"))
    db_targets = list(local_targets) if use_enterprise_data else []
    is_multi = len(team) >= 2

    has_internal_hint = bool(_INTERNAL_KB_HINT_RE.search(nm)) or is_multi or wants_draft or wants_catalog
    is_external_law_or_news = bool(
        re.search(r"\b(luat |nghi dinh|thong tu|gia vang|ty gia|xu huong|moi nhat|hom nay|tin tuc)\b", nm)
    ) and not re.search(r"\b(cos-bod|hc-\d+|tc-\d+|st-01|thh|sao khue|bach mai|ho so moi thau)\b", nm)

    wants_web = use_web_search and (not has_internal_hint or is_external_law_or_news) and should_auto_search_web(
        raw_msg,
        internal_citations=[],
        local_targets=db_targets,
        wants_draft=wants_draft,
        wants_task=wants_task,
        wants_catalog=wants_catalog,
        has_history=has_history,
    )

    is_creative = bool(_CREATIVE_OR_OFFTOPIC_RE.search(nm))

    # Skip unnecessary RAG on pure external web/law queries or pure creative/translation/off-topic prompts
    run_kb = bool(use_knowledge) and not is_creative and not is_external_law_or_news and (has_internal_hint or not wants_web)

    if is_multi:
        intent = "multi_agent"
    elif wants_draft:
        intent = "action_draft"
    elif wants_task:
        intent = "action_task"
    elif wants_catalog:
        intent = "catalog"
    elif any(k in nm for k in ("mo phong", "cos-bod")):
        intent = "quote_simulation"
    elif db_targets:
        intent = "enterprise_crm"
    elif wants_web:
        intent = "external_web"
    elif has_internal_hint:
        intent = "internal_kb"
    else:
        intent = "general_expertise"

    word_cnt = len(nm.split())
    max_tok = 520 if (is_multi or (not db_targets and not has_internal_hint and word_cnt > 12)) else 420
    temp = 0.15 if (db_targets or has_internal_hint) else 0.25

    return RouteDecision(
        intent=intent,
        run_kb=run_kb,
        run_web=wants_web,
        run_db_targets=db_targets,
        wants_draft=wants_draft,
        wants_task=wants_task,
        wants_catalog=wants_catalog,
        max_tokens=max_tok,
        temperature=temp,
    )
