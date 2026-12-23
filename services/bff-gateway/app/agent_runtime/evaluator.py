"""Anthropic Evaluator Pattern: post-generation grounding, RBAC & repetition audit."""
from __future__ import annotations

import re
from pydantic import BaseModel, Field


class EvalResult(BaseModel):
    score: int = 100
    flags: list[str] = Field(default_factory=list)
    sanitized_answer: str


_CIT_RE = re.compile(r"\[(\d+)\]")
_REPEAT_CHAR_RE = re.compile(r"(.)\1{10,}")


def evaluate_response(
    answer: str,
    *,
    role: str,
    citations: list[dict],
    is_smalltalk: bool,
) -> EvalResult:
    text = (answer or "").strip()
    flags: list[str] = []
    score = 100

    # 1. Catch character repetition loops (e.g. "100000000000...")
    m_rep = _REPEAT_CHAR_RE.search(text)
    if m_rep:
        text = text[:m_rep.start()].rstrip(" ,.;:-\n") + "…"
        flags.append("repetition_truncated")
        score -= 15

    # 2. Strip out-of-range or hallucinated [n] citation markers
    valid_nums = {int(c.get("n")) for c in citations if c.get("n") is not None}
    had_bad_cit = False

    def _clean_cit(m: re.Match) -> str:
        nonlocal had_bad_cit
        num = int(m.group(1))
        if num in valid_nums:
            return m.group(0)
        had_bad_cit = True
        return ""

    if not is_smalltalk:
        cleaned = _CIT_RE.sub(_clean_cit, text)
        if had_bad_cit:
            text = re.sub(r"  +", " ", cleaned).strip()
            flags.append("stripped_invalid_citation")
            score -= 5

    # 3. RBAC leak check for staff role
    if role == "staff":
        low = text.lower()
        if "misa-26" in low or "6.200.000" in text:
            flags.append("rbac_sensitive_token_detected")
            score -= 40

    # 4. Empty or abrupt refusal check
    if len(text) < 15:
        flags.append("short_answer")
        score -= 20
    elif any(p in text.lower()[:120] for p in ("tôi không biết", "xin lỗi, tôi không thể trả lời")):
        flags.append("abrupt_refusal")
        score -= 15

    return EvalResult(score=max(0, min(100, score)), flags=flags, sanitized_answer=text)
