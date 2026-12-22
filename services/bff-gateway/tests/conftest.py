import asyncio
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db import SessionLocal
from app.main import app

TEST_PREFIXES = ("Quy trình thử ", "Thu hồi ", "Ghi chú ")


async def _cleanup_sprint5_synthetic() -> None:
    async with SessionLocal() as db:
        await db.execute(text("DELETE FROM quotes WHERE request_id IN (SELECT id FROM service_requests WHERE idempotency_key LIKE 'pytest-%')"))
        await db.execute(text("DELETE FROM approval_records WHERE request_id IN (SELECT id FROM service_requests WHERE idempotency_key LIKE 'pytest-%')"))
        await db.execute(text("DELETE FROM service_requests WHERE idempotency_key LIKE 'pytest-%'"))
        await db.execute(text("DELETE FROM listening_messages WHERE conversation_id IN (SELECT id FROM listening_conversations WHERE external_thread_id LIKE 'pytest-%')"))
        await db.execute(text("DELETE FROM listening_conversations WHERE external_thread_id LIKE 'pytest-%'"))
        await db.execute(text("UPDATE customers SET active_quotes_vnd = 1200000000 WHERE customer_code = 'KH-0002'"))
        await db.commit()


@pytest.fixture(scope="session")
def c():
    """One app instance / event loop for the whole suite (shared async DB engine)."""
    with TestClient(app) as client:
        yield client
        # Move documents created by the tests to the trash so demo data stays clean.
        for email in ("minh@thh.vn", "lan@thh.vn"):
            client.cookies.clear()
            client.post("/api/v1/auth/login", json={"email": email, "password": "RunIn@2026"})
            for d in client.get("/api/v1/documents").json().get("documents", []):
                if d["title"].startswith(TEST_PREFIXES):
                    client.patch(f"/api/v1/documents/{d['id']}/access", json={"is_trashed": True})
        client.portal.call(_cleanup_sprint5_synthetic)
