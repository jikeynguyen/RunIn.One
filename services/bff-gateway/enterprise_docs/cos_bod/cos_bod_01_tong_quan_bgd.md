# COS-BOD-01 · Tổng quan Ban Giám đốc - PMO (Company OS)

## Điều 1 · Bối cảnh & 5 vai trò cốt lõi của Ban Giám đốc
Ban Giám đốc (BGĐ) vận hành ở tầng điều hành chiến lược thay vì xử lý sự vụ từng dự án, tránh đứt đoạn liên phòng ban (Kinh doanh ký hợp đồng – Kế hoạch chuẩn bị – Thi công giữ tiến độ – Tài chính giữ dòng tiền):
1. Định hướng chiến lược dài hạn (`BOD-PROC-01`, `BOD-PROC-03`): Chốt chiến lược năm, mục tiêu công ty và OKR; rà soát theo quý.
2. Phân bổ nguồn lực (`BOD-PROC-03`, `06`, `07`): Phân bổ vốn, nhân sự chủ chốt và đội triển khai theo thứ tự ưu tiên danh mục dự án.
3. Phê duyệt ngoại lệ quan trọng (`BOD-PROC-05`, `06`): Duyệt các đề xuất vượt ngưỡng chuẩn như chiết khấu > 3%, biên lợi nhuận báo giá < 15%, khoản chi >= 50 triệu đồng, gói thầu >= 5 tỷ đồng.
4. Giữ nhịp điều hành liên phòng ban (`BOD-PROC-02`): Duy trì nhịp họp tuần, tháng, quý trên cùng một bộ số liệu đã khóa (Single Source of Truth).
5. Giữ luật chơi chung (`COS-BOD-02`, `03`, `BOD-PROC-08`): Đảm bảo toàn công ty dùng chung một bộ chính sách, ma trận thẩm quyền và quy ước dữ liệu.

## Điều 2 · Kiến trúc 3 lớp Wiki – Base – Execution & 4 thành phần BOD OS
- Lớp **Wiki (Policy Layer)**: Lưu định hướng, luật chơi, chính sách, ma trận thẩm quyền và 8 quy trình `BOD-PROC-01..08`.
- Lớp **Base (Data Layer)**: Lưu dữ liệu điều hành hợp nhất (`DIM`, `FACT`, `LOG`), Master OKR, P&L dự án và Dashboard.
- Lớp **Execution (Action Layer)**: Chạy luồng phê duyệt ngoại lệ, lịch họp điều hành và giao việc chiến lược có người chịu trách nhiệm và hạn chót.
- **4 thành phần BOD OS**: Sứ mệnh BOD OS · Phạm vi quản trị rõ ranh giới BGĐ và Trưởng phòng · "Một sự thật" (1 bộ KPI chuẩn) · Cơ chế phản hồi (KPI đỏ bắt buộc có hành động theo Trigger).

## Điều 3 · Kỷ luật dữ liệu & Quy ước đặt tên
1. **Đặt tên thống nhất**: Quyết định/chính sách dùng `BOD-[Loại]-[NămTháng]-[Số]` (ví dụ `BOD-DEC-202612-01`, `BOD-POL-04`); Đề nghị ngoại lệ `EXC-YYMM-###`; Rủi ro `RSK-YYMM-###`; Action `ACT-YYMM-###`; Kỳ họp `REV-YYYYMM`; Bảng dữ liệu `DIM_0N_*`, `FACT_0N_*`, `LOG_0N_*`, `RP_*`.
2. **Liên kết chéo bắt buộc**: Chính sách BGĐ ảnh hưởng phòng ban nào phải liên kết trực tiếp về trang của phòng đó.
3. **Không copy-paste thành bản rời**: Số liệu ngoài hệ thống không có hiệu lực trong họp điều hành.

## Điều 4 · 4 nguyên tắc dùng đúng tầng & Lộ trình Go-live 14 ngày
- **4 nguyên tắc**: Không ban hành chính sách qua chat/miệng · Quyết định quan trọng phải ghi vào Decision Log trong ngày · Mọi chỉ số Dashboard đều phải có người xử lý khi lệch · **No Data, No Meeting** (chốt số liệu tháng trước ngày 05, không làm slide thủ công).
- **Lộ trình Go-live 14 ngày (Land – Stabilize – Expand)**:
  - **Ngày 1–3 · Land (Thiết lập khung)**: Dựng trang gốc `COS-BOD-01..08`, công bố ma trận thẩm quyền, dừng xin duyệt ngoại lệ qua chat riêng.
  - **Ngày 4–10 · Stabilize (Ổn định nhịp)**: Họp tuần nhìn thẳng dữ liệu trên Base/Dashboard, Trưởng phòng cập nhật OKR/KPI đúng hạn, PMO kiểm tra kỷ luật dữ liệu.
  - **Ngày 11–14 · Expand (Khép vòng)**: Họp tháng đầu tiên bằng Board Pack số hóa, ghi nhận nghị quyết ngay vào Decision Log kèm owner và deadline.
