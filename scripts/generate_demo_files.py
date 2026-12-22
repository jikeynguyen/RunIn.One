"""Generate realistic Vietnamese demo files (PDF table, PDF scan OCR image, 30-SKU Excel, Word policy)."""
import io
from pathlib import Path
import fitz
from PIL import Image, ImageDraw, ImageFont
from docx import Document
from openpyxl import Workbook

OUT = Path("/Users/jikeynguyen/Working/tth-agent/runin-one-platform/demo-files")
FONT_R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def make_hsmt_pdf():
    from fpdf import FPDF
    pdf = FPDF()
    pdf.add_page()
    pdf.add_font("DV", "", FONT_R)
    pdf.add_font("DV", "B", FONT_B)
    pdf.set_font("DV", "B", 15)
    pdf.cell(0, 8, "HỒ SƠ MỜI THẦU THIẾT BỊ PHÒNG LAB STEM 2026", ln=1)
    pdf.set_font("DV", "", 10)
    pdf.cell(0, 6, "Gói thầu: Trang bị phòng thực hành Robotics & IoT cho 05 trường THCS", ln=1)
    pdf.ln(3)
    pdf.set_font("DV", "B", 11)
    pdf.cell(0, 7, "Chương 1 · Bảng yêu cầu kỹ thuật tối thiểu", ln=1)
    rows = [
        ("Mã mục", "Tên thiết bị", "SL", "Yêu cầu kỹ thuật bắt buộc"),
        ("M-01", "Bộ kit Robot STEM ST-01", "50", "Vi điều khiển ARM/ESP32, cảm biến siêu âm, bảo hành 24 tháng"),
        ("M-02", "Cảm biến mở rộng ST-ACC", "25", "Đo nhiệt độ, độ ẩm, ánh sáng, kết nối I2C chuẩn công nghiệp"),
        ("M-03", "Máy chiếu & màn chiếu 100 inch", "05", "Độ sáng >= 3.800 ANSI Lumens (loại trừ nếu trường đã có sẵn)"),
        ("M-04", "Gói tập huấn giáo viên ST-TRN", "05", "Tối thiểu 16 tiết thực hành trực tiếp tại trường + tài liệu PDF"),
    ]
    pdf.set_font("DV", "", 9)
    widths = [18, 54, 12, 98]
    for idx, r in enumerate(rows):
        pdf.set_font("DV", "B" if idx == 0 else "", 8.5)
        for w, col in zip(widths, r):
            pdf.cell(w, 7, col[:52], border=1)
        pdf.ln()
    pdf.ln(4)
    pdf.set_font("DV", "B", 11)
    pdf.cell(0, 7, "Chương 2 · Điều kiện giao hàng và thanh toán", ln=1)
    pdf.set_font("DV", "", 10)
    pdf.multi_cell(0, 6, "1. Giao hàng làm 2 đợt theo tiến độ từng cụm trường, hoàn thành nghiệm thu trước 30/01/2027.\n"
                         "2. Tạm ứng 30% sau ký hợp đồng, thanh toán 70% còn lại sau biên bản nghiệm thu và hóa đơn VAT.")
    pdf.output(str(OUT / "HSMT_Thiet_bi_STEM_2026.pdf"))


def make_scan_ocr_pdf():
    img = Image.new("RGB", (1400, 950), "white")
    draw = ImageDraw.Draw(img)
    font_b = ImageFont.truetype(FONT_B, 34)
    font_r = ImageFont.truetype(FONT_R, 26)
    lines = [
        ("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", font_b, 80, 60),
        ("BIÊN BẢN KHẢO SÁT HIỆN TRẠNG (BẢN SCAN)", font_b, 80, 120),
        ("Đơn vị khảo sát: Trường THCS Tam Bình - Phòng Thực hành số 02", font_r, 80, 220),
        ("1. Hệ thống điện 3 pha ổn định, có 12 bàn thực hành kích thước 1m8.", font_r, 80, 290),
        ("2. Thiết bị cần bổ sung gấp: 15 bộ Robot STEM ST-01 và 05 bộ ST-ACC.", font_r, 80, 355),
        ("3. Trường chưa có tủ sạc tập trung, đề nghị báo giá kèm 01 tủ sạc 20 cổng.", font_r, 80, 420),
        ("4. Thời hạn bàn giao mong muốn trước ngày 20/01/2027.", font_r, 80, 485),
    ]
    for txt, fnt, x, y in lines:
        draw.text((x, y), txt, fill=(15, 23, 42), font=fnt)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    doc = fitz.open()
    page = doc.new_page(width=842, height=595)
    page.insert_image(page.rect, stream=buf.getvalue())
    doc.save(str(OUT / "Cong_van_Khao_sat_Scan_OCR.pdf"))


def make_sku_excel():
    wb = Workbook()
    ws = wb.active
    ws.title = "BangGia_TonKho_2026"
    ws.append(["Mã SKU", "Tên sản phẩm", "Nhóm", "Đơn vị", "Đơn giá chưa VAT (đ)", "VAT (%)", "Tồn kho Hà Nội", "Tồn kho TP.HCM"])
    items = [
        ("ST-01", "Bộ thực hành Robot STEM ST-01", "Robotics", "Bộ", 7_500_000, 8, 42, 35),
        ("ST-ACC", "Bộ cảm biến mở rộng phòng lab", "Cảm biến", "Bộ", 8_000_000, 10, 18, 22),
        ("ST-TRN", "Gói tập huấn giáo viên tại trường (16 tiết)", "Dịch vụ", "Gói", 10_000_000, 0, 99, 99),
        ("ST-CHG", "Tủ sạc tập trung 20 cổng USB-C an toàn", "Phụ kiện", "Tủ", 14_500_000, 10, 6, 4),
    ]
    for i in range(5, 31):
        items.append((
            f"ST-{i:02d}", f"Mô-đun thực hành STEM thế hệ {i}", "Linh kiện" if i % 2 else "Phụ kiện",
            "Bộ", 1_200_000 + i * 150_000, 8 if i % 3 else 10, 10 + (i % 15), 8 + (i % 12),
        ))
    for row in items:
        ws.append(list(row))
    wb.save(str(OUT / "Bang_gia_30_SKU_THH_2026.xlsx"))


def make_contract_docx():
    d = Document()
    d.add_heading("QUY CHẾ & MẪU HỢP ĐỒNG CUNG CẤP THIẾT BỊ STEM 2026", level=1)
    d.add_heading("Điều 1 · Phạm vi giao hàng và nghiệm thu", level=2)
    d.add_paragraph("Bên bán giao hàng đúng mã SKU, số lượng và lịch nhiều đợt đã được Trưởng phòng phê duyệt trên hệ thống RunIn.One.")
    d.add_heading("Điều 2 · Điều khoản thanh toán & bảo hành", level=2)
    t = d.add_table(rows=3, cols=3)
    data = [
        ("Đợt thanh toán", "Tỷ lệ", "Chứng từ yêu cầu"),
        ("Đợt 1 — Tạm ứng", "30%", "Hợp đồng đã ký và Đề nghị tạm ứng hợp lệ"),
        ("Đợt 2 — Quyết toán", "70%", "Biên bản nghiệm thu, Bàn giao thiết bị và Hóa đơn VAT"),
    ]
    for r_i, row in enumerate(data):
        for c_i, val in enumerate(row):
            t.rows[r_i].cells[c_i].text = val
    d.save(str(OUT / "Quy_che_va_Mau_Hop_dong_STEM.docx"))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    make_hsmt_pdf()
    make_scan_ocr_pdf()
    make_sku_excel()
    make_contract_docx()
    print("Generated 4 demo files in", OUT)
