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
