import asyncio
import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..models import AgentProfile

DEFAULT_MAP = {
    "sales_zalo": "Tư vấn Zalo OA",
    "finance_misa": "Đối soát MISA",
    "tender_docs": "Trợ lý Đấu thầu",
    "exec_brief": "Trợ lý Ban Giám đốc",
}


def _headers() -> dict[str, str]:
    return {"Authorization": f"Bearer {settings.agenticos_api_key}"} if settings.agenticos_api_key else {}


async def check_health() -> bool:
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            r = await cl.get(settings.agenticos_url.rstrip("/") + "/api/v1/health")
            return r.status_code == 200
    except Exception:
        return False


async def list_agents() -> list[dict]:
    if not settings.agenticos_api_key:
        return []
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            r = await cl.get(settings.agenticos_url.rstrip("/") + "/api/v1/agents", headers=_headers())
            if r.status_code == 200:
                return r.json().get("items", [])
    except Exception:
        pass
    return []


async def get_default_model_profile_id() -> str | None:
    if not settings.agenticos_api_key:
        return None
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            r = await cl.get(settings.agenticos_url.rstrip("/") + "/api/v1/providers/model-profiles", headers=_headers())
            if r.status_code == 200:
                items = r.json().get("items", [])
                for p in items:
                    if "LiteLLM" in (p.get("label") or ""):
                        return p.get("id")
                if items:
                    return items[0].get("id")
    except Exception:
        pass
    return None


async def create_and_publish_agent(name: str, description: str, instructions: str) -> str:
    if not settings.agenticos_api_key:
        return ""
    profile_id = await get_default_model_profile_id()
    spec = {
        "name": name[:80],
        "description": (description or name)[:400],
        "instructions": instructions or f"Bạn là trợ lý {name}. Trả lời tiếng Việt ngắn gọn, chính xác.",
    }
    if profile_id:
        spec["model_profile_id"] = profile_id
    try:
        async with httpx.AsyncClient(timeout=8) as cl:
            r = await cl.post(
                settings.agenticos_url.rstrip("/") + "/api/v1/agents",
                headers=_headers(),
                json={"spec": spec, "from_starter": True},
            )
            if r.status_code not in (200, 201):
                return ""
            aid = r.json().get("id", "")
            if aid:
                await cl.post(
                    f"{settings.agenticos_url.rstrip('/')}/api/v1/agents/{aid}/publish",
                    headers=_headers(),
                    json={"note": "Tạo từ RunIn.One Workspace"},
                )
            return aid
    except Exception:
        return ""


async def archive_or_delete_agent(agenticos_agent_id: str) -> None:
    if not settings.agenticos_api_key or not agenticos_agent_id:
        return
    try:
        async with httpx.AsyncClient(timeout=5) as cl:
            await cl.delete(
                f"{settings.agenticos_url.rstrip('/')}/api/v1/agents/{agenticos_agent_id}",
                headers=_headers(),
            )
    except Exception:
        pass


async def run_agent(agenticos_agent_id: str, prompt: str) -> dict:
    if not settings.agenticos_api_key or not agenticos_agent_id:
        raise RuntimeError("Agent chưa được gắn với AgenticOS Runtime")
    base = settings.agenticos_url.rstrip("/")
    async with httpx.AsyncClient(timeout=60) as cl:
        r = await cl.post(
            f"{base}/api/v1/agents/{agenticos_agent_id}/run",
            headers={**_headers(), "Prefer": "respond-async"},
            json={"prompt": prompt},
        )
        if r.status_code == 200:
            return r.json()
        if r.status_code != 202:
            raise RuntimeError(f"AgenticOS trả lỗi {r.status_code}: {r.text[:200]}")
        req_id = r.json().get("id")
        for _ in range(90):
            await asyncio.sleep(0.5)
            pr = await cl.get(f"{base}/api/v1/run-requests/{req_id}", headers=_headers())
            if pr.status_code != 200:
                continue
            body = pr.json()
            if body.get("result"):
                return body["result"]
            st = str(body.get("status") or "").lower()
            if st in ("failed", "cancelled", "error"):
                raise RuntimeError(str(body.get("error") or f"AgenticOS run {st}"))
        raise RuntimeError("Hết thời gian chờ AgenticOS xử lý")


async def sync_default_agents(db: AsyncSession) -> None:
    items = await list_agents()
    if not items:
        return
    by_name = {a.get("name"): a.get("id") for a in items if a.get("id")}
    rows = (await db.execute(select(AgentProfile))).scalars().all()
    changed = False
    for row in rows:
        target = DEFAULT_MAP.get(row.agent_key)
        if target and target in by_name and row.agenticos_agent_id != by_name[target]:
            row.agenticos_agent_id = by_name[target]
            changed = True
    if changed:
        await db.commit()


# ---------------------------------------------------------------- Admin JWT bridge (Integrations, MCP, Channels)
_admin_token_cache: str = ""


async def _get_admin_token(force_refresh: bool = False) -> str:
    global _admin_token_cache
    if _admin_token_cache and not force_refresh:
        return _admin_token_cache
    if not settings.agenticos_admin_email or not settings.agenticos_admin_password:
        return ""
    try:
        async with httpx.AsyncClient(timeout=8) as cl:
            r = await cl.post(
                settings.agenticos_url.rstrip("/") + "/api/v1/auth/login",
                data={"username": settings.agenticos_admin_email, "password": settings.agenticos_admin_password},
            )
            if r.status_code == 200:
                _admin_token_cache = r.json().get("access_token", "")
                return _admin_token_cache
    except Exception:
        pass
    return ""


async def _admin_req(method: str, path: str, json_body: dict | None = None, params: dict | None = None, timeout: int = 12) -> tuple[int, dict | list | str]:
    tok = await _get_admin_token()
    if not tok:
        return 503, "Chưa cấu hình tài khoản quản trị AgenticOS"
    url = settings.agenticos_url.rstrip("/") + "/api/v1" + path
    async with httpx.AsyncClient(timeout=timeout) as cl:
        r = await cl.request(method, url, headers={"Authorization": f"Bearer {tok}"}, json=json_body, params=params)
        if r.status_code == 401:
            tok = await _get_admin_token(force_refresh=True)
            if tok:
                r = await cl.request(method, url, headers={"Authorization": f"Bearer {tok}"}, json=json_body, params=params)
        if r.status_code == 204:
            return 204, {}
        try:
            return r.status_code, r.json()
        except Exception:
            return r.status_code, r.text[:300]


async def list_mcp_connections() -> list[dict]:
    st, data = await _admin_req("GET", "/mcp-connections")
    return data.get("items", []) if st == 200 and isinstance(data, dict) else []


async def create_mcp_connection(name: str, url: str, auth_token: str | None = None, label: str | None = None, catalog_key: str | None = None) -> tuple[int, dict | str]:
    payload: dict = {"name": name, "url": url, "is_enabled": True}
    if auth_token:
        payload["auth_token"] = auth_token
    if label:
        payload["label"] = label
    if catalog_key:
        payload["catalog_key"] = catalog_key
    st, data = await _admin_req("POST", "/mcp-connections", json_body=payload)
    return st, data


async def test_mcp_connection(conn_id: str) -> tuple[int, dict | str]:
    return await _admin_req("POST", f"/mcp-connections/{conn_id}/test", timeout=20)


async def delete_mcp_connection(conn_id: str) -> tuple[int, dict | str]:
    return await _admin_req("DELETE", f"/mcp-connections/{conn_id}")


async def list_connected_accounts(provider: str) -> list[dict]:
    st, data = await _admin_req("GET", "/connected-accounts", params={"provider": provider})
    return data.get("items", []) if st == 200 and isinstance(data, dict) else []


async def connect_imap(host: str, port: int, username: str, password: str, folder: str = "INBOX", label: str = "") -> tuple[int, dict | str]:
    return await _admin_req("POST", "/connected-accounts/imap", json_body={
        "credential": {"host": host, "port": port, "username": username, "password": password, "folder": folder},
        "label": label,
    }, timeout=20)


async def connect_slack_token(token: str, label: str = "", write: bool = False) -> tuple[int, dict | str]:
    return await _admin_req("POST", "/connected-accounts/slack/token", json_body={"token": token, "label": label, "write": write})


async def connect_odoo(origin: str, database: str, api_key: str, label: str = "", write: bool = False) -> tuple[int, dict | str]:
    return await _admin_req("POST", "/connected-accounts/odoo", json_body={
        "credential": {"origin": origin, "database": database, "api_key": api_key},
        "label": label,
        "write": write,
    }, timeout=20)


async def delete_connected_account(account_id: str) -> tuple[int, dict | str]:
    return await _admin_req("DELETE", f"/connected-accounts/{account_id}")


async def list_channel_bots() -> list[dict]:
    st, data = await _admin_req("GET", "/channels/bots")
    return data.get("items", []) if st == 200 and isinstance(data, dict) else []


async def create_telegram_bot(name: str, token: str, agenticos_agent_id: str = "") -> tuple[int, dict | str]:
    st, data = await _admin_req("POST", "/channels/bots", json_body={
        "platform": "telegram",
        "name": name,
        "token": token,
        "webhook_mode": False,
        "access_policy": {"mode": "open", "rate_limit_rpm": 20},
    }, timeout=20)
    if st not in (200, 201) or not isinstance(data, dict):
        return st, data
    bot_id = data.get("id")
    if bot_id:
        await _admin_req("POST", f"/channels/bots/{bot_id}/activate")
        if agenticos_agent_id:
            await _admin_req("POST", f"/agents/{agenticos_agent_id}/exposures", json_body={"channel_bot_id": bot_id})
    return st, data


async def toggle_channel_bot(bot_id: str, active: bool) -> tuple[int, dict | str]:
    action = "activate" if active else "deactivate"
    return await _admin_req("POST", f"/channels/bots/{bot_id}/{action}")


async def delete_channel_bot(bot_id: str) -> tuple[int, dict | str]:
    return await _admin_req("DELETE", f"/channels/bots/{bot_id}")
