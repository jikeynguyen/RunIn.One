import asyncio
import email
from email.header import decode_header
import imaplib
import re

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session, require_roles
from ..clients import agenticos as agenticos_client
from ..db import get_db
from ..models import AgentProfile, AuditLog, InboxMessage

router = APIRouter()
ADMIN_OR_LEAD = ("lead", "ceo", "admin")

CATALOG = [
    {"key": "imap", "name": "IMAP Email", "badge": "Tích hợp sẵn", "kind": "builtin", "category": "Email",
     "description": "Đọc & đồng bộ hộp thư Gmail / Email doanh nghiệp bằng App Password qua TLS."},
    {"key": "telegram", "name": "Telegram Bot", "badge": "Tích hợp sẵn", "kind": "channel", "category": "Kênh chat",
     "description": "Nhận & trả lời tin nhắn Telegram trực tiếp qua AgenticOS (chế độ Polling chạy ngay)."},
    {"key": "slack", "name": "Slack", "badge": "Tích hợp sẵn", "kind": "builtin", "category": "Kênh chat",
     "description": "Kết nối Slack Workspace bằng Bot/User Token để Agent đọc kênh và phản hồi."},
    {"key": "odoo", "name": "Odoo 19+ ERP", "badge": "Tích hợp sẵn", "kind": "builtin", "category": "ERP & CRM",
     "description": "Nối thẳng Odoo CRM, đơn hàng và kho vận qua JSON-2 API Key."},
    {"key": "github", "name": "GitHub", "badge": "MCP Server", "kind": "mcp", "category": "Kỹ thuật",
     "description": "Tra cứu Issue, Pull Request và mã nguồn thông qua GitHub MCP Server."},
    {"key": "linear", "name": "Linear", "badge": "MCP Server", "kind": "mcp", "category": "Dự án",
     "description": "Tìm kiếm và cập nhật Issue, Sprint trên Linear."},
    {"key": "notion", "name": "Notion", "badge": "MCP Server", "kind": "mcp", "category": "Tri thức",
     "description": "Đọc và tìm kiếm trang tài liệu, database trong Notion Workspace."},
    {"key": "postgres", "name": "PostgreSQL", "badge": "MCP Server", "kind": "mcp", "category": "Dữ liệu",
     "description": "Truy vấn CSDL qua PostgreSQL MCP Server theo quyền chỉ đọc."},
    {"key": "sentry", "name": "Sentry", "badge": "MCP Server", "kind": "mcp", "category": "Giám sát",
     "description": "Tra cứu lỗi production và issue trên Sentry."},
    {"key": "google", "name": "Google Workspace", "badge": "OAuth", "kind": "builtin", "category": "Văn phòng",
     "description": "Gmail, Google Calendar, Drive, Docs & Sheets (cấu hình OAuth Client trên AgenticOS)."},
    {"key": "microsoft", "name": "Microsoft 365", "badge": "OAuth", "kind": "builtin", "category": "Văn phòng",
     "description": "Outlook Mail, Calendar, OneDrive & SharePoint."},
]


def _err_msg(data) -> str:
    if isinstance(data, dict):
        return str(data.get("detail") or data.get("message") or data)
    return str(data)


def _log(db: AsyncSession, sess: Session, action: str, rtype: str, rid: str, meta: dict | None = None):
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action=action, resource_type=rtype, resource_id=rid, metadata_json=meta or {},
    ))


def _decode_mime(raw: str) -> str:
    if not raw:
        return ""
    parts = []
    for chunk, enc in decode_header(raw):
        if isinstance(chunk, bytes):
            parts.append(chunk.decode(enc or "utf-8", errors="replace"))
        else:
            parts.append(str(chunk))
    return "".join(parts).strip()


def _fetch_imap_sample(host: str, port: int, username: str, password: str, folder: str = "INBOX", limit: int = 5) -> list[dict]:
    out: list[dict] = []
    with imaplib.IMAP4_SSL(host, port, timeout=12) as m:
        m.login(username, password)
        m.select(folder, readonly=True)
        _, ids = m.search(None, "ALL")
        seq = (ids[0] or b"").split()[-limit:]
        for num in reversed(seq):
            _, msg_data = m.fetch(num, "(RFC822)")
            if not msg_data or not isinstance(msg_data[0], tuple):
                continue
            msg = email.message_from_bytes(msg_data[0][1])
            subj = _decode_mime(msg.get("Subject", "")) or "(Không tiêu đề)"
            frm = _decode_mime(msg.get("From", "")) or username
            body = ""
            if msg.is_multipart():
                for part in msg.walk():
                    if part.get_content_type() == "text/plain" and not part.get("Content-Disposition"):
                        payload = part.get_payload(decode=True)
                        if payload:
                            body = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
                            break
            else:
                payload = msg.get_payload(decode=True)
                if payload:
                    body = payload.decode(msg.get_content_charset() or "utf-8", errors="replace")
            out.append({"sender": frm[:150], "subject": subj[:280], "body": (body.strip() or subj)[:2000]})
    return out


@router.get("/integrations/overview")
async def integrations_overview(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, *ADMIN_OR_LEAD)
    mcp_conns, bots, imap_acc, slack_acc, odoo_acc = await asyncio.gather(
        agenticos_client.list_mcp_connections(),
        agenticos_client.list_channel_bots(),
        agenticos_client.list_connected_accounts("imap"),
        agenticos_client.list_connected_accounts("slack"),
        agenticos_client.list_connected_accounts("odoo"),
    )
    agents = (await db.execute(select(AgentProfile).where(
        AgentProfile.organization_id == sess.org.id, AgentProfile.enabled == True
    ).order_by(AgentProfile.id))).scalars().all()
    return {
        "agenticos_ready": await agenticos_client.check_health(),
        "catalog": CATALOG,
        "mcp_connections": mcp_conns,
        "connected_accounts": [*imap_acc, *slack_acc, *odoo_acc],
        "channel_bots": bots,
        "agents": [{"agent_key": a.agent_key, "name": a.name, "agenticos_agent_id": a.agenticos_agent_id} for a in agents],
    }


class McpCreate(BaseModel):
    name: str = Field(min_length=1, max_length=32)
    url: str = Field(min_length=8, max_length=2048)
    auth_token: str = ""
    label: str = ""
    catalog_key: str = ""


@router.post("/integrations/mcp")
async def create_mcp(body: McpCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    slug = body.name.strip().lower()
    if not re.match(r"^[a-z0-9][a-z0-9-]{0,31}$", slug):
        raise HTTPException(400, "Slug MCP chỉ gồm chữ thường, số và dấu gạch ngang (tối đa 32 ký tự)")
    st, data = await agenticos_client.create_mcp_connection(
        slug, body.url.strip(), body.auth_token.strip() or None, body.label.strip() or None, body.catalog_key.strip() or None
    )
    if st not in (200, 201):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.mcp_created", "mcp", slug, {"url": body.url.strip()})
    await db.commit()
    return data


@router.post("/integrations/mcp/{conn_id}/test")
async def test_mcp(conn_id: str, sess: Session = Depends(get_session)):
    require_roles(sess, *ADMIN_OR_LEAD)
    st, data = await agenticos_client.test_mcp_connection(conn_id)
    if st != 200:
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    return data


@router.delete("/integrations/mcp/{conn_id}")
async def remove_mcp(conn_id: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.delete_mcp_connection(conn_id)
    if st not in (200, 204):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.mcp_deleted", "mcp", conn_id)
    await db.commit()
    return {"ok": True}


class ImapCreate(BaseModel):
    host: str = Field(min_length=3, max_length=253)
    port: int = 993
    username: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=4096)
    folder: str = "INBOX"
    label: str = ""
    sync_sample: bool = True


@router.post("/integrations/imap")
async def create_imap(body: ImapCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.connect_imap(
        body.host.strip(), body.port, body.username.strip(), body.password, body.folder.strip() or "INBOX", body.label.strip()
    )
    if st not in (200, 201):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    synced = 0
    if body.sync_sample:
        try:
            items = await asyncio.to_thread(_fetch_imap_sample, body.host.strip(), body.port, body.username.strip(), body.password, body.folder.strip() or "INBOX", 5)
            for it in items:
                db.add(InboxMessage(
                    organization_id=sess.org.id, source="mail", sender_name=it["sender"],
                    sender_title=f"IMAP · {body.username.strip()}", subject=it["subject"], body=it["body"], is_unread=True,
                ))
            synced = len(items)
        except Exception:
            synced = 0
    _log(db, sess, "integration.imap_connected", "account", body.username.strip(), {"host": body.host.strip(), "synced": synced})
    await db.commit()
    return {"account": data, "synced_messages": synced}


class SlackCreate(BaseModel):
    token: str = Field(min_length=10, max_length=1000)
    label: str = ""
    write: bool = False


@router.post("/integrations/slack")
async def create_slack(body: SlackCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.connect_slack_token(body.token.strip(), body.label.strip(), body.write)
    if st not in (200, 201):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.slack_connected", "account", body.label.strip() or "slack")
    await db.commit()
    return data


class OdooCreate(BaseModel):
    origin: str = Field(min_length=8, max_length=2048)
    database: str = Field(min_length=1, max_length=255)
    api_key: str = Field(min_length=4, max_length=4096)
    label: str = ""
    write: bool = False


@router.post("/integrations/odoo")
async def create_odoo(body: OdooCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.connect_odoo(body.origin.strip(), body.database.strip(), body.api_key.strip(), body.label.strip(), body.write)
    if st not in (200, 201):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.odoo_connected", "account", body.database.strip())
    await db.commit()
    return data


@router.delete("/integrations/accounts/{account_id}")
async def remove_account(account_id: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.delete_connected_account(account_id)
    if st not in (200, 204):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.account_deleted", "account", account_id)
    await db.commit()
    return {"ok": True}


class TelegramBotCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    token: str = Field(min_length=10, max_length=500)
    agent_key: str = "sales_zalo"


@router.post("/integrations/telegram")
async def create_telegram(body: TelegramBotCreate, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    ag_id = ""
    if body.agent_key:
        ag = (await db.execute(select(AgentProfile).where(
            AgentProfile.organization_id == sess.org.id, AgentProfile.agent_key == body.agent_key
        ))).scalar_one_or_none()
        if ag:
            ag_id = ag.agenticos_agent_id or ""
    st, data = await agenticos_client.create_telegram_bot(body.name.strip(), body.token.strip(), ag_id)
    if st not in (200, 201):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.telegram_connected", "channel_bot", body.name.strip(), {"agent_key": body.agent_key})
    await db.commit()
    return {"bot": data, "bound_agent": body.agent_key if ag_id else ""}


class BotToggle(BaseModel):
    active: bool


@router.patch("/integrations/bots/{bot_id}")
async def patch_bot(bot_id: str, body: BotToggle, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.toggle_channel_bot(bot_id, body.active)
    if st != 200:
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.bot_toggled", "channel_bot", bot_id, {"active": body.active})
    await db.commit()
    return data


@router.delete("/integrations/bots/{bot_id}")
async def remove_bot(bot_id: str, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "ceo", "admin")
    st, data = await agenticos_client.delete_channel_bot(bot_id)
    if st not in (200, 204):
        raise HTTPException(400 if st < 500 else 502, _err_msg(data))
    _log(db, sess, "integration.bot_deleted", "channel_bot", bot_id)
    await db.commit()
    return {"ok": True}
