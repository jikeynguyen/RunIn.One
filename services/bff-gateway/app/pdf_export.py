from pathlib import Path
from fpdf import FPDF

from .config import settings

FONT_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

STATUS_VI = {
    "pending_approval": "Chờ phê duyệt",
    "approved": "Đã phê duyệt",
    "revision_requested": "Yêu cầu chỉnh sửa",
    "rejected": "Từ chối",
    "draft": "Bản nháp",
}


def fmt_vnd(n: int) -> str:
    return f"{int(n):,}".replace(",", ".") + " đ"


def render_quote_pdf(org_name: str, quote: dict, customer: dict | None, creator_name: str) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=14)
    pdf.add_page()

    has_ttf = Path(FONT_REGULAR).exists() and Path(FONT_BOLD).exists()
    if has_ttf:
        pdf.add_font("DV", "", FONT_REGULAR)
        pdf.add_font("DV", "B", FONT_BOLD)
        fam = "DV"
    else:
        fam = "Helvetica"

    logo_path = Path(settings.assets_dir) / "logo-icon.jpg"
    if logo_path.exists():
        pdf.image(str(logo_path), x=14, y=12, w=14)

    pdf.set_xy(32 if logo_path.exists() else 14, 12)
    pdf.set_font(fam, "B", 13)
    pdf.cell(0, 6, org_name, ln=1)
    pdf.set_x(32 if logo_path.exists() else 14)
    pdf.set_font(fam, "", 9)
    pdf.set_text_color(90, 100, 120)
    pdf.cell(0, 5, "Nền tảng điều hành doanh nghiệp RunIn.One", ln=1)

    pdf.ln(6)
    pdf.set_text_color(20, 30, 55)
    pdf.set_font(fam, "B", 16)
    pdf.cell(0, 9, f"BÁO GIÁ {quote['quote_code']} (Phiên bản v{quote['version']})", ln=1)

    pdf.set_font(fam, "", 10)
    pdf.cell(0, 6, f"Tiêu đề: {quote['title']}", ln=1)
    pdf.cell(0, 6, f"Trạng thái: {STATUS_VI.get(quote['status'], quote['status'])}   |   Người lập: {creator_name}", ln=1)
    if customer:
        pdf.cell(0, 6, f"Khách hàng: {customer.get('name', '')} ({customer.get('customer_code', '')})", ln=1)
        pdf.cell(0, 6, f"Người liên hệ: {customer.get('contact_name', '')} — {customer.get('contact_phone', '')}", ln=1)

    pdf.ln(4)
    # Table header
    widths = [10, 22, 68, 14, 26, 14, 28]
    headers = ["STT", "Mã SKU", "Hạng mục hàng hóa / dịch vụ", "SL", "Đơn giá", "VAT", "Thành tiền"]
    pdf.set_fill_color(25, 60, 131)
    pdf.set_text_color(255, 255, 255)
    pdf.set_font(fam, "B", 9)
    for w, h in zip(widths, headers):
        pdf.cell(w, 7, h, border=1, fill=True, align="C" if h in ("STT", "SL", "VAT") else "L")
    pdf.ln()

    pdf.set_text_color(25, 30, 40)
    pdf.set_font(fam, "", 8.5)
    for idx, it in enumerate(quote.get("items") or [], 1):
        pdf.cell(widths[0], 7, str(idx), border=1, align="C")
        pdf.cell(widths[1], 7, str(it.get("sku", ""))[:12], border=1)
        pdf.cell(widths[2], 7, str(it.get("name", ""))[:36], border=1)
        pdf.cell(widths[3], 7, str(it.get("qty", 1)), border=1, align="R")
        pdf.cell(widths[4], 7, fmt_vnd(it.get("unit_price_vnd", 0)), border=1, align="R")
        pdf.cell(widths[5], 7, f"{it.get('vat_rate', 0)}%", border=1, align="C")
        pdf.cell(widths[6], 7, fmt_vnd(it.get("line_total_vnd", 0)), border=1, align="R")
        pdf.ln()

    pdf.ln(2)
    pdf.set_font(fam, "", 9.5)
    pdf.cell(154, 6, "Tạm tính trước thuế:", align="R")
    pdf.cell(28, 6, fmt_vnd(quote.get("subtotal_vnd", 0)), align="R", ln=1)
    pdf.cell(154, 6, "Tổng thuế VAT:", align="R")
    pdf.cell(28, 6, fmt_vnd(quote.get("vat_total_vnd", 0)), align="R", ln=1)
    pdf.set_font(fam, "B", 10.5)
    pdf.cell(154, 7, "Tổng cộng sau VAT:", align="R")
    pdf.cell(28, 7, fmt_vnd(quote.get("grand_total_vnd", 0)), align="R", ln=1)

    sched = quote.get("delivery_schedule") or []
    if sched:
        pdf.ln(4)
        pdf.set_font(fam, "B", 10)
        pdf.cell(0, 6, f"Tiến độ giao hàng ({len(sched)} đợt):", ln=1)
        pdf.set_font(fam, "", 9)
        for b in sched:
            pdf.cell(0, 5.5, f"- {b.get('batch', '')} ({b.get('date', '')}): {b.get('location', '')} — {b.get('note', '')}", ln=1)

    if quote.get("note"):
        pdf.ln(3)
        pdf.set_font(fam, "", 9)
        pdf.multi_cell(0, 5, f"Ghi chú: {quote['note']}")

    pdf.ln(10)
    pdf.set_font(fam, "B", 9.5)
    pdf.cell(60, 6, "NGƯỜI LẬP BÁO GIÁ", align="C")
    pdf.cell(60, 6, "TRƯỞNG PHÒNG DUYỆT", align="C")
    pdf.cell(62, 6, "XÁC NHẬN KHÁCH HÀNG", align="C", ln=1)
    pdf.set_font(fam, "", 8.5)
    pdf.set_text_color(110, 115, 130)
    pdf.cell(60, 5, creator_name, align="C")
    pdf.cell(60, 5, "(Ký và ghi rõ họ tên)", align="C")
    pdf.cell(62, 5, "(Ký và đóng dấu)", align="C", ln=1)

    return bytes(pdf.output())


def render_request_pdf(
    org_name: str,
    req: dict,
    app_name: str,
    creator_name: str,
    approver_name: str | None = None,
    decided_at: str | None = None,
) -> bytes:
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=14)
    pdf.add_page()

    has_ttf = Path(FONT_REGULAR).exists() and Path(FONT_BOLD).exists()
    if has_ttf:
        pdf.add_font("DV", "", FONT_REGULAR)
        pdf.add_font("DV", "B", FONT_BOLD)
        fam = "DV"
    else:
        fam = "Helvetica"

    logo_path = Path(settings.assets_dir) / "logo-icon.jpg"
    if logo_path.exists():
        pdf.image(str(logo_path), x=14, y=12, w=14)

    pdf.set_xy(32 if logo_path.exists() else 14, 12)
    pdf.set_font(fam, "B", 13)
    pdf.cell(0, 6, org_name, ln=1)
    pdf.set_x(32 if logo_path.exists() else 14)
    pdf.set_font(fam, "", 9)
    pdf.set_text_color(90, 100, 120)
    pdf.cell(0, 5, "Nền tảng điều hành doanh nghiệp RunIn.One", ln=1)

    pdf.ln(6)
    pdf.set_text_color(20, 30, 55)
    pdf.set_font(fam, "B", 15)
    pdf.cell(0, 8, f"PHIẾU {app_name.upper()} — {req.get('request_code', '')} (v{req.get('version', 1)})", ln=1)

    pdf.set_font(fam, "", 10)
    pdf.multi_cell(0, 6, f"Tiêu đề: {req.get('title', '')}")
    status_lbl = STATUS_VI.get(str(req.get("status", "")), str(req.get("status", "")))
    created_str = str(req.get("created_at") or "")[:10]
    pdf.cell(0, 6, f"Trạng thái: {status_lbl}   |   Người lập: {creator_name}   |   Ngày lập: {created_str}", ln=1)
    if approver_name:
        pdf.cell(0, 6, f"Người phê duyệt: {approver_name}" + (f" ({str(decided_at)[:10]})" if decided_at else ""), ln=1)

    payload = req.get("payload") or {}
    exc = payload.get("exception")
    if isinstance(exc, dict) and exc.get("code"):
        pdf.ln(2)
        pdf.set_fill_color(254, 242, 242)
        pdf.set_text_color(153, 27, 27)
        pdf.set_font(fam, "B", 9.5)
        pdf.cell(0, 6.5, f"CẢNH BÁO VƯỢT NGƯỠNG THẨM QUYỀN ({exc.get('code')} · SLA {exc.get('sla_hours', 48)}h)", border=1, fill=True, ln=1)
        pdf.set_font(fam, "", 8.5)
        for rs in exc.get("reasons") or []:
            pdf.multi_cell(0, 5, f"- {rs}", border=1)
        pdf.set_text_color(20, 30, 55)

    form_fields = payload.get("form_fields") or []
    if isinstance(form_fields, list) and form_fields:
        pdf.ln(4)
        pdf.set_font(fam, "B", 10)
        pdf.cell(0, 6, "THÔNG TIN CHI TIẾT PHIẾU ĐỀ NGHỊ", ln=1)
        col_w = [56, 126]
        pdf.set_fill_color(25, 60, 131)
        pdf.set_text_color(255, 255, 255)
        pdf.set_font(fam, "B", 9)
        pdf.cell(col_w[0], 7, "Trường thông tin", border=1, fill=True)
        pdf.cell(col_w[1], 7, "Nội dung", border=1, fill=True, ln=1)
        pdf.set_text_color(25, 30, 40)
        pdf.set_font(fam, "", 9)
        for f in form_fields:
            if not isinstance(f, dict):
                continue
            lbl = str(f.get("label") or "")[:36]
            val = str(f.get("value") or "")
            x0, y0 = pdf.get_x(), pdf.get_y()
            if y0 > 260:
                pdf.add_page()
                x0, y0 = pdf.get_x(), pdf.get_y()
            pdf.set_xy(x0 + col_w[0], y0)
            pdf.multi_cell(col_w[1], 6, val, border=1)
            y1 = pdf.get_y()
            row_h = max(6, y1 - y0)
            pdf.set_xy(x0, y0)
            pdf.cell(col_w[0], row_h, lbl, border=1)
            pdf.set_xy(x0, y1)

    items = payload.get("items") or []
    if isinstance(items, list) and items:
        pdf.ln(4)
        pdf.set_font(fam, "B", 10)
        pdf.cell(0, 6, "BẢNG HẠNG MỤC CHI TIẾT", ln=1)
        widths = [10, 22, 68, 14, 26, 14, 28]
        headers = ["STT", "Mã", "Tên hạng mục", "SL", "Đơn giá", "VAT", "Thành tiền"]
        pdf.set_fill_color(25, 60, 131)
        pdf.set_text_color(255, 255, 255)
        pdf.set_font(fam, "B", 8.5)
        for w, h in zip(widths, headers):
            pdf.cell(w, 6.5, h, border=1, fill=True, align="C" if h in ("STT", "SL", "VAT") else "L")
        pdf.ln()
        pdf.set_text_color(25, 30, 40)
        pdf.set_font(fam, "", 8.5)
        for idx, it in enumerate(items, 1):
            if not isinstance(it, dict):
                continue
            qty = int(it.get("qty") or 1)
            price = int(it.get("unit_price_vnd") or it.get("amount_vnd") or 0)
            vat = int(it.get("vat_rate") or 0)
            line_tot = int(it.get("line_total_vnd") or round(qty * price * (1 + vat / 100)))
            pdf.cell(widths[0], 6.5, str(idx), border=1, align="C")
            pdf.cell(widths[1], 6.5, str(it.get("sku") or f"HM-{idx:02d}")[:12], border=1)
            pdf.cell(widths[2], 6.5, str(it.get("name") or "")[:36], border=1)
            pdf.cell(widths[3], 6.5, str(qty), border=1, align="R")
            pdf.cell(widths[4], 6.5, fmt_vnd(price), border=1, align="R")
            pdf.cell(widths[5], 6.5, f"{vat}%", border=1, align="C")
            pdf.cell(widths[6], 6.5, fmt_vnd(line_tot), border=1, align="R")
            pdf.ln()
        total_v = payload.get("total_vnd") or payload.get("amount_vnd")
        if total_v:
            pdf.set_font(fam, "B", 9.5)
            pdf.cell(154, 6.5, "Tổng giá trị:", align="R")
            pdf.cell(28, 6.5, fmt_vnd(int(total_v)), align="R", ln=1)

    body_text = str(payload.get("text") or "").strip()
    if body_text and not form_fields:
        pdf.ln(4)
        pdf.set_font(fam, "", 9.5)
        pdf.multi_cell(0, 5.5, body_text)

    pdf.ln(10)
    pdf.set_font(fam, "B", 9.5)
    pdf.cell(60, 6, "NGƯỜI ĐỀ NGHỊ", align="C")
    pdf.cell(60, 6, "TRƯỞNG PHÒNG DUYỆT", align="C")
    pdf.cell(62, 6, "BAN GIÁM ĐỐC", align="C", ln=1)
    pdf.set_font(fam, "", 8.5)
    pdf.set_text_color(110, 115, 130)
    pdf.cell(60, 5, creator_name, align="C")
    pdf.cell(60, 5, approver_name or "(Ký và ghi rõ họ tên)", align="C")
    pdf.cell(62, 5, "(Ký duyệt nếu vượt ngưỡng)", align="C", ln=1)

    return bytes(pdf.output())
