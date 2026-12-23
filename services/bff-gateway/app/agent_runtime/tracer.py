"""OpenTelemetry-style execution span tracer persisted to AgentRunTrace."""
from __future__ import annotations

import time
import uuid
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import AgentRunTrace


class RunTracer:
    def __init__(self) -> None:
        self.trace_id = uuid.uuid4().hex[:16]
        self._t0 = time.perf_counter()
        self.spans_ms: dict[str, int] = {}

    def record_ms(self, name: str, elapsed_ms: int) -> None:
        self.spans_ms[name] = max(0, int(elapsed_ms))

    def total_ms(self) -> int:
        ms = int(round((time.perf_counter() - self._t0) * 1000))
        self.spans_ms["total_ms"] = ms
        return ms

    async def save(
        self,
        db: AsyncSession,
        *,
        org_id: int,
        user_id: int,
        user_role: str,
        thread_id: int | None,
        intent: str,
        persona: str,
        prompt_preview: str,
        agent_keys: list[str],
        kb_count: int,
        web_count: int,
        prompt_tokens: int,
        completion_tokens: int,
        eval_score: int,
        eval_flags: list[str],
        route_type: str,
        status: str = "ok",
    ) -> None:
        self.total_ms()
        db.add(
            AgentRunTrace(
                trace_id=self.trace_id,
                organization_id=org_id,
                user_id=user_id,
                user_role=user_role,
                thread_id=thread_id,
                intent=intent,
                persona=persona[:120],
                prompt_preview=prompt_preview[:240],
                agent_keys_json=agent_keys,
                spans_json=self.spans_ms,
                kb_count=kb_count,
                web_count=web_count,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                eval_score=eval_score,
                eval_flags_json=eval_flags,
                route_type=route_type,
                status=status,
            )
        )
