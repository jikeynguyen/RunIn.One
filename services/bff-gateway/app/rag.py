"""Document parsing, embeddings, access control and hybrid (pgvector + keyword) search."""
import asyncio
import hashlib
import html as html_lib
import io
import math
import os
import re
import subprocess
import tempfile
import unicodedata

from sqlalchemy import delete, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from . import storage
from .config import settings
from .models import Document, DocumentChunk, DocumentVersion, Organization

DIM = 384
UNSUPPORTED = "Định dạng chưa hỗ trợ. Vui lòng tải PDF, Word (.doc, .docx), Excel (.xls, .xlsx), PowerPoint (.ppt, .pptx), RTF, Markdown hoặc văn bản (.txt)."
HEADING = re.compile(r"^(điều|mục|chương|bước|phần)\s+\d+", re.IGNORECASE)
STOP = set(
    "la va cua co bao nhieu toi da duoc cho the nao khi tren trong mot cac nhung nay do thi ma de voi tu den ve gi sao nhu muc dieu buoc chuong phan "
    "cong ty ngay nha lam moi nhat nay hom tin tuc giai vui ngan cuoi truoc sau nhieu diem dang chu giup toi ban minh chung nao bao can nen dung cung hay hoac khi neu "
    "tai anh chi em ong ba".split()
)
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


def _extract_docx(data: bytes) -> list[Section]:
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
            line = " | ".join(c.text.strip() for c in row.cells)
            if line.strip(" |"):
                buf.append(line)
    if buf:
        out.append((title, title, "\n".join(buf)))
    return out


def _extract_xlsx(data: bytes) -> list[Section]:
    from openpyxl import load_workbook
    wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    out = []
    for ws in wb.worksheets:
        rows = [" | ".join("" if v is None else str(v) for v in r) for r in ws.iter_rows(values_only=True)]
        rows = [r for r in rows if r.strip(" |")]
        for i in range(0, len(rows), 25):
            out.append((f"Trang tính {ws.title}", f"Trang tính {ws.title}, dòng {i + 1}–{min(i + 25, len(rows))}", "\n".join(rows[i:i + 25])))
    return out


def _extract_rtf(data: bytes) -> list[Section]:
    from striprtf.striprtf import rtf_to_text
    raw = None
    for enc in ("utf-8", "cp1258", "latin-1"):
        try:
            raw = data.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    text = rtf_to_text(raw or data.decode("utf-8", errors="replace")).strip()
    if not text:
        raise ValueError("Tệp RTF không có nội dung văn bản.")
    return _split_markdown(text)


def _extract_html_text(data: bytes) -> list[Section]:
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        raw = data.decode("utf-16", errors="replace")
    else:
        raw = data.decode("utf-8", errors="replace")
    raw = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.IGNORECASE | re.DOTALL)
    raw = re.sub(r"</(p|div|tr|li|h[1-6]|br)>", "\n", raw, flags=re.IGNORECASE)
    raw = re.sub(r"<[^>]+>", " ", raw)
    text = html_lib.unescape(raw)
    lines = [" ".join(ln.split()) for ln in text.splitlines()]
    cleaned = "\n".join(ln for ln in lines if ln).strip()
    if not cleaned:
        raise ValueError("Không trích xuất được nội dung văn bản.")
    return _split_markdown(cleaned)


def _extract_doc(data: bytes) -> list[Section]:
    head = data[:512].lstrip()
    if data.startswith(b"PK"):
        return _extract_docx(data)
    if head.startswith(b"{\\rtf"):
        return _extract_rtf(data)
    if data.startswith((b"\xff\xfe", b"\xfe\xff")) or b"<html" in head.lower() or b"<!doc" in head.lower():
        return _extract_html_text(data)

    with tempfile.TemporaryDirectory() as tmp:
        in_path = os.path.join(tmp, "input.doc")
        with open(in_path, "wb") as f:
            f.write(data)
        env = dict(os.environ, HOME=tmp)
        try:
            subprocess.run(
                [
                    "soffice", "--headless", "--norestore", "--nolockcheck",
                    f"-env:UserInstallation=file://{tmp}/profile",
                    "--convert-to", "docx", "--outdir", tmp, in_path,
                ],
                capture_output=True, text=True, timeout=25, env=env,
            )
            out_docx = os.path.join(tmp, "input.docx")
            if os.path.exists(out_docx) and os.path.getsize(out_docx) > 0:
                with open(out_docx, "rb") as f:
                    secs = _extract_docx(f.read())
                if secs:
                    return secs
        except Exception:
            pass

        for cmd in (["antiword", "-m", "UTF-8.txt", in_path], ["catdoc", "-d", "utf-8", in_path]):
            try:
                res = subprocess.run(cmd, capture_output=True, text=True, timeout=15, env=env)
                txt = (res.stdout or "").strip()
                if res.returncode == 0 and len(txt) > 10:
                    return _split_markdown(txt)
            except Exception:
                continue

    raise ValueError("Không trích xuất được nội dung từ tệp Word (.doc) này.")


def _extract_xls(data: bytes) -> list[Section]:
    if data.startswith(b"PK"):
        return _extract_xlsx(data)
    import xlrd
    wb = xlrd.open_workbook(file_contents=data)
    out: list[Section] = []
    for sh in wb.sheets():
        rows: list[str] = []
        for rx in range(sh.nrows):
            vals = []
            for cx in range(sh.ncols):
                v = sh.cell_value(rx, cx)
                if v is None or v == "":
                    vals.append("")
                elif isinstance(v, float) and v.is_integer():
                    vals.append(str(int(v)))
                else:
                    vals.append(str(v).strip())
            line = " | ".join(vals)
            if line.strip(" |"):
                rows.append(line)
        for i in range(0, len(rows), 25):
            out.append((f"Trang tính {sh.name}", f"Trang tính {sh.name}, dòng {i + 1}–{min(i + 25, len(rows))}", "\n".join(rows[i:i + 25])))
    if not out:
        raise ValueError("Tệp Excel (.xls) không có dữ liệu.")
    return out


def _extract_pptx(data: bytes) -> list[Section]:
    from pptx import Presentation
    prs = Presentation(io.BytesIO(data))
    out: list[Section] = []
    for idx, slide in enumerate(prs.slides, 1):
        lines: list[str] = []
        title = f"Slide {idx}"
        for shape in slide.shapes:
            if getattr(shape, "has_text_frame", False):
                txt = "\n".join(p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip())
                if txt:
                    if title == f"Slide {idx}" and getattr(slide.shapes, "title", None) is shape:
                        title = f"Slide {idx}: {txt.splitlines()[0][:80]}"
                    lines.append(txt)
            if getattr(shape, "has_table", False):
                for row in shape.table.rows:
                    tline = " | ".join(c.text.strip() for c in row.cells)
                    if tline.strip(" |"):
                        lines.append(tline)
        if lines:
            out.append((title, f"Slide {idx}", "\n".join(lines)))
    if not out:
        raise ValueError("Tệp PowerPoint (.pptx) không có nội dung văn bản.")
    return out


def _extract_ppt(data: bytes) -> list[Section]:
    if data.startswith(b"PK"):
        return _extract_pptx(data)
    with tempfile.TemporaryDirectory() as tmp:
        in_path = os.path.join(tmp, "input.ppt")
        with open(in_path, "wb") as f:
            f.write(data)
        res = subprocess.run(["catppt", "-d", "utf-8", in_path], capture_output=True, text=True, timeout=15)
        txt = (res.stdout or "").strip()
        if res.returncode == 0 and len(txt) > 10:
            return _split_markdown(txt)
    raise ValueError("Không trích xuất được nội dung từ tệp PowerPoint (.ppt) này.")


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
        return _extract_docx(data)
    if name.endswith(".doc"):
        return _extract_doc(data)
    if name.endswith(".xlsx"):
        return _extract_xlsx(data)
    if name.endswith(".xls"):
        return _extract_xls(data)
    if name.endswith(".pptx"):
        return _extract_pptx(data)
    if name.endswith(".ppt"):
        return _extract_ppt(data)
    if name.endswith(".rtf"):
        return _extract_rtf(data)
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


def get_embedder_info() -> dict:
    return {
        "model": settings.local_embed_model,
        "neural_active": _get_embedder() is not None,
        "dim": DIM,
    }


def embed_text(text: str, is_query: bool = False) -> list[float]:
    embedder = _get_embedder()
    if embedder is not None:
        if "e5" in settings.local_embed_model.lower():
            prefix = "query: " if is_query else "passage: "
            payload = prefix + text[:6000]
        else:
            payload = text[:6000]
        vec = next(embedder.embed([payload]))
        raw = [float(x) for x in vec]
        n = math.sqrt(sum(x * x for x in raw)) or 1.0
        return [x / n for x in raw]
    return _hash_embed(text)


# ----------------------------------------------------------------- ingestion
async def ingest_version(db: AsyncSession, doc: Document, uploader_id: int, filename: str, data: bytes, mime: str) -> int:
    sections = split_long(await asyncio.to_thread(extract_sections, filename, data))
    vectors = [
        await asyncio.to_thread(embed_text, f"[Tài liệu: {doc.title} | Mục: {t}]\n{c}", False)
        for t, _, c in sections
    ]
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
    using_neural = _get_embedder() is not None
    doc_codes = re.findall(r"\b(?:hc|tc|hd|cos|bod|st|bmdt)[-_]?\d+\b", normalize(query))
    by_id = {d.id: d for d in docs}
    dist = DocumentChunk.embedding.cosine_distance(qvec).label("dist")
    rows = (await db.execute(select(DocumentChunk, dist).where(DocumentChunk.document_id.in_(by_id.keys()))
                             .order_by(dist).limit(40))).all()

    fts_ranks: dict[int, int] = {}
    if qtok:
        try:
            fts_q = " ".join(qtok[:10])
            fts_rows = (await db.execute(
                select(DocumentChunk.id)
                .where(
                    DocumentChunk.document_id.in_(by_id.keys()),
                    text("to_tsvector('simple', content_normalized) @@ plainto_tsquery('simple', :fq)"),
                )
                .params(fq=fts_q)
                .order_by(text("ts_rank_cd(to_tsvector('simple', content_normalized), plainto_tsquery('simple', :fq)) DESC"))
                .limit(40)
            )).all()
            fts_ranks = {row[0]: r_idx for r_idx, row in enumerate(fts_rows, 1)}
        except Exception:
            fts_ranks = {}

    candidates = []
    for vec_rank, (ch, d) in enumerate(rows, 1):
        doc = by_id[ch.document_id]
        if ch.version_number != doc.current_version:
            continue
        hay_norm = ch.content_normalized + " " + normalize(doc.title)
        words = set(re.findall(r"\w+", hay_norm))
        matched = sum(1 for t in qtok if t in words)
        kw = matched / len(qtok)
        sim = 1.0 - float(d)
        bigrams = sum(1 for a, b in zip(qtok, qtok[1:]) if f"{a} {b}" in ch.content_normalized)
        code_match = bool(doc_codes) and any(c.replace("-", "") in hay_norm.replace("-", "") for c in doc_codes)
        if using_neural:
            keep = code_match or sim >= 0.56 or (sim >= 0.44 and (bigrams >= 1 or kw >= 0.40))
        else:
            keep = code_match or sim >= 0.42 or (sim >= 0.31 and bigrams >= 1 and kw >= 0.35)
        if not keep:
            continue
        lex_key = kw + min(0.25, 0.08 * bigrams) + (0.5 if code_match else 0.0) + (0.2 if ch.id in fts_ranks else 0.0)
        candidates.append({"vec_rank": vec_rank, "fts_rank": fts_ranks.get(ch.id), "lex_key": lex_key, "sim": sim, "code_match": code_match, "ch": ch, "doc": doc})

    candidates.sort(key=lambda x: (-x["lex_key"], -x["sim"]))
    scored = []
    for lex_rank, item in enumerate(candidates, 1):
        rrf = (1.0 / (60 + item["vec_rank"])) + (1.0 / (60 + lex_rank))
        if item["fts_rank"]:
            rrf += 0.6 / (60 + item["fts_rank"])
        if item["code_match"]:
            rrf += 0.02
        scored.append((rrf, item["ch"], item["doc"]))
    scored.sort(key=lambda x: -x[0])
    picked: list[tuple[float, DocumentChunk, Document]] = []
    seen_docs: set[int] = set()
    for item in scored:
        if item[2].id not in seen_docs:
            picked.append(item)
            seen_docs.add(item[2].id)
            if len(picked) >= limit:
                break
    if len(picked) < limit:
        picked_chunks = {item[1].id for item in picked}
        for item in scored:
            if item[1].id not in picked_chunks:
                picked.append(item)
                picked_chunks.add(item[1].id)
                if len(picked) >= limit:
                    break
    for n, (score, ch, doc) in enumerate(picked, 1):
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
    """Re-embed all existing chunks with L2-normalized local ONNX neural embedder once per model."""
    if _get_embedder() is None:
        return
    tag = f"{settings.local_embed_model}#l2"
    orgs = (await db.execute(select(Organization))).scalars().all()
    if all((o.settings_json or {}).get("rag_embed_model") == tag for o in orgs):
        return
    docs = {d.id: d for d in (await db.execute(select(Document))).scalars().all()}
    chunks = (await db.execute(select(DocumentChunk))).scalars().all()
    for ch in chunks:
        doc = docs.get(ch.document_id)
        title_ctx = f"[Tài liệu: {doc.title} | Mục: {ch.section_title}]\n" if doc else f"{ch.section_title}\n"
        ch.embedding = await asyncio.to_thread(embed_text, f"{title_ctx}{ch.content}", False)
    for o in orgs:
        s = dict(o.settings_json or {})
        s["rag_embed_model"] = tag
        o.settings_json = s
    await db.commit()
    try:
        await db.execute(text("REINDEX INDEX ix_doc_chunks_emb_hnsw"))
        await db.commit()
    except Exception:
        pass
