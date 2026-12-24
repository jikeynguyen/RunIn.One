import asyncio
from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select, text

from .agent_catalog import ensure_prototype_agents
from .auth import Session
from .clients import agenticos as agenticos_client
from .clients import google_live, nocobase as nocobase_client
from .config import settings
from .crypto import unseal
from .db import Base, SessionLocal, engine
from .models import Membership, Organization, User, UserConnectedAccount
from .rag import reindex_all_documents
from .routers import admin, auth as auth_router
from .routers import account_links, cases, chat, governance, integrations, knowledge, listening, quotes, suite, workspace
from .seed import seed, seed_knowledge, seed_sprint5
from .seed_enterprise_pack import seed_cos_bod_pack, seed_enterprise_pack
from .seed_suite import seed_suite


async def _auto_sync_loop():
    """Background 60s loop pulling connected Google accounts into WorkCase."""
    while True:
        await asyncio.sleep(60)
        try:
            async with SessionLocal() as db:
                accs = (
                    await db.execute(
                        select(UserConnectedAccount).where(
                            UserConnectedAccount.provider == "google",
                            UserConnectedAccount.status == "connected",
                        )
                    )
                ).scalars().all()
                for acc in accs:
                    org = await db.get(Organization, acc.organization_id)
                    user = await db.get(User, acc.user_id)
                    mem = (
                        await db.execute(
                            select(Membership).where(
                                Membership.organization_id == acc.organization_id,
                                Membership.user_id == acc.user_id,
                            )
                        )
                    ).scalar_one_or_none()
                    if not org or not user or not mem:
                        continue
                    g_cfg = ((org.settings_json or {}).get("oauth_apps") or {}).get("google") or {}
                    if not g_cfg.get("client_id"):
                        continue
                    sess = Session(user=user, org=org, role=mem.role)
                    g = {"client_id": g_cfg.get("client_id", ""), "client_secret": unseal(g_cfg.get("client_secret_enc", ""))}
                    res = await google_live.fetch_gmail_messages(db, sess, g, limit=5)
                    for em in res.get("emails", []):
                        body_full = (em.get("body") or em.get("snippet") or "")[:4000]
                        if cases.is_promotional_email(em["from"], cases._extract_email(em["from"]), em["subject"], body_full):
                            continue
                        await cases.analyze_and_build_case(
                            db, sess,
                            source_channel="gmail",
                            external_thread_id=em.get("thread_id") or f"gmail:{em['id']}",
                            sender_name=em["from"][:150],
                            sender_email=cases._extract_email(em["from"]),
                            subject=em["subject"][:280],
                            body=body_full,
                        )
                    await db.commit()
        except asyncio.CancelledError:
            break
        except Exception:
            pass


@asynccontextmanager
async def lifespan(_: FastAPI):
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id)"))
        await conn.execute(text("ALTER TABLE approval_records ADD COLUMN IF NOT EXISTS payload_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb"))
        await conn.execute(text("ALTER TABLE agent_profiles ADD COLUMN IF NOT EXISTS agenticos_agent_id VARCHAR(64) NOT NULL DEFAULT ''"))
        await conn.execute(text("ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS files_json JSONB NOT NULL DEFAULT '[]'::jsonb"))
        await conn.execute(text(
            "UPDATE approval_records ar SET payload_snapshot = jsonb_build_object('title', sr.title, 'payload', sr.payload) "
            "FROM service_requests sr WHERE ar.request_id = sr.id AND (ar.payload_snapshot IS NULL OR ar.payload_snapshot = '{}'::jsonb)"
        ))
        await conn.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_doc_chunks_emb_hnsw ON document_chunks USING hnsw (embedding vector_cosine_ops)"
        ))
        await conn.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_doc_chunks_fts_gin ON document_chunks USING gin (to_tsvector('simple', content_normalized))"
        ))
    async with SessionLocal() as db:
        await seed(db)
        await seed_knowledge(db)
        await seed_sprint5(db)
        await seed_suite(db)
        await seed_enterprise_pack(db)
        await seed_cos_bod_pack(db)
        await ensure_prototype_agents(db)
        await reindex_all_documents(db)
        await nocobase_client.bootstrap_sync(db)
        await agenticos_client.sync_default_agents(db)
    bg_task = None if os.getenv("RUNIN_DISABLE_BG_SYNC") == "1" else asyncio.create_task(_auto_sync_loop())
    try:
        yield
    finally:
        if bg_task:
            bg_task.cancel()


app = FastAPI(title="RunIn.One BFF Gateway", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=[o.strip() for o in settings.cors_origins.split(",")],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
app.include_router(auth_router.router, prefix="/api/v1")
app.include_router(workspace.router, prefix="/api/v1")
app.include_router(knowledge.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(quotes.router, prefix="/api/v1")
app.include_router(listening.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
app.include_router(suite.router, prefix="/api/v1")
app.include_router(integrations.router, prefix="/api/v1")
app.include_router(account_links.router, prefix="/api/v1")
app.include_router(governance.router, prefix="/api/v1")
app.include_router(cases.router, prefix="/api/v1")
