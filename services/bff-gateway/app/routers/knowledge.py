from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from .. import storage
from ..auth import Session, get_session
from ..db import get_db
from ..models import AuditLog, Document, DocumentChunk, DocumentVersion, KnowledgeCollection, User
from ..rag import MANAGERS, can_read, hybrid_search, ingest_version, readable_documents

router = APIRouter()
ALL_ROLES = ["staff", "lead", "ceo", "admin"]
LEVELS = ("public", "internal", "sensitive", "confidential")
SCOPES = ("org", "dept", "project", "personal")


def default_roles(level: str) -> list[str]:
    return list(MANAGERS) if level in ("sensitive", "confidential") else list(ALL_ROLES)


def doc_dict(d: Document, coll: dict, owners: dict) -> dict:
    return {"id": d.id, "title": d.title, "filename": d.filename, "collection_id": d.collection_id,
            "collection_name": coll.get(d.collection_id, ""), "scope": d.scope, "security_level": d.security_level,
            "allowed_roles": d.allowed_roles, "issuer": d.issuer, "effective_date": d.effective_date,
            "version": f"v{d.current_version}.0", "current_version": d.current_version, "index_status": d.index_status,
            "owner": owners.get(d.owner_user_id, ""), "owner_user_id": d.owner_user_id,
            "updated_at": d.updated_at.isoformat() if d.updated_at else None}


async def lookups(db: AsyncSession, org_id: int):
    colls = {c.id: c.name for c in (await db.execute(select(KnowledgeCollection).where(KnowledgeCollection.organization_id == org_id))).scalars()}
    owners = {u.id: u.full_name for u in (await db.execute(select(User))).scalars()}
    return colls, owners


async def load_doc(db: AsyncSession, sess: Session, doc_id: int) -> Document:
    d = await db.get(Document, doc_id)
    if not d or d.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy tài liệu")
    if not can_read(d, sess.org.id, sess.user.id, sess.role):
        raise HTTPException(403, "Bạn không có quyền đọc tài liệu này")
    return d


# ------------------------------------------------------------ collections
def collection_visible(c: KnowledgeCollection, sess: Session) -> bool:
    if c.scope == "personal":
        return c.owner_user_id == sess.user.id
    return not c.allowed_roles or sess.role in c.allowed_roles


@router.get("/knowledge/collections")
async def list_collections(sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    cols = [c for c in (await db.execute(select(KnowledgeCollection).where(KnowledgeCollection.organization_id == sess.org.id)
                                         .order_by(KnowledgeCollection.id))).scalars() if collection_visible(c, sess)]
    docs = await readable_documents(db, sess)
    return {"collections": [{"id": c.id, "slug": c.slug, "name": c.name, "description": c.description, "scope": c.scope,
                             "doc_count": sum(1 for d in docs if d.collection_id == c.id)} for c in cols]}


class CollectionBody(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default="", max_length=300)


@router.post("/knowledge/collections")
async def create_collection(body: CollectionBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    personal = sess.role == "staff"
    base = "".join(ch if ch.isalnum() else "-" for ch in body.name.lower()).strip("-")[:40] or "bo"
    n = (await db.execute(select(func.count()).select_from(KnowledgeCollection).where(KnowledgeCollection.organization_id == sess.org.id))).scalar_one()
    c = KnowledgeCollection(organization_id=sess.org.id, slug=f"{base}-{n + 1}", name=body.name, description=body.description,
                            scope="personal" if personal else "dept", owner_user_id=sess.user.id if personal else None,
                            allowed_roles=[] if personal else list(ALL_ROLES))
    db.add(c)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="collection.create", resource_type="collection", resource_id=c.slug))
    await db.commit()
    return {"id": c.id, "name": c.name, "scope": c.scope}


# --------------------------------------------------------------- documents
@router.get("/documents")
async def list_documents(collection_id: int | None = None, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    docs = await readable_documents(db, sess)
    if collection_id is not None:
        docs = [d for d in docs if d.collection_id == collection_id]
    colls, owners = await lookups(db, sess.org.id)
    return {"documents": [doc_dict(d, colls, owners) for d in docs], "can_manage": sess.role in MANAGERS}


@router.post("/documents/upload")
async def upload(file: UploadFile | None = File(default=None), text_content: str = Form(default=""), title: str = Form(default=""),
                 collection_id: int | None = Form(default=None), scope: str = Form(default="personal"),
                 security_level: str = Form(default="internal"), issuer: str = Form(default=""),
                 effective_date: str = Form(default=""), document_id: int | None = Form(default=None),
                 sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    if scope not in SCOPES or security_level not in LEVELS:
        raise HTTPException(400, "Phạm vi hoặc mức bảo mật không hợp lệ")
    if file is not None and file.filename:
        data, filename, mime = await file.read(), file.filename, file.content_type or "application/octet-stream"
        if len(data) > 25 * 1024 * 1024:
            raise HTTPException(400, "Tệp quá lớn (tối đa 25 MB)")
    elif text_content.strip():
        data, filename, mime = text_content.encode(), f"{(title or 'van-ban').strip()[:60]}.md", "text/markdown"
    else:
        raise HTTPException(400, "Hãy chọn tệp hoặc dán nội dung văn bản")

    if document_id:  # new version of an existing document
        doc = await load_doc(db, sess, document_id)
        if not (sess.role in MANAGERS or doc.owner_user_id == sess.user.id):
            raise HTTPException(403, "Bạn không có quyền tải bản mới cho tài liệu này")
        doc.current_version += 1
        action = "document.version"
    else:
        if sess.role == "staff" and scope != "personal":
            raise HTTPException(403, "Nhân viên chỉ tải tài liệu cá nhân. Gửi Trưởng phòng để đưa vào kho chung.")
        if security_level == "confidential" and sess.role not in MANAGERS:
            raise HTTPException(403, "Chỉ Trưởng phòng trở lên được đặt mức Mật")
        if collection_id is not None:
            c = await db.get(KnowledgeCollection, collection_id)
            if not c or c.organization_id != sess.org.id or not collection_visible(c, sess):
                raise HTTPException(404, "Không tìm thấy bộ tri thức")
        doc = Document(organization_id=sess.org.id, collection_id=collection_id, title=(title or filename).strip()[:300], filename=filename,
                       scope=scope, security_level=security_level, allowed_roles=[] if scope == "personal" else default_roles(security_level),
                       owner_user_id=sess.user.id, issuer=issuer[:200], effective_date=effective_date[:32], current_version=1)
        db.add(doc)
        await db.flush()
        action = "document.upload"
    try:
        chunks = await ingest_version(db, doc, sess.user.id, filename, data, mime)
    except ValueError as e:
        await db.rollback()
        raise HTTPException(400, str(e))
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action=action,
                    resource_type="document", resource_id=str(doc.id), metadata_json={"version": doc.current_version, "chunks": chunks}))
    await db.commit()
    await db.refresh(doc)
    colls, owners = await lookups(db, sess.org.id)
    return {"document": doc_dict(doc, colls, owners), "chunk_count": chunks}


@router.get("/documents/{doc_id}")
async def get_document(doc_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    d = await load_doc(db, sess, doc_id)
    chunks = (await db.execute(select(DocumentChunk).where(DocumentChunk.document_id == d.id, DocumentChunk.version_number == d.current_version)
                               .order_by(DocumentChunk.chunk_index))).scalars().all()
    versions = (await db.execute(select(DocumentVersion).where(DocumentVersion.document_id == d.id).order_by(DocumentVersion.version_number.desc()))).scalars().all()
    colls, owners = await lookups(db, sess.org.id)
    can_manage = sess.role in MANAGERS or (d.scope == "personal" and d.owner_user_id == sess.user.id)
    return {**doc_dict(d, colls, owners), "can_manage": can_manage,
            "sections": [{"chunk_index": c.chunk_index, "section_title": c.section_title, "location_label": c.location_label, "content": c.content} for c in chunks],
            "versions": [{"version": f"v{v.version_number}.0", "byte_size": v.byte_size, "created_at": v.created_at.isoformat() if v.created_at else None} for v in versions]}


@router.get("/documents/{doc_id}/download")
async def download(doc_id: int, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    d = await load_doc(db, sess, doc_id)
    v = (await db.execute(select(DocumentVersion).where(DocumentVersion.document_id == d.id, DocumentVersion.version_number == d.current_version))).scalar_one_or_none()
    if not v:
        raise HTTPException(404, "Không có bản tệp gốc")
    if v.s3_key:
        data = await storage.get_bytes(v.s3_key)
    else:
        data = v.raw_text.encode()
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="document.download", resource_type="document", resource_id=str(d.id)))
    await db.commit()
    from urllib.parse import quote
    return Response(content=data, media_type=d.mime_type or "application/octet-stream",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(d.filename or 'tai-lieu')}"})


class AccessPatch(BaseModel):
    allowed_roles: list[str] | None = None
    security_level: str | None = None
    is_trashed: bool | None = None
    collection_id: int | None = None


@router.patch("/documents/{doc_id}/access")
async def patch_access(doc_id: int, body: AccessPatch, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    d = await db.get(Document, doc_id)
    if not d or d.organization_id != sess.org.id:
        raise HTTPException(404, "Không tìm thấy tài liệu")
    owner_personal = d.scope == "personal" and d.owner_user_id == sess.user.id
    if not (sess.role in MANAGERS or owner_personal):
        raise HTTPException(403, "Bạn không có quyền thay đổi tài liệu này")
    changes = body.model_dump(exclude_unset=True)
    if "allowed_roles" in changes:
        d.allowed_roles = [r for r in (changes["allowed_roles"] or []) if r in ALL_ROLES]
    if "security_level" in changes:
        if changes["security_level"] not in LEVELS:
            raise HTTPException(400, "Mức bảo mật không hợp lệ")
        d.security_level = changes["security_level"]
    if "is_trashed" in changes:
        d.is_trashed = bool(changes["is_trashed"])
    if "collection_id" in changes:
        d.collection_id = changes["collection_id"]
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="document.access",
                    resource_type="document", resource_id=str(d.id), metadata_json=changes))
    await db.commit()
    await db.refresh(d)
    colls, owners = await lookups(db, sess.org.id)
    return doc_dict(d, colls, owners)


class SearchBody(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    collection_id: int | None = None
    document_ids: list[int] | None = None
    limit: int = Field(default=6, ge=1, le=12)


@router.post("/knowledge/search")
async def search(body: SearchBody, sess: Session = Depends(get_session), db: AsyncSession = Depends(get_db)):
    res = await hybrid_search(db, sess, body.query, body.collection_id, body.document_ids, body.limit)
    db.add(AuditLog(organization_id=sess.org.id, actor_user_id=sess.user.id, actor_role=sess.role, action="knowledge.search",
                    resource_type="search", metadata_json={"hits": len(res["citations"]), "docs": res["searched_doc_count"]}))
    await db.commit()
    return res
