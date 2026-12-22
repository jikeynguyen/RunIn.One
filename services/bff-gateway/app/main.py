from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from .clients import agenticos as agenticos_client
from .clients import nocobase as nocobase_client
from .config import settings
from .db import Base, SessionLocal, engine
from .rag import reindex_all_documents
from .routers import admin, auth as auth_router
from .routers import account_links, chat, governance, integrations, knowledge, listening, quotes, suite, workspace
from .seed import seed, seed_knowledge, seed_sprint5
from .seed_enterprise_pack import seed_cos_bod_pack, seed_enterprise_pack
from .seed_suite import seed_suite


@asynccontextmanager
async def lifespan(_: FastAPI):
    async with engine.begin() as conn:
        await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS customer_id INTEGER REFERENCES customers(id)"))
        await conn.execute(text("ALTER TABLE approval_records ADD COLUMN IF NOT EXISTS payload_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb"))
        await conn.execute(text("ALTER TABLE agent_profiles ADD COLUMN IF NOT EXISTS agenticos_agent_id VARCHAR(64) NOT NULL DEFAULT ''"))
        await conn.execute(text(
            "UPDATE approval_records ar SET payload_snapshot = jsonb_build_object('title', sr.title, 'payload', sr.payload) "
            "FROM service_requests sr WHERE ar.request_id = sr.id AND (ar.payload_snapshot IS NULL OR ar.payload_snapshot = '{}'::jsonb)"
        ))
    async with SessionLocal() as db:
        await seed(db)
        await seed_knowledge(db)
        await seed_sprint5(db)
        await seed_suite(db)
        await seed_enterprise_pack(db)
        await seed_cos_bod_pack(db)
        await reindex_all_documents(db)
        await nocobase_client.bootstrap_sync(db)
        await agenticos_client.sync_default_agents(db)
    yield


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
