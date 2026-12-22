# COS-BOD-03 · Hệ thống Chính sách & Ma trận Thẩm quyền (Guardrails)

## Điều 1 · Ma trận Thẩm quyền trên 8 vùng quyết định
1. **Khung giá & biên chào giá**: Biên lợi nhuận chào mục tiêu >= 15%. Nếu biên < 15% hoặc đổi khung giá chuẩn, bắt buộc BGĐ duyệt trong 48h trước khi gửi khách hàng (`BOD-PROC-05`).
2. **Chiết khấu ngoại lệ**: TP Kinh doanh được duyệt cộng dồn tối đa <= 3%. Chiết khấu > 3% bắt buộc trình BGĐ duyệt trong 48h (khẩn 4h làm việc) và cấp mã `EXC-YYMM-###`.
3. **Hạn mức chi & lệnh chi**: Kế toán trưởng duyệt lệnh chi < 50 triệu đồng trong ngân sách. Lệnh chi >= 50 triệu đồng, mọi tạm ứng thầu phụ, đầu tư máy móc/văn phòng/công cụ số bắt buộc trình BGĐ duyệt.
4. **Nhân sự chủ chốt & lương**: TP HCNS tuyển trong định biên; bảng lương trình BGĐ duyệt trước ngày 03, chi ngày 05. Tuyển ngoài ngân sách (Extra Budget) hoặc bổ nhiệm Trưởng phòng/Chủ trì bắt buộc TGĐ duyệt văn bản.
5. **Ngân sách dự án (Baseline)**: Sửa budget baseline hoặc mở hạn mức vượt ngân sách chỉ BGĐ được duyệt. Dự án dự báo biên < 15% phải đưa vào họp tháng.
6. **Gói thầu & mở dự án**: Gói thầu >= 5 tỷ đồng bắt buộc BGĐ duyệt Go trong 2 ngày làm việc; tải nguồn lực dự kiến > 110% phải trình BGĐ điều phối.
7. **Hợp đồng & điều khoản ngoại lệ**: Dùng mẫu chuẩn; điều khoản tạm ứng < 20% hoặc bảo hành/phạt/thanh toán chậm hơn mẫu phải qua KTT thẩm định rồi BGĐ duyệt.
8. **Pháp lý, an toàn & thương hiệu**: Tai nạn, thanh tra, tranh chấp, sự cố dữ liệu phải họp xử lý trong 24h; thay đổi bộ nhận diện/HSNL phải được BGĐ duyệt.

## Điều 2 · 3 khóa cứng trên hệ thống & 4 nguyên tắc ngoại lệ
- **Khóa cứng 1**: Chiết khấu > 3% hoặc biên < 15% chưa có mã duyệt `EXC-YYMM-###` thì hệ thống không cho phát hành báo giá/hợp đồng.
- **Khóa cứng 2**: Lệnh chi >= 50 triệu hoặc vượt baseline chưa duyệt sẽ bị treo trạng thái "Chờ BGĐ" và gửi cảnh báo khẩn.
- **Khóa cứng 3**: Vượt ngưỡng bất kỳ sẽ vô hiệu hóa quyền tự quyết cấp dưới, chuyển thẳng lên BGĐ và lưu vết nhật ký phê duyệt.
- **4 nguyên tắc xử lý ngoại lệ**: Uốn luật có kiểm soát (SLA 48h / khẩn 4h; quá SLA PMO nhắc, quá 2 lần đưa vào họp tuần) · Chứng minh bằng ROI/biên dự án > chi phí ngoại lệ · Bảo vệ thương hiệu · Hồ sơ 1 trang (lý do, ROI, rủi ro, giới hạn ngân sách & thời hạn, mã `EXC-YYMM-###`).
