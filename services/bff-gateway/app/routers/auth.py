from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import COOKIE, Session, get_session, make_token, set_cookie, verify_password
from ..db import get_db
from ..models import AuditLog, Membership, Organization, User

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginBody(BaseModel):
    email: str
    password: str


class SwitchBody(BaseModel):
    organization_id: int


async def memberships(db: AsyncSession, user_id: int):
    rows = (await db.execute(
        select(Membership, Organization).join(Organization, Organization.id == Membership.organization_id)
        .where(Membership.user_id == user_id).order_by(Organization.id))).all()
    return [{"organization_id": o.id, "slug": o.slug, "name": o.name, "org_type": o.org_type, "role": m.role} for m, o in rows]


async def me_payload(db: AsyncSession, sess: Session) -> dict:
    return {
        "user": {"id": sess.user.id, "email": sess.user.email, "full_name": sess.user.full_name,
                 "title": sess.user.title, "department": sess.user.department},
        "organization": {"id": sess.org.id, "slug": sess.org.slug, "name": sess.org.name, "org_type": sess.org.org_type, "domain": sess.org.domain},
        "role": sess.role,
        "organizations": await memberships(db, sess.user.id),
    }


@router.post("/login")
async def login(body: LoginBody, response: Response, db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.email == body.email.strip().lower()))).scalar_one_or_none()
    if not user or not user.is_active or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Email hoặc mật khẩu không đúng")
    ms = (await db.execute(select(Membership).where(Membership.user_id == user.id)
                           .order_by(Membership.is_default.desc(), Membership.id))).scalars().all()
    if not ms:
        raise HTTPException(403, "Tài khoản chưa được gán vào tổ chức nào")
    set_cookie(response, make_token(user.id, ms[0].organization_id))
    db.add(AuditLog(organization_id=ms[0].organization_id, actor_user_id=user.id, actor_role=ms[0].role, action="login"))
    await db.commit()
    org = await db.get(Organization, ms[0].organization_id)
    return await me_payload(db, Session(user=user, org=org, role=ms[0].role))


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/me")
async def me(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    return await me_payload(db, sess)


@router.post("/switch-org")
async def switch_org(body: SwitchBody, response: Response, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    m = (await db.execute(select(Membership).where(Membership.user_id == sess.user.id,
                                                   Membership.organization_id == body.organization_id))).scalar_one_or_none()
    if not m:
        raise HTTPException(403, "Bạn không thuộc tổ chức này")
    org = await db.get(Organization, body.organization_id)
    set_cookie(response, make_token(sess.user.id, org.id))
    db.add(AuditLog(organization_id=org.id, actor_user_id=sess.user.id, actor_role=m.role, action="switch_org"))
    await db.commit()
    return await me_payload(db, Session(user=sess.user, org=org, role=m.role))
