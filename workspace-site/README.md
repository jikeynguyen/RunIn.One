# RunIn.One Workspace

Mở `RunInOne_Workspace_Local.html` trong trình duyệt để thử giao diện nhân viên. Chọn **Kho tri thức → Quy định & chính sách** để hỏi về chi phí khách sạn và đối chiếu Điều 5. Chọn **Học tài liệu này** để soạn bài học. Trong **Hôm nay → Cần đọc & học**, mở một bài đã giao để đọc, làm bài kiểm tra và xem điểm.

## Dựng và kiểm thử

Từ thư mục `workspace-site`, chạy `npm test` với Node.js 22 trở lên. Không cần cài thêm gói. Dùng `npm run build` để tạo lại HTML sau khi sửa mã trong `worker/`. Lệnh `npm run validate` kiểm tra bản HTML đã dựng.

`employee.cjs` ghép giao diện, CSS và JavaScript của nhân viên. `worker/shell.html` chứa khung giao diện và tài nguyên dùng chung. `worker/session.js` mô phỏng phiên cục bộ. `check-sales.cjs` kiểm tra luồng công việc, nguồn, quyền truy cập, đào tạo và phê duyệt.

## Phạm vi bản thử

Dữ liệu minh họa được giữ theo thẻ trình duyệt. Chỉ dùng tài liệu thử nghiệm. Chọn vai trò ở menu tài khoản để thử các bước giao việc và duyệt. Tra cứu dùng từ khóa, các kết nối nghiệp vụ và thao tác gửi đều là mô phỏng. Bản này chạy riêng với ứng dụng ở thư mục gốc. Tên và số liệu đã được thay bằng ví dụ. Mã quản trị và cấu hình máy chủ được giữ riêng.
