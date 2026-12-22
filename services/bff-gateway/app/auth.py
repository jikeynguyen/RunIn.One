from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from .config import settings
from .db import get_db
from .models import Membership, Organization, User

COOKIE = "runin_session"


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt(rounds=10)).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except ValueError:
        return False


def make_token(user_id: int, org_id: int) -> str:
    exp = datetime.now(timezone.utc) + timedelta(hours=settings.session_hours)
    return jwt.encode({"sub": str(user_id), "org": org_id, "exp": exp}, settings.jwt_secret, algorithm="HS256")


def set_cookie(response, token: str) -> None:
    response.set_cookie(COOKIE, token, httponly=True, samesite="lax", secure=settings.cookie_secure,
                        max_age=settings.session_hours * 3600, path="/")


@dataclass
class Session:
    user: User
    org: Organization
    role: str


async def get_session(request: Request, db: AsyncSession = Depends(get_db)) -> Session:
    token = request.cookies.get(COOKIE)
    if not token:
        raise HTTPException(401, "Chưa đăng nhập")
    try:
        data = jwt.decode(token, settings.jwt_secret, algorithms=["HS256"])
        user_id, org_id = int(data["sub"]), int(data["org"])
    except Exception:
        raise HTTPException(401, "Phiên đăng nhập không hợp lệ")
    user = await db.get(User, user_id)
    org = await db.get(Organization, org_id)
    if not user or not user.is_active or not org:
        raise HTTPException(401, "Phiên đăng nhập không hợp lệ")
    # Role always comes from the database membership, never from the client.
    m = (await db.execute(select(Membership).where(Membership.user_id == user_id, Membership.organization_id == org_id))).scalar_one_or_none()
    if not m:
        raise HTTPException(401, "Không còn quyền truy cập tổ chức này")
    return Session(user=user, org=org, role=m.role)


def require_roles(sess: Session, *roles: str) -> None:
    if sess.role not in roles:
        raise HTTPException(403, "Bạn không có quyền thực hiện thao tác này")
