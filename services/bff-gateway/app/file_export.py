"""Generate real downloadable Vietnamese files (.xlsx, .docx, .pdf, .csv, .md) from chat responses."""
from __future__ import annotations

import csv
import io
import re
from datetime import datetime, timezone

from .routers.workspace import normalize

FONT_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

MIME_TYPES: dict[str, str] = {
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "pdf": "application/pdf",
    "csv": "text/csv; charset=utf-8",
    "md": "text/markdown; charset=utf-8",
}


def slugify_filename(title: str, ext: str) -> str:
    norm = normalize(title or "bao-cao-runin")
    slug = re.sub(r"[^a-z0-9]+", "-", norm).strip("-")[:48] or "bao-cao-runin"
    date_tag = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"{slug}-{date_tag}.{ext}"


def _clean_md_inline(s: str) -> str:
    s = re.sub(r"\*\*(.+?)\*\*", r"\1", s)
    s = re.sub(r"`([^`]+)`", r"\1", s)
    s = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1 (\2)", s)
    return s.strip()


def _safe_pdf_text(s: str) -> str:
    # DejaVuSans covers Vietnamese + Latin + Box/Symbol well, strip 4-byte emojis that fpdf2 TTF subsets dislike
    return "".join(ch for ch in s if ord(ch) <= 0xFFFF)


def _parse_markdown_tables(text: str) -> list[tuple[list[str], list[list[str]]]]:
    tables: list[tuple[list[str], list[list[str]]]] = []
    lines = text.splitlines()
    i = 0
    while i < len(lines):
        ln = lines[i].strip()
        if ln.startswith("|") and "|" in ln[1:] and i + 1 < len(lines):
            sep = lines[i + 1].strip()
            if sep.startswith("|") and set(sep.replace("|", "").replace("-", "").replace(":", "").strip()) == set():
                headers = [_clean_md_inline(c) for c in ln.strip("|").split("|")]
                rows: list[list[str]] = []
                i += 2
                while i < len(lines) and lines[i].strip().startswith("|"):
                    row = [_clean_md_inline(c) for c in lines[i].strip().strip("|").split("|")]
                    if len(row) < len(headers):
                        row.extend([""] * (len(headers) - len(row)))
                    rows.append(row[: len(headers)])
                    i += 1
                if headers and rows:
                    tables.append((headers, rows))
                continue
        i += 1
    return tables


def _extract_structured_rows(
    answer: str,
    customers: list[dict] | None,
    draft: dict | None,
) -> tuple[list[str], list[list[str]]]:
    tables = _parse_markdown_tables(answer)
    if tables:
        return tables[0]
    if customers:
        headers = ["Mã KH", "Khách hàng", "Phân khúc", "Báo giá mở (VND)", "Cơ hội mở (VND)", "Tổng nợ (VND)", "Nợ quá hạn (VND)"]
        rows = []
        for c in customers:
            rows.append([
                str(c.get("customer_code") or ""),
                str(c.get("name") or ""),
                str(c.get("segment") or ""),
                str(int(c.get("active_quotes_vnd") or 0)),
                str(int(c.get("open_opportunities_vnd") or 0)),
                str(int(c.get("debt_total_vnd") or 0)) if c.get("debt_total_vnd") is not None else "Theo RBAC",
                str(int(c.get("debt_overdue_vnd") or 0)) if c.get("debt_overdue_vnd") is not None else "Theo RBAC",
            ])
        return headers, rows
    if draft and isinstance(draft.get("form_fields"), list) and draft["form_fields"]:
        headers = ["Trường thông tin", "Giá trị"]
        rows = [[str(f.get("label") or ""), str(f.get("value") or "")] for f in draft["form_fields"]]
        return headers, rows
    # Fallback: turn markdown headings/bullets into clean structured rows
    headers = ["Mục", "Nội dung"]
    rows = []
    cur_section = "Tổng quan"
    for raw in answer.splitlines():
        ln = raw.strip()
        if not ln:
            continue
        if ln.startswith("#"):
            cur_section = _clean_md_inline(ln.lstrip("#").strip())
        elif ln.startswith(("-", "*", "•")) or re.match(r"^\d+\.\s+", ln):
            cleaned = re.sub(r"^(?:[-*•]|\d+\.)\s+", "", ln)
            rows.append([cur_section, _clean_md_inline(cleaned)])
        else:
            rows.append([cur_section, _clean_md_inline(ln)])
    if not rows:
        rows.append(["Nội dung", _clean_md_inline(answer)])
    return headers, rows


def _build_xlsx(title: str, answer: str, org_name: str, author: str, customers: list[dict] | None, draft: dict | None) -> tuple[bytes, str]:
    import openpyxl
    from openpyxl.styles import Alignment, Font, PatternFill

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Dữ liệu"

    headers, rows = _extract_structured_rows(answer, customers, draft)

    ws["A1"] = title
    ws["A1"].font = Font(name="Calibri", size=14, bold=True, color="193C83")
    ws["A2"] = f"{org_name} · Người xuất: {author} · {datetime.now(timezone.utc).strftime('%d/%m/%Y %H:%M UTC')}"
    ws["A2"].font = Font(name="Calibri", size=10, italic=True, color="54667F")

    start_row = 4
    header_fill = PatternFill("solid", fgColor="193C83")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    for col_idx, h in enumerate(headers, start=1):
        cell = ws.cell(row=start_row, column=col_idx, value=h)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    alt_fill = PatternFill("solid", fgColor="F5F7FC")
    for r_offset, r_vals in enumerate(rows, start=1):
        r_num = start_row + r_offset
        for c_idx, val in enumerate(r_vals, start=1):
            parsed_val: object = val
            num_fmt = None
            if isinstance(val, str) and re.fullmatch(r"-?\d+", val.strip()) and len(val.strip()) >= 4:
                parsed_val = int(val.strip())
                num_fmt = "#,##0"
            cell = ws.cell(row=r_num, column=c_idx, value=parsed_val)
            if num_fmt:
                cell.number_format = num_fmt
            if r_offset % 2 == 0:
                cell.fill = alt_fill
            cell.alignment = Alignment(vertical="top", wrap_text=True)

    ws.freeze_panes = f"A{start_row + 1}"
    for col_idx in range(1, len(headers) + 1):
        col_letter = openpyxl.utils.get_column_letter(col_idx)
        max_len = max([len(str(ws.cell(row=r, column=col_idx).value or "")) for r in range(start_row, start_row + len(rows) + 1)] or [14])
        ws.column_dimensions[col_letter].width = min(max(max_len + 4, 14), 56)

    ws_note = wb.create_sheet("Nội dung đầy đủ")
    ws_note["A1"] = title
    ws_note["A1"].font = Font(size=13, bold=True, color="193C83")
    for idx, ln in enumerate(answer.splitlines(), start=3):
        ws_note.cell(row=idx, column=1, value=_clean_md_inline(ln))
    ws_note.column_dimensions["A"].width = 100

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue(), f"{len(rows)} dòng · {len(headers)} cột (.xlsx)"


def _build_docx(title: str, answer: str, org_name: str, author: str, citations: list[dict] | None) -> tuple[bytes, str]:
    from docx import Document as DocxDoc
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Pt, RGBColor

    doc = DocxDoc()
    normal_style = doc.styles["Normal"]
    normal_style.font.name = "Calibri"
    normal_style.font.size = Pt(11)

    h = doc.add_heading(title, level=0)
    for run in h.runs:
        run.font.color.rgb = RGBColor(0x19, 0x3C, 0x83)

    meta_p = doc.add_paragraph()
    meta_run = meta_p.add_run(f"{org_name} · Người tạo: {author} · Ngày: {datetime.now(timezone.utc).strftime('%d/%m/%Y')}")
    meta_run.italic = True
    meta_run.font.size = Pt(9.5)
    meta_run.font.color.rgb = RGBColor(0x54, 0x66, 0x7F)

    lines = answer.splitlines()
    i = 0
    sec_count = 0
    while i < len(lines):
        ln = lines[i].strip()
        if not ln:
            i += 1
            continue
        # Markdown table block
        if ln.startswith("|") and "|" in ln[1:] and i + 1 < len(lines) and lines[i + 1].strip().startswith("|"):
            headers = [_clean_md_inline(c) for c in ln.strip("|").split("|")]
            t_rows: list[list[str]] = []
            i += 2
            while i < len(lines) and lines[i].strip().startswith("|"):
                row = [_clean_md_inline(c) for c in lines[i].strip().strip("|").split("|")]
                row.extend([""] * max(0, len(headers) - len(row)))
                t_rows.append(row[: len(headers)])
                i += 1
            tbl = doc.add_table(rows=1 + len(t_rows), cols=len(headers))
            tbl.style = "Table Grid"
            for c_idx, h_txt in enumerate(headers):
                cell = tbl.rows[0].cells[c_idx]
                cell.text = h_txt
                for p in cell.paragraphs:
                    for r in p.runs:
                        r.bold = True
                        r.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
                tcPr = cell._tc.get_or_add_tcPr()
                shd = OxmlElement("w:shd")
                shd.set(qn("w:fill"), "193C83")
                tcPr.append(shd)
            for r_idx, row_vals in enumerate(t_rows, start=1):
                for c_idx, val in enumerate(row_vals):
                    tbl.rows[r_idx].cells[c_idx].text = val
            continue

        if ln.startswith("###"):
            doc.add_heading(_clean_md_inline(ln[3:].strip()), level=2)
            sec_count += 1
        elif ln.startswith("##"):
            doc.add_heading(_clean_md_inline(ln[2:].strip()), level=1)
            sec_count += 1
        elif ln.startswith("#"):
            doc.add_heading(_clean_md_inline(ln[1:].strip()), level=1)
            sec_count += 1
        elif ln.startswith(("-", "*", "•")):
            doc.add_paragraph(_clean_md_inline(ln[1:].strip()), style="List Bullet")
        elif re.match(r"^\d+\.\s+", ln):
            doc.add_paragraph(_clean_md_inline(re.sub(r"^\d+\.\s+", "", ln)), style="List Number")
        else:
            doc.add_paragraph(_clean_md_inline(ln))
        i += 1

    if citations:
        doc.add_heading("Tài liệu tham chiếu", level=2)
        for c in citations[:6]:
            label = c.get("document_title") or c.get("url") or "Nguồn"
            sec = f" · {c.get('section_title')}" if c.get("section_title") else ""
            doc.add_paragraph(f"[{c.get('n', '')}] {label}{sec}", style="List Bullet")

    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue(), f"{max(sec_count, 1)} mục · Word (.docx)"


def _build_pdf(title: str, answer: str, org_name: str, author: str, citations: list[dict] | None) -> tuple[bytes, str]:
    from fpdf import FPDF

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=15)
    pdf.add_page()
    pdf.add_font("DV", "", FONT_REGULAR)
    pdf.add_font("DV", "B", FONT_BOLD)

    pdf.set_fill_color(25, 60, 131)
    pdf.rect(0, 0, 210, 22, "F")
    pdf.set_xy(12, 6)
    pdf.set_font("DV", "B", 13)
    pdf.set_text_color(255, 255, 255)
    pdf.cell(0, 9, _safe_pdf_text(org_name))

    pdf.set_xy(12, 27)
    pdf.set_text_color(26, 43, 70)
    pdf.set_font("DV", "B", 14)
    pdf.multi_cell(186, 7, _safe_pdf_text(title))

    pdf.set_font("DV", "", 9)
    pdf.set_text_color(84, 102, 127)
    pdf.cell(0, 6, _safe_pdf_text(f"Người tạo: {author} · Ngày: {datetime.now(timezone.utc).strftime('%d/%m/%Y')}"), ln=True)
    pdf.ln(3)

    pdf.set_text_color(26, 43, 70)
    for raw in answer.splitlines():
        ln = raw.strip()
        if not ln:
            pdf.ln(2)
            continue
        if ln.startswith("#"):
            pdf.ln(2)
            pdf.set_font("DV", "B", 11.5)
            pdf.set_text_color(25, 60, 131)
            pdf.multi_cell(186, 6, _safe_pdf_text(_clean_md_inline(ln.lstrip("#").strip())))
            pdf.set_text_color(26, 43, 70)
            pdf.set_font("DV", "", 10)
        elif ln.startswith("|") and set(ln.replace("|", "").replace("-", "").replace(":", "").strip()) == set():
            continue
        elif ln.startswith("|"):
            row_txt = "  |  ".join(_clean_md_inline(c) for c in ln.strip("|").split("|"))
            pdf.set_font("DV", "", 9.5)
            pdf.multi_cell(186, 5.5, _safe_pdf_text(row_txt))
        else:
            pdf.set_font("DV", "", 10)
            pdf.multi_cell(186, 5.5, _safe_pdf_text(_clean_md_inline(ln)))

    if citations:
        pdf.ln(4)
        pdf.set_font("DV", "B", 10.5)
        pdf.set_text_color(25, 60, 131)
        pdf.cell(0, 6, "Tài liệu tham chiếu", ln=True)
        pdf.set_font("DV", "", 9)
        pdf.set_text_color(84, 102, 127)
        for c in citations[:6]:
            label = c.get("document_title") or c.get("url") or "Nguồn"
            pdf.multi_cell(186, 5, _safe_pdf_text(f"[{c.get('n', '')}] {label}"))

    data = bytes(pdf.output())
    return data, f"{pdf.page} trang · PDF"


def _build_csv(title: str, answer: str, customers: list[dict] | None, draft: dict | None) -> tuple[bytes, str]:
    headers, rows = _extract_structured_rows(answer, customers, draft)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(headers)
    writer.writerows(rows)
    return buf.getvalue().encode("utf-8-sig"), f"{len(rows)} dòng · CSV (UTF-8)"


def _build_md(title: str, answer: str, org_name: str, author: str, citations: list[dict] | None) -> tuple[bytes, str]:
    parts = [
        f"# {title}",
        "",
        f"> **Đơn vị:** {org_name} · **Người tạo:** {author} · **Ngày:** {datetime.now(timezone.utc).strftime('%d/%m/%Y')}",
        "",
        answer.strip(),
    ]
    if citations:
        parts.extend(["", "## Tài liệu tham chiếu"])
        for c in citations[:8]:
            label = c.get("document_title") or c.get("url") or "Nguồn"
            url_part = f" — {c['url']}" if c.get("url") else ""
            parts.append(f"- [{c.get('n', '')}] {label}{url_part}")
    return "\n".join(parts).encode("utf-8"), "Markdown (.md)"


def build_export_file(
    fmt: str,
    *,
    title: str,
    answer: str,
    org_name: str,
    author: str,
    customers: list[dict] | None = None,
    draft: dict | None = None,
    citations: list[dict] | None = None,
) -> tuple[bytes, str, str, str]:
    clean_fmt = fmt.lower().strip()
    if clean_fmt not in MIME_TYPES:
        clean_fmt = "docx"
    clean_title = _clean_md_inline(title)[:120] or "Báo cáo RunIn.One"
    if clean_fmt == "xlsx":
        data, summary = _build_xlsx(clean_title, answer, org_name, author, customers, draft)
    elif clean_fmt == "pdf":
        data, summary = _build_pdf(clean_title, answer, org_name, author, citations)
    elif clean_fmt == "csv":
        data, summary = _build_csv(clean_title, answer, customers, draft)
    elif clean_fmt == "md":
        data, summary = _build_md(clean_title, answer, org_name, author, citations)
    else:
        clean_fmt = "docx"
        data, summary = _build_docx(clean_title, answer, org_name, author, citations)
    return data, slugify_filename(clean_title, clean_fmt), MIME_TYPES[clean_fmt], summary
