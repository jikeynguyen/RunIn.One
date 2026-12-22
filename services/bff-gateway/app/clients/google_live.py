"""Live Google Gmail & Calendar readers with automatic OAuth token refresh."""

from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session
from ..crypto import seal, unseal
from ..models import UserConnectedAccount

UNLINKED_HINT = "Bạn chưa liên kết tài khoản Google tại /settings/connections."


async def get_valid_google_token(
    db: AsyncSession, sess: Session
) -> tuple[UserConnectedAccount | None, str]:
    """Return the user's connected Google account and decrypted access token."""
    acc = (
        await db.execute(
            select(UserConnectedAccount).where(
                UserConnectedAccount.organization_id == sess.org.id,
                UserConnectedAccount.user_id == sess.user.id,
                UserConnectedAccount.provider == "google",
                UserConnectedAccount.status == "connected",
            )
        )
    ).scalar_one_or_none()
    if not acc:
        return None, ""
    return acc, unseal(acc.access_token_enc)


async def refresh_google_token(
    db: AsyncSession, acc: UserConnectedAccount, oauth_cfg: dict, cl: httpx.AsyncClient
) -> str:
    """Refresh Google access token using stored refresh_token and persist it."""
    if not acc.refresh_token_enc or not oauth_cfg.get("client_id") or not oauth_cfg.get("client_secret"):
        return ""
    rr = await cl.post(
        "https://oauth2.googleapis.com/token",
        data={
            "client_id": oauth_cfg["client_id"],
            "client_secret": oauth_cfg["client_secret"],
            "refresh_token": unseal(acc.refresh_token_enc),
            "grant_type": "refresh_token",
        },
    )
    if rr.status_code != 200:
        return ""
    new_tok = rr.json().get("access_token") or ""
    if new_tok:
        acc.access_token_enc = seal(new_tok)
        await db.commit()
    return new_tok


async def _authed_get(
    db: AsyncSession,
    acc: UserConnectedAccount,
    token: str,
    oauth_cfg: dict,
    cl: httpx.AsyncClient,
    url: str,
    params: dict,
) -> tuple[httpx.Response, str]:
    resp = await cl.get(url, params=params, headers={"Authorization": f"Bearer {token}"})
    if resp.status_code == 401:
        refreshed = await refresh_google_token(db, acc, oauth_cfg, cl)
        if refreshed:
            token = refreshed
            resp = await cl.get(url, params=params, headers={"Authorization": f"Bearer {token}"})
    return resp, token


async def fetch_gmail_messages(
    db: AsyncSession, sess: Session, oauth_cfg: dict, query: str = "", limit: int = 10
) -> dict:
    """Fetch recent Gmail messages (metadata + snippet) for the current user."""
    limit = min(max(int(limit or 10), 1), 20)
    acc, token = await get_valid_google_token(db, sess)
    if not acc or not token:
        return {"connected": False, "account": "", "emails": [], "hint": UNLINKED_HINT}

    params: dict[str, str | int] = {"maxResults": limit}
    if query and query.strip():
        params["q"] = query.strip()[:200]

    emails: list[dict] = []
    async with httpx.AsyncClient(timeout=15) as cl:
        list_r, token = await _authed_get(
            db, acc, token, oauth_cfg, cl,
            "https://gmail.googleapis.com/gmail/v1/users/me/messages",
            params,
        )
        if list_r.status_code != 200:
            return {
                "connected": True,
                "account": acc.account_label,
                "emails": [],
                "error": f"Gmail API trả lỗi {list_r.status_code}",
            }
        hdrs = {"Authorization": f"Bearer {token}"}
        for item in list_r.json().get("messages", [])[:limit]:
            mr = await cl.get(
                f"https://gmail.googleapis.com/gmail/v1/users/me/messages/{item['id']}",
                params=[("format", "metadata"), ("metadataHeaders", "Subject"), ("metadataHeaders", "From"), ("metadataHeaders", "Date")],
                headers=hdrs,
            )
            if mr.status_code != 200:
                continue
            md = mr.json()
            hmap = {h["name"].lower(): h["value"] for h in md.get("payload", {}).get("headers", [])}
            emails.append({
                "id": item["id"],
                "from": hmap.get("from", acc.account_label)[:150],
                "subject": hmap.get("subject", "(Không tiêu đề)")[:280],
                "date": hmap.get("date", "")[:80],
                "snippet": (md.get("snippet") or "")[:600],
            })
    return {"connected": True, "account": acc.account_label, "emails": emails}


async def fetch_google_calendar(
    db: AsyncSession, sess: Session, oauth_cfg: dict, days: int = 7, limit: int = 15
) -> dict:
    """Fetch upcoming Google Calendar events for the current user."""
    days = min(max(int(days or 7), 1), 30)
    limit = min(max(int(limit or 15), 1), 25)
    acc, token = await get_valid_google_token(db, sess)
    if not acc or not token:
        return {"connected": False, "account": "", "events": [], "hint": UNLINKED_HINT}

    now = datetime.now(timezone.utc)
    params = {
        "singleEvents": "true",
        "orderBy": "startTime",
        "timeMin": now.isoformat(),
        "timeMax": (now + timedelta(days=days)).isoformat(),
        "maxResults": limit,
    }
    events: list[dict] = []
    async with httpx.AsyncClient(timeout=15) as cl:
        cal_r, _ = await _authed_get(
            db, acc, token, oauth_cfg, cl,
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            params,
        )
        if cal_r.status_code != 200:
            return {
                "connected": True,
                "account": acc.account_label,
                "events": [],
                "error": f"Calendar API trả lỗi {cal_r.status_code}",
            }
        for ev in cal_r.json().get("items", [])[:limit]:
            st = ev.get("start", {}).get("dateTime") or ev.get("start", {}).get("date") or ""
            en = ev.get("end", {}).get("dateTime") or ev.get("end", {}).get("date") or ""
            attendees = [a.get("email", "") for a in (ev.get("attendees") or []) if a.get("email")][:8]
            events.append({
                "id": ev.get("id", ""),
                "summary": (ev.get("summary") or "Sự kiện Google Calendar")[:230],
                "start": st,
                "end": en,
                "location": (ev.get("location") or "")[:150],
                "attendees": attendees,
                "html_link": ev.get("htmlLink", ""),
            })
    return {"connected": True, "account": acc.account_label, "events": events}
