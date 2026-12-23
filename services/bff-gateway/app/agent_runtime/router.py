"""Anthropic Routing Pattern: classify intent before running RAG, DB, Web, or LLM."""
from __future__ import annotations

import re
from pydantic import BaseModel, Field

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
    r"bien ban|phe duyet|ho so|du an|phong lab|stem|bao mat|iso 27001|nghi phep|tam ung|dieu xe|gia von|bien loi nhuan)\b"
)


class RouteDecision(BaseModel):
    intent: str = "general_expertise"
    run_kb: bool = True
    run_web: bool = False
    run_db_targets: list[str] = Field(default_factory=list)
    wants_draft: bool = False
    wants_task: bool = False
    wants_catalog: bool = False
    is_smalltalk: bool = False
    is_rbac_confidential: bool = False
    is_rbac_debt: bool = False
    max_tokens: int = 440
    temperature: float = 0.2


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
