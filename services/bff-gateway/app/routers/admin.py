import csv
import io
import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth import Session, get_session, hash_password, require_roles
from ..clients import nocobase as nocobase_client
from ..db import get_db
from ..models import AuditLog, Membership, User
from .workspace import iso

router = APIRouter()

ACTION_LABELS = {
    "seed": "Khởi tạo dữ liệu gốc",
    "login": "Đăng nhập hệ thống",
    "auth.login": "Đăng nhập hệ thống",
    "switch_org": "Chuyển đơn vị làm việc",
    "auth.switch_org": "Chuyển đơn vị làm việc",
    "knowledge.search": "Tra cứu Kho tri thức",
    "app.update": "Cập nhật cấu hình ứng dụng",
    "request.create": "Tạo phiếu / đề nghị mới",
    "request.revise": "Lập phiên bản mới (v2+)",
    "approval.decide": "Quyết định phê duyệt",
    "quote.create": "Lập báo giá nhiều dòng",
    "document.upload": "Tải lên tài liệu Kho tri thức",
    "document.access": "Thay đổi quyền truy cập tài liệu",
    "listening.takeover": "Tiếp quản hội thoại (Dừng AI)",
    "listening.resume": "Khôi phục hỗ trợ AI",
    "listening.send": "Gửi phản hồi khách hàng",
    "listening.link_customer": "Gắn hồ sơ Khách hàng 360°",
    "listening.inbound_drafted": "Nhận tin đến & soạn nháp",
    "listening.inbound_ai_paused": "Nhận tin đến (AI đang tạm dừng)",
    "agent.create": "Tạo Agent mới",
    "agent.update": "Cập nhật mức chủ động Agent",
    "user.create": "Tạo tài khoản nhân sự",
    "user.update": "Cập nhật tài khoản / vai trò",
    "nocobase.sync": "Đồng bộ 2 chiều NocoBase Core",
}


@router.get("/audit-logs")
async def list_audit_logs(
    action: str = "",
    q: str = "",
    limit: int = 100,
    sess: Session = Depends(get_session),
    db: AsyncSession = Depends(get_db),
):
    lim = max(1, min(limit, 500))
    stmt = select(AuditLog).where(AuditLog.organization_id == sess.org.id)
    if sess.role == "staff":
        stmt = stmt.where(AuditLog.actor_user_id == sess.user.id)
    if action.strip():
        stmt = stmt.where(AuditLog.action == action.strip())
    if q.strip():
        pat = f"%{q.strip()}%"
        stmt = stmt.where(or_(AuditLog.resource_id.ilike(pat), AuditLog.action.ilike(pat), AuditLog.resource_type.ilike(pat)))
    rows = (await db.execute(stmt.order_by(AuditLog.id.desc()).limit(lim))).scalars().all()
    users = {u.id: u for u in (await db.execute(select(User))).scalars()}
    items = []
    for r in rows:
        u = users.get(r.actor_user_id) if r.actor_user_id else None
        items.append({
            "id": r.id,
            "action": r.action,
            "action_label": ACTION_LABELS.get(r.action, r.action),
            "actor_name": u.full_name if u else "Hệ thống",
            "actor_email": u.email if u else "",
            "actor_role": r.actor_role or "",
            "resource_type": r.resource_type,
            "resource_id": r.resource_id,
            "metadata": r.metadata_json or {},
            "created_at": iso(r.created_at),
        })
    return {"logs": items, "actions": ACTION_LABELS}


@router.get("/audit-logs/export.csv")
async def export_audit_csv(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "lead", "ceo", "admin")
    rows = (await db.execute(
        select(AuditLog).where(AuditLog.organization_id == sess.org.id).order_by(AuditLog.id.desc()).limit(500)
    )).scalars().all()
    users = {u.id: u for u in (await db.execute(select(User))).scalars()}
    buf = io.StringIO()
    buf.write("\ufeff")  # UTF-8 BOM for Excel Vietnamese compatibility
    w = csv.writer(buf)
    w.writerow(["ID", "Thời gian", "Người thực hiện", "Email", "Vai trò", "Hành động", "Loại tài nguyên", "Mã tài nguyên", "Chi tiết"])
    for r in rows:
        u = users.get(r.actor_user_id) if r.actor_user_id else None
        w.writerow([
            r.id,
            iso(r.created_at) or "",
            u.full_name if u else "Hệ thống",
            u.email if u else "",
            r.actor_role or "",
            ACTION_LABELS.get(r.action, r.action),
            r.resource_type,
            r.resource_id,
            json.dumps(r.metadata_json or {}, ensure_ascii=False),
        ])
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="nhat-ky-kiem-toan-{sess.org.slug}.csv"'},
    )


@router.get("/admin/users")
async def list_org_users(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "admin")
    rows = (await db.execute(
        select(User, Membership)
        .join(Membership, Membership.user_id == User.id)
        .where(Membership.organization_id == sess.org.id)
        .order_by(User.id)
    )).all()
    return {
        "users": [
            {
                "id": u.id, "email": u.email, "full_name": u.full_name,
                "title": u.title, "department": u.department,
                "role": m.role, "is_active": u.is_active,
            }
            for u, m in rows
        ]
    }


class CreateUserBody(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=160)
    title: str = Field(default="", max_length=160)
    department: str = Field(default="", max_length=120)
    role: str = Field(default="staff")
    password: str = Field(min_length=6, max_length=120)


@router.post("/admin/users")
async def create_org_user(body: CreateUserBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "admin")
    if body.role not in ("staff", "lead", "ceo", "admin"):
        raise HTTPException(400, "Vai trò không hợp lệ")
    email = body.email.lower().strip()
    existing = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if existing:
        mem = (await db.execute(select(Membership).where(
            Membership.user_id == existing.id, Membership.organization_id == sess.org.id))).scalar_one_or_none()
        if mem:
            raise HTTPException(409, "Email này đã có tài khoản trong đơn vị")
        u = existing
    else:
        u = User(
            email=email, full_name=body.full_name.strip(), title=body.title.strip(),
            department=body.department.strip(), password_hash=hash_password(body.password), is_active=True,
        )
        db.add(u)
        await db.flush()
    db.add(Membership(user_id=u.id, organization_id=sess.org.id, role=body.role, is_default=True))
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="user.create", resource_type="user", resource_id=email,
        metadata_json={"role": body.role, "department": u.department},
    ))
    await db.commit()
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "title": u.title, "department": u.department, "role": body.role, "is_active": u.is_active}


class UpdateUserBody(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    title: str | None = Field(default=None, max_length=160)
    department: str | None = Field(default=None, max_length=120)
    role: str | None = None
    is_active: bool | None = None
    new_password: str | None = Field(default=None, min_length=6, max_length=120)


@router.patch("/admin/users/{user_id}")
async def update_org_user(user_id: int, body: UpdateUserBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "admin")
    u = await db.get(User, user_id)
    mem = (await db.execute(select(Membership).where(
        Membership.user_id == user_id, Membership.organization_id == sess.org.id))).scalar_one_or_none()
    if not u or not mem:
        raise HTTPException(404, "Không tìm thấy nhân sự trong đơn vị")
    if user_id == sess.user.id and (body.is_active is False or (body.role and body.role != "admin")):
        raise HTTPException(400, "Không thể tự khóa hoặc tự hạ quyền quản trị của chính mình")
    if body.role is not None:
        if body.role not in ("staff", "lead", "ceo", "admin"):
            raise HTTPException(400, "Vai trò không hợp lệ")
        mem.role = body.role
    if body.full_name is not None:
        u.full_name = body.full_name.strip()
    if body.title is not None:
        u.title = body.title.strip()
    if body.department is not None:
        u.department = body.department.strip()
    if body.is_active is not None:
        u.is_active = body.is_active
    if body.new_password:
        u.password_hash = hash_password(body.new_password)
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="user.update", resource_type="user", resource_id=u.email,
        metadata_json={"role": mem.role, "is_active": u.is_active},
    ))
    await db.commit()
    return {"id": u.id, "email": u.email, "full_name": u.full_name, "title": u.title, "department": u.department, "role": mem.role, "is_active": u.is_active}


@router.post("/admin/sync-nocobase")
async def sync_nocobase_now(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    require_roles(sess, "lead", "ceo", "admin")
    res = await nocobase_client.sync_two_way(db, sess.org.id)
    db.add(AuditLog(
        organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role,
        action="nocobase.sync", resource_type="nocobase", resource_id=str(sess.org.id),
        metadata_json=res,
    ))
    await db.commit()
    return {"ok": True, **res}
