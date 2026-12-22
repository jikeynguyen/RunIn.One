"""Document parsing, embeddings, access control and hybrid (pgvector + keyword) search."""
import asyncio
import hashlib
import io
import math
import re
import unicodedata

from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from . import storage
from .config import settings
from .models import Document, DocumentChunk, DocumentVersion, Organization

DIM = 384
UNSUPPORTED = "Định dạng chưa hỗ trợ. Vui lòng tải PDF, Word (.docx), Excel (.xlsx), Markdown hoặc văn bản."
HEADING = re.compile(r"^(điều|mục|chương|bước|phần)\s+\d+", re.IGNORECASE)
STOP = set("la va cua co bao nhieu toi da duoc cho the nao khi tren trong mot cac nhung nay do thi ma de voi tu den ve gi sao nhu muc dieu buoc chuong phan".split())
SENSITIVE_LEVELS = ("sensitive", "confidential")
MANAGERS = ("lead", "ceo", "admin")


def normalize(s: str) -> str:
    s = unicodedata.normalize("NFD", s.lower().replace("đ", "d"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def tokens(s: str) -> list[str]:
    return [t for t in re.findall(r"\w+", normalize(s)) if len(t) > 1]


# ------------------------------------------------------------------ parsing
Section = tuple[str, str, str]  # title, location, content


def _split_markdown(text: str) -> list[Section]:
    out: list[Section] = []
    title, buf = "Nội dung", []

    def flush():
        body = "\n".join(buf).strip()
        if body:
            out.append((title, title, body))

    for line in text.splitlines():
        plain = line.strip().lstrip("#").strip().strip("*").strip()
        is_h = line.lstrip().startswith("#") or bool(HEADING.match(plain))
        if is_h and plain:
            flush()
            buf.clear()
            title = plain
        else:
            buf.append(line)
    flush()
    return out or [("Nội dung", "Nội dung", text.strip())]


def extract_sections(filename: str, data: bytes) -> list[Section]:
    name = filename.lower()
    if name.endswith((".md", ".markdown", ".txt")):
        return _split_markdown(data.decode("utf-8", errors="replace"))
    if name.endswith(".pdf"):
        import fitz
        doc = fitz.open(stream=data, filetype="pdf")
        out: list[Section] = []
        for n, page in enumerate(doc, 1):
            text = (page.get_text("text") or "").strip()
            try:
                tables = page.find_tables()
                t_lines: list[str] = []
                for tb in tables.tables:
                    for row in tb.extract():
                        line = " | ".join((c or "").strip() for c in row)
                        if line.strip(" |"):
                            t_lines.append(line)
                if t_lines:
                    text = (text + "\n" + "\n".join(t_lines)).strip()
            except Exception:
                pass
            loc_label = f"Trang {n}"
            if len(text) < 30:
                try:
                    import pytesseract
                    from PIL import Image
                    pix = page.get_pixmap(dpi=200)
                    img = Image.open(io.BytesIO(pix.tobytes("png")))
                    ocr_text = (pytesseract.image_to_string(img, lang="vie+eng") or "").strip()
                    if ocr_text:
                        text = ocr_text
                        loc_label = f"Trang {n} (OCR)"
                except Exception:
                    pass
            if text:
                for t, _, body in _split_markdown(text):
                    out.append((t if t != "Nội dung" else loc_label, loc_label, body))
        if not out:
            raise ValueError("Tệp PDF không có chữ hoặc ảnh đọc được.")
        return out
    if name.endswith(".docx"):
        from docx import Document as Docx
        d = Docx(io.BytesIO(data))
        out, title, buf = [], "Nội dung", []
        for p in d.paragraphs:
            if (p.style.name or "").lower().startswith("heading") and p.text.strip():
                if buf:
                    out.append((title, title, "\n".join(buf)))
                title, buf = p.text.strip(), []
            elif p.text.strip():
                buf.append(p.text.strip())
        for t in d.tables:
            for row in t.rows:
                buf.append(" | ".join(c.text.strip() for c in row.cells))
        if buf:
            out.append((title, title, "\n".join(buf)))
        return out
    if name.endswith(".xlsx"):
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        out = []
        for ws in wb.worksheets:
            rows = [" | ".join("" if v is None else str(v) for v in r) for r in ws.iter_rows(values_only=True)]
            rows = [r for r in rows if r.strip(" |")]
            for i in range(0, len(rows), 25):
                out.append((f"Trang tính {ws.title}", f"Trang tính {ws.title}, dòng {i + 1}–{min(i + 25, len(rows))}", "\n".join(rows[i:i + 25])))
        return out
    raise ValueError(UNSUPPORTED)


def split_long(sections: list[Section], limit: int = 900) -> list[Section]:
    out: list[Section] = []
    for title, loc, body in sections:
        if len(body) <= limit:
            out.append((title, loc, body))
            continue
        parts, cur = [], ""
        for para in body.split("\n"):
            if cur and len(cur) + len(para) > limit:
                parts.append(cur)
                cur = ""
            cur += para + "\n"
        if cur.strip():
            parts.append(cur)
        for i, part in enumerate(parts, 1):
            out.append((title, f"{loc} (phần {i})", part.strip()))
    return out


# --------------------------------------------------------------- embeddings
def _hash_embed(text: str) -> list[float]:
    v = [0.0] * DIM
    for tok in tokens(text):
        feats = [(tok, 1.0)] + [(tok[i:i + 3], 0.4) for i in range(max(0, len(tok) - 2))]
        for f, w in feats:
            h = int.from_bytes(hashlib.blake2b(f.encode(), digest_size=8).digest(), "big")
            v[h % DIM] += w if (h >> 40) & 1 else -w
    n = math.sqrt(sum(x * x for x in v)) or 1.0
    return [x / n for x in v]


_EMBEDDER = None
_EMBED_FAILED = False


def _get_embedder():
    global _EMBEDDER, _EMBED_FAILED
    if _EMBEDDER is not None or _EMBED_FAILED:
        return _EMBEDDER
    try:
        from fastembed import TextEmbedding
        _EMBEDDER = TextEmbedding(model_name=settings.local_embed_model)
    except Exception:
        _EMBED_FAILED = True
    return _EMBEDDER


def embed_text(text: str, is_query: bool = False) -> list[float]:
    embedder = _get_embedder()
    if embedder is not None:
        prefix = "query: " if is_query else "passage: "
        vec = next(embedder.embed([prefix + text[:6000]]))
        return [float(x) for x in vec]
    return _hash_embed(text)


# ----------------------------------------------------------------- ingestion
async def ingest_version(db: AsyncSession, doc: Document, uploader_id: int, filename: str, data: bytes, mime: str) -> int:
    sections = split_long(await asyncio.to_thread(extract_sections, filename, data))
    vectors = [await asyncio.to_thread(embed_text, f"{t}\n{c}") for t, _, c in sections]
    version = doc.current_version
    key = f"{doc.organization_id}/{doc.id}/v{version}/{filename}"
    try:
        await storage.put_bytes(key, data, mime)
    except Exception:
        key = ""
    await db.execute(delete(DocumentChunk).where(DocumentChunk.document_id == doc.id))
    for i, ((t, loc, c), vec) in enumerate(zip(sections, vectors)):
        db.add(DocumentChunk(organization_id=doc.organization_id, document_id=doc.id, version_number=version, chunk_index=i,
                             section_title=t[:300], location_label=loc[:200], content=c, content_normalized=normalize(t + " " + c), embedding=vec))
    db.add(DocumentVersion(document_id=doc.id, organization_id=doc.organization_id, version_number=version, s3_key=key,
                           sha256=hashlib.sha256(data).hexdigest(), byte_size=len(data),
                           raw_text="\n\n".join(f"{t}\n{c}" for t, _, c in sections), chunk_count=len(sections), uploaded_by_id=uploader_id))
    doc.filename, doc.mime_type, doc.index_status = filename, mime, "ready"
    await db.flush()
    return len(sections)


# ------------------------------------------------------------- access control
def can_read(doc: Document, org_id: int, user_id: int, role: str) -> bool:
    if doc.organization_id != org_id or doc.is_trashed:
        return False
    if doc.scope == "personal":
        return doc.owner_user_id == user_id
    if role not in (doc.allowed_roles or []):
        return False
    if doc.security_level in SENSITIVE_LEVELS and role not in MANAGERS:
        return False
    return True


async def readable_documents(db: AsyncSession, sess) -> list[Document]:
    rows = (await db.execute(select(Document).where(Document.organization_id == sess.org.id, Document.is_trashed.is_(False))
                             .order_by(Document.updated_at.desc()))).scalars().all()
    return [d for d in rows if can_read(d, sess.org.id, sess.user.id, sess.role)]


# -------------------------------------------------------------------- search
async def hybrid_search(db: AsyncSession, sess, query: str, collection_id: int | None = None,
                        document_ids: list[int] | None = None, limit: int = 6) -> dict:
    docs = await readable_documents(db, sess)
    if collection_id is not None:
        docs = [d for d in docs if d.collection_id == collection_id]
    if document_ids is not None:
        docs = [d for d in docs if d.id in set(document_ids)]
    out = {"searched_doc_count": len(docs), "citations": [], "grounded_answer": ""}
    qtok = [t for t in tokens(query) if t not in STOP]
    if not docs or not qtok:
        out["grounded_answer"] = "Không tìm thấy căn cứ trong các tài liệu đang chọn hoặc bạn không có quyền đọc tài liệu liên quan."
        return out
    qvec = await asyncio.to_thread(embed_text, query, True)
    using_e5 = _get_embedder() is not None
    by_id = {d.id: d for d in docs}
    dist = DocumentChunk.embedding.cosine_distance(qvec).label("dist")
    rows = (await db.execute(select(DocumentChunk, dist).where(DocumentChunk.document_id.in_(by_id.keys()))
                             .order_by(dist).limit(200))).all()
    scored = []
    for ch, d in rows:
        doc = by_id[ch.document_id]
        if ch.version_number != doc.current_version:
            continue
        words = set(re.findall(r"\w+", ch.content_normalized + " " + normalize(doc.title)))
        matched = sum(1 for t in qtok if t in words)
        kw = matched / len(qtok)
        sim = 1.0 - float(d)
        bigrams = sum(1 for a, b in zip(qtok, qtok[1:]) if f"{a} {b}" in ch.content_normalized)
        kw_ok = matched > 0 and (len(qtok) == 1 or matched >= 2) and kw >= 0.4
        sem_ok = using_e5 and sim >= 0.835
        if not (kw_ok or sem_ok):
            continue
        score = (0.55 * sim + 0.35 * kw + min(0.1, 0.05 * bigrams)) if using_e5 else (0.65 * kw + 0.25 * sim + min(0.1, 0.05 * bigrams))
        scored.append((score, ch, doc))
    scored.sort(key=lambda x: -x[0])
    for n, (score, ch, doc) in enumerate(scored[:limit], 1):
        out["citations"].append({
            "n": n, "document_id": doc.id, "document_title": doc.title, "version": f"v{doc.current_version}.0",
            "effective_date": doc.effective_date, "issuer": doc.issuer, "security_level": doc.security_level,
            "chunk_index": ch.chunk_index, "section_title": ch.section_title, "location_label": ch.location_label,
            "excerpt": ch.content[:500], "score": round(score, 3)})
    if out["citations"]:
        parts = [f"[{c['n']}] {c['document_title']} · {c['section_title']}: {c['excerpt'][:220].strip()}" for c in out["citations"][:3]]
        out["grounded_answer"] = "Căn cứ tìm được trong tài liệu:\n" + "\n".join(parts)
    else:
        out["grounded_answer"] = "Không tìm thấy căn cứ trong các tài liệu đang chọn hoặc bạn không có quyền đọc tài liệu liên quan."
    return out


async def reindex_all_documents(db: AsyncSession) -> None:
    """Re-embed all existing chunks with local ONNX multilingual-e5-small once."""
    if _get_embedder() is None:
        return
    orgs = (await db.execute(select(Organization))).scalars().all()
    if all((o.settings_json or {}).get("rag_embed_model") == settings.local_embed_model for o in orgs):
        return
    chunks = (await db.execute(select(DocumentChunk))).scalars().all()
    for ch in chunks:
        ch.embedding = await asyncio.to_thread(embed_text, f"{ch.section_title}\n{ch.content}", False)
    for o in orgs:
        s = dict(o.settings_json or {})
        s["rag_embed_model"] = settings.local_embed_model
        o.settings_json = s
    await db.commit()
