"""Mem0-style deterministic structured thread memory (zero extra LLM cost)."""
from __future__ import annotations

import re
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import ThreadMemoryFact

_VOUCHER_RE = re.compile(r"\bMISA-\d{3,6}-\d{2,4}\b", re.IGNORECASE)
_CODE_RE = re.compile(r"\b(?:KH|BG|MH|DX|TU|NP|HS|COS-BOD|HC|ST)-\d{2,4}\b", re.IGNORECASE)
_VND_RE = re.compile(r"\b\d{1,3}(?:[.,]\d{3})+\s*(?:đ|đồng|vnd)\b", re.IGNORECASE)


async def load_thread_memory(db: AsyncSession, thread_id: int) -> str:
    row = (
        await db.execute(select(ThreadMemoryFact).where(ThreadMemoryFact.thread_id == thread_id))
    ).scalar_one_or_none()
    if not row or not row.summary_text:
        return ""
    return row.summary_text[:450]


async def extract_and_save_thread_memory(
    db: AsyncSession,
    *,
    org_id: int,
    thread_id: int,
    role: str,
    user_msg: str,
    assistant_msg: str,
    parsed_customers: list[dict] | None = None,
    draft: dict | None = None,
) -> None:
    existing = (
        await db.execute(select(ThreadMemoryFact).where(ThreadMemoryFact.thread_id == thread_id))
    ).scalar_one_or_none()
    facts: dict = dict(existing.facts_json or {}) if existing else {}

    customers = list(facts.get("customers") or [])
    drafts = list(facts.get("drafts") or [])

    if parsed_customers:
        for c in parsed_customers[:6]:
            cname = str(c.get("name") or "").strip()
            ccode = str(c.get("customer_code") or "").strip()
            if not cname:
                continue
            if role != "staff" and (c.get("debt_overdue_vnd") or 0) > 0:
                mv = ", ".join(str(v.get("code") or "") for v in (c.get("misa_vouchers") or []) if v.get("code"))
                entry = (
                    f"{cname} ({ccode}): tổng nợ {int(c.get('debt_total_vnd') or 0):,}đ, "
                    f"quá hạn {int(c.get('debt_overdue_vnd') or 0):,}đ"
                    + (f" [chứng từ: {mv}]" if mv else "")
                ).replace(",", ".")
            else:
                entry = f"{cname} ({ccode})"
            if entry not in customers:
                customers.append(entry)

    if draft and draft.get("request_code"):
        dc = f"{draft['request_code']} ({draft.get('title', '')[:60]})"
        if dc not in drafts:
            drafts.append(dc)

    facts["customers"] = customers[-6:]
    facts["drafts"] = drafts[-6:]

    parts = []
    if facts["customers"]:
        parts.append("Khách hàng đang trao đổi: " + "; ".join(facts["customers"]))
    if facts["drafts"]:
        parts.append("Phiếu nháp đã tạo trong hội thoại: " + ", ".join(facts["drafts"]))
    summary = "\n".join(parts)

    if existing:
        existing.facts_json = facts
        existing.summary_text = summary
    else:
        db.add(
            ThreadMemoryFact(
                organization_id=org_id,
                thread_id=thread_id,
                facts_json=facts,
                summary_text=summary,
            )
        )
    await db.flush()
