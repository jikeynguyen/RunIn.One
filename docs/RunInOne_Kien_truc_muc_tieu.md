# RunIn.One | Tài liệu tham chiếu sản phẩm và kiến trúc

**Cập nhật ngày 20/12/2026 · Đang hoàn thiện Workspace HTML local.** Tài liệu này ghi các quyết định sản phẩm, tình trạng bản thử và căn cứ để thiết kế backend. Đọc phần này trước khi thay đổi một phân hệ.

| Cần tìm | Mục trong tài liệu |
| --- | --- |
| Tìm nghiệp vụ và nhờ Agent hỗ trợ | [Ứng dụng và dịch vụ nội bộ](#ung-dung-doanh-nghiep) |
| Thử giao mục tiêu, theo dõi và tiếp quản | [Bản thử Workspace doanh nghiệp ngày 20/12/2026](#thu-workspace-47) |
| Hạ tầng và kết nối dự kiến | [Kiến trúc on-premise và Hybrid AI](#ha-tang) |
| Menu, phân quyền, quy trình nhân viên, lộ trình 11 đợt | [Workspace dùng chung](#workspace) |
| Agent cá nhân và Agent chuyên môn dùng chung | [Phương án C cho doanh nghiệp](#agent-doanh-nghiep) |
| Xử lý khi nhân viên chưa giao việc | [Agent chủ động phát hiện và chuẩn bị](#agent-chu-dong) |
| Cách Agent ghi nhớ khi nhân viên đổi vai trò | [Ghi nhớ và bàn giao](#ghi-nho-ban-giao) |
| Đo kết quả, thời gian chờ và chi phí theo hồ sơ | [Hiệu quả phối hợp giữa nhân viên và Agent](#hieu-qua-cong-viec) |
| Báo cáo và chỉ đạo của Ban giám đốc | [Agent điều hành](#agent-dieu-hanh) |
| Nhân viên và trưởng phòng thiết lập Agent | [Tạo và phát hành Agent dùng chung](#agent-phong-ban) |
| Yêu cầu mới chưa có Workflow | [Xử lý việc phát sinh](#viec-phat-sinh) |
| Mã nguồn AgenticOS đã xem, luồng đọc và tra cứu | [Tài liệu và Kho tri thức](#tri-thuc) |
| Hộ kinh doanh, doanh nghiệp nhỏ và xã, phường | [Các mẫu tổ chức và Agent](#to-chuc) |
| Mã yêu cầu, màn hình, dữ liệu, kiểm thử | [Từ HTML đến backend](#truy-vet) |
| Vấn đề cần bàn tiếp và cách cập nhật tài liệu | [Nhật ký quyết định](#quyet-dinh) |

**Cách đọc trạng thái**

- **Đã thống nhất** ghi định hướng hoặc yêu cầu đã được chấp nhận. Trạng thái triển khai được ghi riêng.
- **Đề xuất** ghi phương án cần trao đổi, có thể thay đổi khi thử HTML. Tên bảng, mã kỹ thuật, thứ tự ưu tiên và số lượng Agent bên dưới là đề xuất.
- **Đã thử local** ghi thao tác kiểm chứng trên bản HTML và phạm vi dữ liệu đã dùng. **Mô phỏng** dùng mẫu hoặc trạng thái trong trình duyệt.
- **Chờ backend** ghi phần cần thực thi và kiểm soát ở máy chủ. Chỉ ghi **Đã tích hợp** sau khi kiểm tra được kết quả trên hệ thống đích.

<a id="ha-tang"></a>

## Kiến trúc mục tiêu on-premise và Hybrid AI

Ngày 19/12/2026, Lê Công Đăng chọn sơ đồ “Kiến trúc tổng quan hạ tầng RunIn.One” làm cơ sở thiết kế. Ảnh nguồn là image(10).webp trong cuộc trao đổi về Workspace. Các thông số dưới đây là cấu hình dự kiến, mục tiêu và ước tính trên sơ đồ. Chưa có kết quả đo tải hay xác nhận triển khai thực tế.

## Cách nhân viên làm việc

RunIn.One là nơi nhân viên tra cứu, giao việc cho Agent, kiểm tra kết quả và xử lý phê duyệt. Các hệ thống nghiệp vụ hiện có tiếp tục quản lý dữ liệu gốc.

- Listening 24/7 theo dõi Zalo OA (ZAL-01 đến ZAL-12) và Zalo cá nhân (ZPC-01 đến ZPC-20). Tiếp nhận tin nhắn, ảnh bảng kê và PDF, phân loại yêu cầu và gắn đúng hồ sơ khách hàng.
- Nhân viên hỏi một lần để tra tồn kho eShop, công nợ MISA, hồ sơ đấu thầu hoặc quy định nội bộ theo quyền được cấp. Tra cứu trực tiếp không tiêu tốn token suy luận.
- Agent soạn nháp và dẫn nguồn số liệu. Nhân viên kiểm tra, duyệt rồi gửi qua kênh tương ứng (ZAL-09 hoặc ZPC-14). Khi người dùng bấm Tiếp quản (ZAL-10), AI dừng trả lời ngay.
- Phân quyền theo Ban Giám đốc, Đấu thầu, Kinh doanh và Kế toán. Dữ liệu mật giữ tại chỗ. Ghi nhật ký để truy vết toàn bộ hoạt động.

## Ba lớp xử lý

| Lớp | Vai trò và ràng buộc thiết kế |
| --- | --- |
| Tra cứu dữ liệu | Truy vấn qua MCP, Redis và cơ sở dữ liệu nội bộ. Ưu tiên trả về số liệu trực tiếp, tách khỏi suy luận AI. |
| AI nội bộ | Mục tiêu xử lý khoảng 80% tác vụ AI trên GPU NVIDIA L4 với vLLM, Qwen 14B/32B, bge-m3 và Docling cho OCR, PDF, tìm kiếm ngữ nghĩa. |
| Cloud AI Enterprise | Khoảng 20% tác vụ AI dự kiến dùng cloud, ví dụ phân tích hồ sơ mời thầu 64 trang hoặc báo cáo CEO. Chỉ chuyển nội dung đủ điều kiện sau khi loại dữ liệu mật, ẩn thông tin định danh cá nhân (PII) và đi qua Egress Proxy với danh sách đích được phép. Yêu cầu Zero Data Retention, không lưu log nội dung và không dùng dữ liệu để huấn luyện. |

Tỷ lệ 80/20 là định hướng phân bổ tải AI. Yêu cầu giữ dữ liệu mật tại chỗ luôn được ưu tiên.

## Phân bổ hạ tầng

| Thành phần | Cấu hình và vai trò dự kiến |
| --- | --- |
| Server 1 | HPE DL380 Gen10 Plus, 2 × Xeon Silver 4310 (tổng 24 nhân, 48 luồng), RAM 64 GB, 2 × SSD PM893 960 GB RAID 1, nguồn đôi 800 W. RunIn.One Studio (AgenticOS) quản lý giao diện, API, Agent, hội thoại, tri thức và lịch sử. RunIn.One Core (NocoBase 3) quản lý CRM 360°, việc tạo từ chat, tiến độ, phê duyệt và phân quyền. LiteLLM Security Gateway điều phối AI local và cloud, áp dụng chính sách dữ liệu. |
| Server 2 | HPE DL380 Gen10 Plus, 2 × Xeon Silver 4310, RAM 64 GB, 2 × SSD 960 GB, dự kiến 1–2 NVIDIA L4 24 GB (72 W mỗi card). Chạy AI nội bộ, cụm MCP Connectors và PostgreSQL Standby Replica đồng bộ từ Server 1 để dự phòng. |
| Dữ liệu truy cập thường xuyên | SSD PM893, PostgreSQL 16+, pgvector và Redis. Lưu chỉ mục vector và bộ nhớ đệm cho tồn kho, MISA. |
| Lưu trữ và sao lưu | SAN Dell PowerVault ME5012, 6 × HDD SAS 10K 1,2 TB, dung lượng sử dụng dự kiến 4,8–6 TB. MinIO S3 lưu hồ sơ mời thầu, CO/CQ, ảnh và tệp Zalo (6–10 năm theo sơ đồ), bản chụp cơ sở dữ liệu hằng ngày và nhật ký truy vết. |
| Mạng và nguồn | FortiGate 100F, NGFW, IPS, DMZ, 2 WAN, 2 × 10G SFP+, LAN 10G, HTTPS/TLS 1.3 và VPN SSL cho truy cập DB/SAN. Nginx hoặc Traefik điều phối và cân bằng tải. APC Easy UPS On-Line 2U (1+1) cho hai máy chủ, SAN và FortiGate. |

## Kết nối nghiệp vụ qua MCP

- MISA AMIS phục vụ tra công nợ, hạn mức, hóa đơn và đối soát với eShop.
- eShop và kho có trên 1.000 SKU, cung cấp tồn kho, bảng giá và đơn hàng, hỗ trợ cảnh báo thiếu hàng.
- Phần mềm đấu thầu và kho hồ sơ cung cấp HSMT, CO/CQ, hồ sơ năng lực để kiểm tra tiêu chí và trích xuất bảng kê.
- OneOffice HRM hỗ trợ nhân sự, phê duyệt và giao việc. Zalo OA và Zalo cá nhân tiếp nhận yêu cầu, chuyển phản hồi đã được duyệt.
- Sơ đồ mô tả cụm kết nối 6 phần mềm nguồn, đồng bộ dữ liệu cần tra cứu thường xuyên và gọi API nội bộ.

## Mục tiêu cần kiểm chứng khi thử tải

- Event Bus dưới 50 ms, truy vấn dữ liệu dưới 150 ms, phản hồi tức thì dưới 1,5 giây.
- Hai L4 chạy hoàn toàn nội bộ dự kiến phục vụ 80–150 nhân sự. Mô hình Hybrid L4 kết hợp cloud hướng đến 300–500+ nhân sự. Chưa xác định số người truy cập đồng thời.
- Mục tiêu tiết kiệm khoảng 80% chi phí token. Cần đo riêng chi phí vận hành máy chủ, GPU và dịch vụ cloud.

<a id="workspace"></a>

## Quyết định sản phẩm Workspace ngày 19/12/2026

Lê Công Đăng thống nhất giữ giao diện Workspace hiện có, lấy AgenticOS làm tham chiếu tương tác và ưu tiên **Kho tri thức, Theo dõi văn bản và Trợ lý đào tạo** trong giai đoạn HTML. Năm năng lực chung gồm giao tiếp, tri thức, học tập, quản lý công việc và tự động hóa bằng Agent. Một nhân viên có thể tra cứu quy định, kiểm chứng nguồn và bắt đầu công việc trong cùng một không gian.

**Phạm vi** · Đây là thiết kế mục tiêu và tiêu chí kiểm thử. Tại thời điểm chốt, nghiệp vụ trên bản HTML chủ yếu dùng dữ liệu mẫu theo thẻ trình duyệt. Backend hiện có đăng nhập và quản lý phiên. Hoàn thiện, kiểm thử HTML local trước khi tích hợp backend. Giữ nguyên bản đang triển khai và chỉ push Git, publish khi Đăng chốt riêng.

### Điều hướng theo vai trò

| Nhóm | Chức năng |
| --- | --- |
| Truy cập nhanh | Tìm kiếm, Trò chuyện mới |
| Không gian cá nhân | Hôm nay, Trò chuyện, Listening, Hộp thư, Ứng dụng |
| Dự án | Các dự án đã ghim, Tất cả dự án |
| Công việc | Việc của tôi, Lịch & cuộc họp, Phê duyệt, Khách hàng 360°, Bảng dữ liệu |
| Tài liệu & Tri thức | Tài liệu, Kho tri thức, Theo dõi văn bản, Học tập & đào tạo |
| AI & Tự động hóa | Agent, Quy trình, Lịch tự động, Kỹ năng, Thư viện |
| Quản trị | Giám sát, Kết nối, Tổ chức & phân quyền, Bảo mật & Chính sách AI, Cài đặt |

Bốn mục mới là Khách hàng 360°, Theo dõi văn bản, Học tập & đào tạo và Bảo mật & Chính sách AI. Đưa Kho tri thức ra khỏi nhóm quản trị. Giữ ghim, ẩn, thu gọn và quyền theo vai trò. Ở chế độ thu gọn, các biểu tượng vẫn bấm được, có tên rõ khi rê chuột hoặc điều hướng bằng phím.

### Nguyên tắc dùng chung cho tài liệu và tri thức

- **Tài liệu** quản lý tệp cá nhân, được chia sẻ, phòng ban, doanh nghiệp, dự án và kết quả Agent. Hỗ trợ đánh dấu, phiên bản và thùng rác. Bố cục trên máy tính gồm danh sách tệp, nội dung gốc và trợ lý đọc tài liệu. Thiết bị nhỏ mở từng vùng theo nhu cầu.
- **Kho tri thức** gom tài liệu theo bộ để hỏi đáp, so sánh, tóm tắt, tạo báo cáo, bài học và câu hỏi. Người dùng chọn chính xác tài liệu muốn hỏi. Mỗi bộ có chủ sở hữu, phạm vi, nguồn, Agent được dùng, lịch đồng bộ, mức bảo mật và người duyệt. Dùng tham chiếu đến phiên bản tệp gốc để tránh sao chép.
- **Thư viện** giữ mẫu biểu, kỹ năng, Agent và quy trình tái sử dụng. **Listening** theo dõi hội thoại. **Hôm nay** và **Hộp thư** đưa việc cần xử lý đến đúng người.
- Nguồn gồm tệp cá nhân, thư mục được cấp quyền, kho công ty, hồ sơ dự án, hệ thống văn bản nội bộ và các cổng công khai được đăng ký. Nhân viên có thể tự nhập PDF, Word, Excel hoặc ảnh. Tài liệu cá nhân mặc định riêng tư. Không tự đưa dữ liệu cá nhân hoặc kết quả AI vào kho chính thức.
- Hiển thị từng trạng thái nhập, đọc và lập chỉ mục. Phân biệt sẵn sàng, cần kiểm tra chất lượng, lỗi và có bản mới. Lưu lần đồng bộ thành công gần nhất, cảnh báo gián đoạn và xử lý trùng. Tệp chưa đọc được phải báo rõ.
- Dùng RAG để tìm đúng đoạn, bảng, điều khoản trong tài liệu được phép đọc. Mỗi câu trả lời dẫn về đúng tài liệu, phiên bản và vị trí gốc. Hiển thị ngày áp dụng khi có, tách trích dẫn khỏi diễn giải. Khi nguồn thiếu, mâu thuẫn hoặc chưa xác minh, nói rõ điều cần kiểm tra. Thu hồi quyền phải có hiệu lực cả khi hỏi lại, mở liên kết, tìm kiếm và dùng dữ liệu đệm.

### Theo dõi thay đổi và đào tạo

| Tình huống | Hành vi cần có |
| --- | --- |
| Nhân viên doanh nghiệp | Theo dõi chính sách, quy trình, tiêu chuẩn và học liệu theo công việc. So sánh thay đổi, xác định người bị ảnh hưởng và đề xuất việc cần làm. |
| Cán bộ xã, phường | Lọc nguồn theo cơ quan, địa bàn và lĩnh vực. Phân biệt văn bản quy phạm pháp luật, văn bản chỉ đạo, công văn đến và tài liệu tham khảo. Theo dõi số hiệu, ngày ban hành, hiệu lực, quan hệ sửa đổi, thay thế và phần bị ảnh hưởng. Chuyển nội dung chưa rõ cho chuyên viên. |
| Người học | Lộ trình theo vị trí, khóa được giao, tài liệu bắt buộc, tự học, hỏi đáp, luyện tình huống và kiểm tra. Hiển thị tiến độ, kết quả, hạn và nguồn. Phân biệt đã mở, đã xác nhận đọc và đã đạt bài kiểm tra. |
| Người quản lý | Chọn tài liệu, để Agent đề xuất giáo trình và ngân hàng câu hỏi, duyệt trước khi giao theo phòng ban hoặc chức danh. Theo dõi kết quả, nhắc hạn, xem xét giao học lại khi phiên bản nguồn thay đổi. |

Nguồn công khai dự kiến gồm [Cơ sở dữ liệu quốc gia về pháp luật](https://vbpl.vn/), [Văn bản Chính phủ](https://vanban.chinhphu.vn/), [Công báo điện tử](https://congbao.chinhphu.vn/), cổng bộ ngành và công báo địa phương. Kiểm tra điều kiện kết nối từng nguồn trước khi đồng bộ. Công văn đến nội bộ đi qua hệ thống quản lý văn bản được cấp quyền. Mặc định loại bí mật nhà nước khỏi môi trường thông thường.

### Kết nối với công việc

- **Hôm nay** giữ Việc của tôi ở đầu, có Cần tôi xử lý, Agent đang làm, Đang chờ và Cần đọc & học. Mỗi cập nhật mở đúng tài liệu, bài học hoặc hồ sơ liên quan.
- **Chat** tự xác định nguồn hoặc cho chọn dữ liệu doanh nghiệp, kho tri thức, Internet được phép, dự án, tệp đính kèm và một hay nhiều Agent. Trả được phần độc lập trong phạm vi quyền, nêu rõ phần chưa xử lý. Tra cứu thuần tách khỏi chi phí AI. Từ kết quả có thể tạo việc, lập phiếu, điều chỉnh báo giá và trình duyệt.
- **Khách hàng 360°** liên kết theo mã khách hàng, gồm liên hệ, hội thoại, dự án, cơ hội, lịch sử báo giá, hợp đồng, dữ liệu MISA và chứng từ theo quyền. Phân biệt giá trị cơ hội với báo giá để tránh cộng trùng. Báo giá hỗ trợ nhiều dòng, mã và kho.
- **Phê duyệt và gửi** giữ nguồn tạo, người giao, yêu cầu, bản gốc, thay đổi, cảnh báo và lịch sử. Cho duyệt, bổ sung, đề xuất sửa, yêu cầu Agent làm lại hoặc từ chối. Đã duyệt nội bộ vẫn còn việc kiểm tra và gửi khi nghiệp vụ yêu cầu. Chỉ gửi đúng phiên bản đã duyệt, đúng kênh, có xác nhận, chống trùng, ghi kết quả rồi theo dõi phản hồi. Tiếp quản phải dừng Agent ở đúng hội thoại.
- **Agent Studio** gắn kho tri thức, công cụ, quyền hành động, mô hình, ngân sách, nguồn và lịch sử. **Workflow** hỗ trợ sự kiện tài liệu mới, thay đổi phiên bản, phân tích ảnh hưởng, duyệt, giao học và thông báo. **Giám sát** tách tra cứu trực tiếp, Local và Cloud, theo dõi chi phí, thời gian, lỗi và tỷ lệ kết quả cần sửa.

### Ranh giới hệ thống và dữ liệu

Workspace gọi một lớp API dùng chung. Trong HTML, lớp này phục vụ dữ liệu mô phỏng. Khi kết nối backend, thay phần truy cập dữ liệu, giữ hợp đồng dữ liệu dùng cho giao diện. Chuẩn hóa mã tổ chức, nhân viên, phòng ban, khách hàng, dự án, việc, Agent, lượt chạy, hồ sơ duyệt, tài liệu, phiên bản, bộ tri thức, nguồn, khóa học, kết quả học và sự kiện truy vết.

AgenticOS điều phối Agent và hội thoại. NocoBase Core giữ trạng thái nghiệp vụ, phân quyền và quyết định duyệt chính thức. MCP kết nối hệ thống nguồn. LiteLLM áp dụng chính sách mô hình. Bổ sung bốn chức năng dịch vụ gồm xử lý tài liệu, tìm kiếm tri thức, theo dõi nguồn và phân tích tác động của phiên bản. Docling/OCR và BGE-M3 chạy nền tại chỗ, ưu tiên tài nguyên cho thao tác trực tiếp.

Quyền hiệu lực là phần giao giữa quyền người dùng, quyền Agent, phạm vi tài liệu và quyền tại nguồn. Kiểm tra ở máy chủ khi triển khai thật. Phân loại công khai, nội bộ, nhạy cảm và mật. Dữ liệu nhạy cảm hoặc mật chỉ xử lý nội bộ. Không tự chuyển lên cloud khi local quá tải. Nhật ký ghi người, Agent, nguồn, phiên bản, thời điểm và kết quả theo quyền, hạn chế lưu nội dung nhạy cảm.

### Lộ trình HTML đã thống nhất

| Đợt | Phạm vi | Điểm kiểm tra |
| --- | --- | --- |
| 01 | Chuẩn hóa dữ liệu, lớp API mô phỏng và menu | Đổi vai trò, ghim, thu gọn, điều hướng theo quyền và giữ liên kết cũ |
| 02 | Tài liệu và Kho tri thức | Nhập và mở tài liệu, chọn nguồn, kiểm tra quyền, phiên bản và trạng thái đọc |
| 03 | Chat đa nguồn, dẫn chứng | Hỏi từ tài liệu được chọn, mở đúng đoạn gốc, báo khi thiếu căn cứ |
| 04 | Theo dõi văn bản | Lọc theo địa bàn, so sánh hai phiên bản, cảnh báo và đề xuất việc |
| 05 | Học tập và Trợ lý đào tạo | Tạo bài từ nguồn, duyệt, giao học, kiểm tra và lưu tiến độ |
| 06 | Hôm nay, Hộp thư và Công việc | Mở đúng mục cần đọc, cập nhật trạng thái, tránh nhắc trùng |
| 07 | Khách hàng 360° và báo giá nhiều dòng | Một hồ sơ khách hàng, nhiều mã và kho, tổng tiền có thể đối chiếu |
| 08 | Listening, tiếp quản, duyệt và gửi | Xác nhận đúng phiên bản, thử lỗi và gửi lại an toàn trong mô phỏng |
| 09 | Agent Studio, Workflow, Giám sát | Theo dõi từ nguồn, lượt chạy, quyết định của người dùng tới kết quả |
| 10 | Bảo mật Hybrid AI và quản trị | Thử quyền đọc, quyền ghi, thu hồi và chặn chuyển dữ liệu hạn chế ra ngoài |
| 11 | Kiểm thử xuyên suốt theo vai trò | Chạy các kịch bản dưới đây, ghi rõ phần mô phỏng và phần còn cần backend |

### Ca nghiệm thu xuyên suốt

1. **Doanh nghiệp** · Khi quy chế công tác phí có bản mới, nhân viên xem phần thay đổi, hỏi đúng định mức theo vị trí, mở căn cứ và lập nháp tạm ứng. Quản lý duyệt bài học được đề xuất, giao đúng nhóm và theo dõi kết quả.
2. **Xã, phường** · Cán bộ phụ trách giáo dục ở Tam Bình theo dõi văn bản liên quan STEM, so sánh điều khoản theo ngày áp dụng và tạo việc rà soát dự toán. Nếu thiếu văn bản gốc hoặc chưa rõ hiệu lực thì chuyển chuyên viên xác minh.
3. **Kinh doanh** · Từ yêu cầu của THCS Chu Văn An, tra tồn và công nợ theo quyền, lập báo giá nhiều dòng, yêu cầu sửa, trình lại, duyệt, kiểm tra và gửi thử. Giữ việc chờ gửi sau duyệt, theo dõi phản hồi và không tạo hồ sơ trùng.
4. **Phân quyền** · Nhân viên khác không đọc được tệp riêng qua tìm kiếm, câu hỏi, trích dẫn hoặc liên kết trực tiếp. Khi thay đổi quyền, kiểm tra lại nguồn trước khi trả kết quả.

Các ví dụ nêu trên là kịch bản kiểm thử. Không dùng số liệu minh họa làm quy định của THH hoặc căn cứ pháp lý.

<a id="tri-thuc"></a>

## Tài liệu và Kho tri thức · Đối chiếu AgenticOS ngày 20/12/2026

Phạm vi lần này là bản HTML local cho nhân viên. Tài liệu giữ tệp và phiên bản. Kho tri thức tổ chức nguồn để tra cứu và cấp cho Agent. Học tập & đào tạo tiếp tục dùng cùng nguồn đã kiểm tra. Giữ các đường dẫn từ Hôm nay, Trò chuyện, Theo dõi văn bản và Agent Studio.

### Mã nguồn đã tham khảo

Đối chiếu trực tiếp [AgenticOS 1.129.0 tại 5dcaf3a](https://github.com/vstorm-co/agenticos/tree/5dcaf3a06fae86796269712f3df0e66d470ec1e2) trên GitHub. Đây là kết quả đọc mã, chưa chạy máy chủ AgenticOS.

| Căn cứ | Áp dụng cho RunIn.One |
| --- | --- |
| [FileViewer](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/files/file-viewer.tsx) và [KBDocumentViewer](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/kb/document-viewer.tsx) | Dùng chung trình đọc khi mở tệp và khi mở trích dẫn. Đối chiếu văn bản nguồn với các đoạn dùng để tra cứu. Báo rõ khi chỉ có bản trích xuất. |
| [Bảng tài liệu](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/rag/documents-table.tsx) và [thiết lập xử lý](https://github.com/vstorm-co/agenticos/tree/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/kb) | Tìm, lọc, sắp xếp và xem phiên bản. Tách tình trạng đọc tệp khỏi hiệu lực văn bản. Xem trước khi lưu và cho xử lý lại tệp lỗi. |
| [KBSearchTab](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/rag/search-tab.tsx) | Chọn bộ và tài liệu cần dùng, xem đoạn khớp, căn cứ xếp hạng, phiên bản và vị trí. Bấm kết quả để đọc đúng đoạn, quay lại vẫn giữ câu hỏi. |
| [Quản lý nguồn đồng bộ](https://github.com/vstorm-co/agenticos/tree/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/rag) và [hướng dẫn gắn bộ cho Agent](https://vstorm-co.github.io/agenticos/howto/set-up-knowledge-base/) | Xem nguồn, lịch, nhật ký và chạy thử đồng bộ trong bộ riêng. Cho chọn cả bộ trong bản nháp Agent Studio, xem lại danh sách tài liệu được dùng khi tra thử. |
| [Kiểm tra quyền truy cập kho](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/backend/app/services/collection_access.py) | Tách quyền đọc và quản lý. Bộ dùng chung của nhân viên chỉ đọc. Bộ cá nhân tham chiếu tài liệu theo mã. Kiểm tra lại quyền gốc và chính sách mô hình cho từng lượt dùng. |

### Hành vi mong đợi khi thử local

1. Mở Tài liệu, chọn tệp hoặc dán văn bản, kiểm tra nội dung và nơi lưu. Tệp riêng thuộc đúng vai trò trong thẻ hiện tại. Nếu trùng tên, phân biệt bản trùng và phiên bản mới. Cho đưa tài liệu vào bộ cá nhân ngay từ danh sách hoặc trình đọc.
2. Mở Kho tri thức, xem từng bộ, danh sách tài liệu, phần tra cứu, nguồn đồng bộ và Agent sử dụng. Tạo bộ riêng từ các tài liệu có quyền đọc. Việc thêm một tham chiếu không thay đổi quyền gốc.
3. Tra “mức chi khách sạn” trong Quy định & chính sách, mở Điều 5 của Quy chế công tác phí v3.0, đối chiếu trích đoạn và lập nháp tạm ứng. Bỏ chọn quy chế rồi hỏi lại phải hết căn cứ. Kiểm tra cảnh báo trên hồ sơ STEM Tam Bình và chính sách chưa có hiệu lực.
4. Thử đồng bộ một nguồn mẫu vào bộ riêng hai lần, đối chiếu số tài liệu và nhật ký. Gắn bộ vào bản nháp Agent, tra thử, đưa tệp riêng vào thùng rác rồi kiểm tra lại nguồn. Khôi phục tệp và tải lại cùng thẻ để kiểm tra dữ liệu đã lưu.

### Giới hạn của bản HTML và bước tích hợp

Bản local đọc văn bản trên máy, xếp hạng theo từ khóa, lưu theo phiên và mô phỏng nguồn ngoài. Không nhập khóa dịch vụ, đồng bộ thật hoặc gửi tài liệu lên Cloud. Hiển thị vị trí thực có trong dữ liệu như điều, mục, trang tính hoặc dòng. Không suy diễn số trang hoặc điểm tin cậy AI. Tệp chưa đọc được cần hướng dẫn nhập thủ công.

Khi triển khai backend, lưu bản gốc và phiên bản trong MinIO, xử lý qua Docling/OCR, lập chỉ mục bằng bge-m3 và PostgreSQL/pgvector. Kiểm tra quyền tổ chức, bộ, tệp và phiên bản tại máy chủ trước khi truy xuất, tải xuống, gửi cho Agent hoặc mở trích dẫn. Khi quyền đổi phải loại dữ liệu khỏi kết quả và bộ nhớ đệm. Đồng bộ nền cần định danh nguồn, kiểm tra thay đổi, nhật ký, xử lý lỗi và cơ chế thu hồi. Cổng LiteLLM áp dụng chính sách dữ liệu trước mọi lượt gọi mô hình.

<a id="ung-dung-doanh-nghiep"></a>

## APP-01 · Ứng dụng và dịch vụ nội bộ

**Đã thống nhất ngày 20/12/2026.** Giữ mục **Ứng dụng** trong Không gian cá nhân. Nhân viên chọn công việc cần làm, kể cả khi chuyên môn thuộc phòng khác. Có thể mở trực tiếp hoặc diễn đạt nhu cầu trong Trò chuyện. Hai cách dùng phải dẫn đến cùng nghiệp vụ, cùng hồ sơ và cùng điều kiện duyệt. Nhân viên không cần biết trước nên chọn Agent nào.

| Nhu cầu của nhân viên | Nơi xử lý | Kết quả mong đợi |
| --- | --- | --- |
| Kiểm tra tồn, công nợ khách hàng | Kho, tài chính, Khách hàng 360° | Tra theo đúng hàng, kho hoặc khách hàng. Hiện nguồn và giới hạn đọc. |
| Báo giá, phương án kinh doanh, hợp đồng, hồ sơ thầu, kế hoạch triển khai | Kinh doanh và Agent chuyên môn | Chuẩn bị bản nháp theo hồ sơ, chỉ ra chỗ còn thiếu và người cần kiểm tra. |
| Nghỉ phép, chấm công, tạm ứng, hỗ trợ IT, điều xe, mua hàng | Dịch vụ nội bộ | Nhập, sửa và xác nhận phiếu. Theo dõi mã, đầu mối và trạng thái. |

**APP-02 · Danh mục do doanh nghiệp quản lý.** Đề xuất người quản trị cấu hình tên, phòng phụ trách, nghiệp vụ, Agent, nguồn, quy trình và vai trò được sử dụng. Có thể ẩn hoặc ngừng một ứng dụng. Thêm ứng dụng không cấp quyền mới cho người dùng hay Agent. Ở bước thực hiện cần kiểm tra lại phạm vi, trạng thái nguồn, phiên bản quy trình và hành động được phép. Không tự duyệt, ghi sổ, liên hệ khách hoặc giải ngân qua thao tác mở ứng dụng.

**APP-03 · Tìm và theo dõi.** Tìm theo tên, nhu cầu hoặc phòng ban, ghim chức năng thường dùng và mở lại đúng nơi theo dõi. Phân biệt phiếu nội bộ, việc do Agent phối hợp và hồ sơ cần duyệt. Hạn chế thêm chức năng vào menu chính. Cấu hình chi tiết Agent ở Agent của tôi, các bước tự động ở Quy trình.

**Tiêu chí thử HTML.** Vào bằng thẻ ứng dụng và bằng chat với cùng một yêu cầu. Kiểm tra bản nháp, dữ liệu còn thiếu, người nhận, duyệt theo vai trò, quyền xem công nợ, ghim, tải lại và ẩn ứng dụng đã ngừng. Dùng dữ liệu mẫu THH trong một thẻ. Phần đồng bộ hệ thống nguồn, phân quyền thật và xử lý nhiều tài khoản thuộc backend.

### Bản thử THH · APP-01 đến APP-03 · 20/12/2026

**Đã thử local.** Từ **Ứng dụng** (`#apps`), Nguyễn Minh thấy 13 nghiệp vụ. Tra tồn kho, lập báo giá, nghỉ phép, bổ sung công, tạm ứng công tác và hỗ trợ IT dùng lại luồng cũ. Bảy nghiệp vụ mới được phân theo đầu ra như sau.

| Ứng dụng mới | Cách thử và đầu ra | Giới hạn |
| --- | --- | --- |
| Kiểm tra công nợ | Chọn khách hoặc nhập “Kiểm tra công nợ THCS Chu Văn An”. Mở cùng dữ liệu với Khách hàng 360°. | Minh thấy thông báo giới hạn. Trưởng phòng và CEO có quyền tài chính thấy chứng từ MISA mẫu. Khi chưa rõ tên, hệ thống yêu cầu chọn khách. |
| Lập phương án kinh doanh | Dùng dữ liệu mẫu 10 bộ và 20 bộ với giá 8.500.000 đồng. So sánh doanh thu trước VAT lần lượt là 85 triệu và 170 triệu đồng. | Chưa có căn cứ về chi phí hoặc lợi nhuận. |
| Soạn hợp đồng | Bổ sung phạm vi, tiến độ, thanh toán và nghiệm thu để nhận dự thảo. | Chờ rà soát nghiệp vụ và pháp chế, chưa ký. |
| Rà hồ sơ mời thầu | Nhập yêu cầu, vị trí trong tài liệu và minh chứng. Kiểm tra nội dung chưa đủ căn cứ. | Dùng trích đoạn nhập tay hoặc ví dụ mẫu, chưa đọc tự động cả bộ hồ sơ thầu. |
| Lập kế hoạch triển khai | Xác nhận đầu vào, mốc thực hiện và bàn giao để nhận phương án phối hợp. | Chưa giữ lịch hoặc giao việc thật. |
| Đề nghị điều xe | Dùng ví dụ khảo sát An Linh. Đối chiếu ngày, giờ, điểm đón, điểm đến và số người. | Phiếu DX chờ quản lý duyệt, chưa điều xe. |
| Đề nghị mua hàng | Dùng ví dụ 10 bộ ST-01, ngân sách 165 triệu đồng. Kiểm tra từng trường trước khi trình. | Phiếu MH chờ quản lý duyệt, chưa đặt hàng hoặc thanh toán. |

**Cách thao tác.** Nhấn tên ứng dụng để mở trực tiếp. Chọn **Nhờ Agent** trên thẻ để xem Agent, nguồn, yêu cầu mẫu và bước kiểm tra. Có thể sửa yêu cầu trước khi tiếp tục. Nút **Trò chuyện với Agent** mở khung bên phải. Thử tìm “dieu xe”, lọc phòng ban, chọn Gần đây, ghim lên menu rồi tải lại. Xem phiếu nội bộ ở **Yêu cầu của tôi**, kế hoạch ở **Việc của tôi**, quyết định đã trình ở **Phê duyệt**.

**Đối chiếu trên trình duyệt.** Đã thử tạo phiếu điều xe bằng Agent, nhập lại cùng câu ở Trò chuyện và kiểm tra cùng mã ở vai Trưởng phòng. Với nháp mua hàng, sửa 10 thành 8 bộ, lưu rồi nhập lại yêu cầu gốc qua ứng dụng. Vẫn còn một phiếu và số lượng 8 sau khi tải lại. Hai loại DX và MH đối chiếu nội dung với bản nháp cùng loại trong phiên, giữ người tạo và dữ liệu đã lưu. Phiếu cũ như nghỉ phép tiếp tục phân biệt hai nguồn khởi tạo. Đã thử giới hạn đọc công nợ theo vai trò, gọi luồng rà thầu từ chat và xem bản nháp so sánh doanh thu trước khi xác nhận.

**Cấu hình.** Chọn vai **Quản trị viên → Ứng dụng → Quản lý ứng dụng**. Thử thêm “Xe đi khảo sát trường học” từ nghiệp vụ điều xe, bỏ quyền CEO rồi đổi vai để đối chiếu. Có thể sửa tên, nhóm phòng ban, mô tả, câu gợi ý, vai trò và trạng thái. Ứng dụng mới dùng lại một trong 13 nghiệp vụ. Agent, nguồn và quy tắc duyệt đi cùng mẫu. Việc đổi nhóm hiển thị chưa đổi người xử lý thật. Tạm ngừng nghiệp vụ cũng khóa tạo mới qua lối tắt tương ứng. Phiếu đã lập vẫn giữ lịch sử.

**Mã và giới hạn.** Bản HTML dùng `sales-apps48.js`, `sales-services34.js`, `sales-goal47.js` và `sales-crm45.js` trong `workspace-site/worker`. Kiểm tra bằng `npm run validate`, `node scripts/check-services48.cjs` và `node scripts/check-goals.cjs`. Quy tắc tiếng Việt, dữ liệu và đổi vai đều chạy trong trình duyệt. Cấu hình danh mục và hồ sơ thuộc phiên thử. Tùy chọn ghim dùng bộ nhớ trình duyệt theo vai trò. Backend cần quản lý phiên bản từng ứng dụng, người sở hữu, quyền gọi Agent và nguồn, mã chống tạo trùng, đối chiếu mã hồ sơ và lịch sử xử lý giữa các tài khoản.

<a id="agent-doanh-nghiep"></a>

## AGT-03 · Phối hợp Agent trong Workspace doanh nghiệp

**Đã thống nhất ngày 20/12/2026 · Phương án C.** Mỗi nhân viên có một Agent cá nhân. Các phòng ban quản lý Agent chuyên môn dùng chung. Nhân viên giao một mục tiêu và theo dõi kết quả trên cùng một hồ sơ, không cần biết ai đang trực ở từng phòng ban.

- **Agent cá nhân** nắm ngữ cảnh công việc, học cách trình bày và thói quen của nhân viên trong phạm vi được phép. Agent chia việc, phối hợp với các Agent chuyên môn, theo dõi thời hạn và tổng hợp kết quả.
- **Agent chuyên môn** thực hiện nghiệp vụ theo quy trình, nguồn dữ liệu và thẩm quyền do phòng ban quản lý. Nhân viên phòng khác có thể yêu cầu hỗ trợ trong phạm vi được giao.

### Phân công khi phối hợp liên phòng ban

**Đã thống nhất ngày 20/12/2026 · Phương án C về phân công.** Phòng ban tiếp nhận yêu cầu giữ quyền phân công nhân sự của mình.

1. Trong phạm vi được cấp quyền, Agent cá nhân tự gửi yêu cầu nghiệp vụ đến phòng ban phụ trách. Nhân viên khởi tạo không cần chọn người nhận hay xác nhận lại từng lần chuyển yêu cầu.
2. Agent của phòng ban tiếp nhận tự xử lý nếu đủ dữ liệu và thẩm quyền. Khi cần con người, Agent này phân công nhân viên phù hợp theo chức năng, khối lượng công việc hiện tại và thẩm quyền, trong phạm vi trưởng phòng cho phép.
3. Agent cá nhân theo dõi tiến độ và nhận kết quả trên hồ sơ gốc. Quyền gửi yêu cầu không bao gồm quyền chỉ định nhân sự phòng khác, phê duyệt giao dịch hoặc cam kết với khách hàng.

### Đề xuất cho HTML và backend · Chưa triển khai luồng đầy đủ

Tách quyền yêu cầu nghiệp vụ, xem dữ liệu, phê duyệt và thực hiện giao dịch. Ví dụ, nhân viên kinh doanh có thể hỏi điều kiện thanh toán đề xuất có phù hợp hay không. Agent Kế toán trả kết luận và bước tiếp theo theo quyền của người hỏi. Sổ công nợ chi tiết chỉ hiện với người có quyền đọc. Khi nhân viên đổi vị trí, kiểm tra lại quyền với cả hồ sơ đang xử lý và ngữ cảnh đã lưu.

**Tình huống thử tại THH Holdings**

> Bạch Mai cần báo giá 200 kiosk, đợt đầu giao 50 máy trong tháng tới. Kiểm tra khả năng đáp ứng, phương án tài chính và chuẩn bị hồ sơ báo giá trước 14 giờ.

1. Từ **Khách hàng 360°**, nhân viên giao yêu cầu cho Agent cá nhân. Agent Kho, Kỹ thuật và Kế toán kiểm tra song song lượng hàng có thể giao, khả năng lắp đặt và điều kiện thanh toán.
2. Nếu thiếu hàng, Agent Mua hàng kiểm tra lịch bổ sung. Các phần độc lập tiếp tục chạy. Khi cần quyết định, hồ sơ nêu rõ vướng mắc, người có thẩm quyền và thời hạn. Sau khi có quyết định, Agent tiếp tục phần đang chờ.
3. Agent cá nhân trả bản nháp kèm nguồn, thời điểm kiểm tra và các điều kiện chưa xác nhận. Nhân viên có thể sửa, lưu nháp hoặc trình duyệt. Việc gửi báo giá và cam kết giao hàng cần được kiểm tra quyền riêng.

### AGT-03 · Agent được tự làm đến đâu?

**Đề xuất ngày 20/12/2026, chưa chốt chính sách tại THH.** Giao quyền theo từng hành động trong một hồ sơ cụ thể. Một nhân viên được yêu cầu kiểm tra khả năng giao hàng có thể nhận kết luận từ nhiều phòng ban mà vẫn chỉ thấy phần dữ liệu được phép xem.

**Đối chiếu mã HTML local.** Trong `workspace-site/worker`, `sales-team-plan.js` và `sales-team.js` đã mô phỏng Kho và Tài chính làm song song trước khi Kinh doanh tổng hợp. Tuy nhiên, trong `teamPlan33`, một công cụ cần xác nhận có thể khiến cả nhóm dừng ở bước lập kế hoạch. Nhánh báo giá `draft28` trong `sales-deals.js` lưu một số lượng cho mặt hàng, chưa có lịch giao từng đợt. Đây là kết quả đọc mã, chưa chạy thử tình huống dưới đây.

| Hành động | Cách xử lý đề xuất |
| --- | --- |
| Tra cứu, tính toán, soạn nháp | Agent cá nhân tự điều phối trong phạm vi yêu cầu. Agent chuyên môn trả kết quả kèm nguồn và thời điểm. |
| Thiếu lịch hàng về hoặc lịch lắp đặt | Agent cá nhân gửi yêu cầu đến phòng phụ trách. Agent của phòng tự kiểm tra hoặc phân công xác minh theo quyết định trên. Việc đặt mua hoặc đặt lịch cần được cấp quyền riêng. |
| Giữ hàng, thay đổi điều kiện thanh toán, cam kết giao | Kiểm tra quyền cho từng hành động. Chỉ thực hiện khi có ủy quyền hợp lệ hoặc quyết định của người có thẩm quyền. Thiếu quyền thì dừng riêng bước đó và các bước phụ thuộc. |
| Trình và gửi báo giá | Giữ luồng Minh xác nhận trình, Lan duyệt nội bộ, Minh kiểm tra phiên bản và xác nhận gửi. Duyệt báo giá không tự giữ hàng. |

**Ca thử với dữ liệu giả lập.** Mẫu MISA lúc 08 giờ ngày 18/12/2026 có 160 kiosk KS-200 khả dụng tại Hà Nội. Kịch bản Agent Kho ghi thêm 40 máy đang đặt, chưa có ngày về. Với báo giá 200 máy, đợt đầu 50 máy nằm trong tổng 200. Nếu phân bổ 50 máy từ số hiện có thì 110 máy còn lại đáp ứng một phần nhu cầu 150 máy sau đó. Cần xác minh lịch về của 40 máy. Tồn kho ở thời điểm tra cứu chưa bảo đảm lịch giao và lắp đặt.

**Tiêu chí thử.** Khi chưa có lịch hàng về, Minh vẫn mở được nháp 200 máy và thấy điều kiện còn thiếu. Nếu Mua hàng phản hồi, chỉ cập nhật các phần phụ thuộc vào lịch hàng. Nếu đã duyệt và nội dung cam kết thay đổi, giữ bản cũ, tạo bản mới để duyệt lại. Không gửi tự động. Đo số lần Minh phải tự liên hệ phòng khác và thời gian đến khi có bản nháp dùng được.

**Ca thử phân công liên phòng ban đề xuất.** Với 40 máy đang đặt, Agent cá nhân của Minh tự gửi yêu cầu xác minh lịch hàng về cho phòng Mua hàng. Nếu đã có lịch xác nhận, Agent Mua hàng trả kết quả ngay. Nếu cần liên hệ nhà cung cấp, Agent Mua hàng chọn người đủ thẩm quyền theo chức năng và khối lượng công việc. Minh theo dõi trên hồ sơ báo giá. Thử gửi lại cùng yêu cầu để kiểm tra không tạo trùng việc.

**Còn mở.** Từng phòng ban cần xác định cách xử lý khi chưa có người phù hợp, khi quá hạn và khi cần chuyển người phụ trách. Các ngưỡng duyệt giao dịch tại THH vẫn cần thống nhất riêng.

<a id="agent-chu-dong"></a>

## AGT-04 · Agent chủ động phát hiện và chuẩn bị công việc

**Đã thống nhất ngày 20/12/2026 · Quyền cấu hình Agent cá nhân.** Doanh nghiệp quy định mức chủ động tối đa cho từng nghiệp vụ. Trong giới hạn đó, mỗi nhân viên tự chọn mức phù hợp cho Agent cá nhân của mình. Lựa chọn cá nhân chỉ áp dụng cho người đó và không thay đổi quyền của Agent chuyên môn dùng chung. Các bước phê duyệt bắt buộc vẫn giữ nguyên.

### Đề xuất thể hiện trong Agent Studio

Hiển thị riêng mức tối đa doanh nghiệp cho phép và mức nhân viên đang chọn. Giải thích lý do khi một lựa chọn bị khóa.

| Mức | Khi phát hiện yêu cầu mới |
| --- | --- |
| A · Phát hiện | Nhận diện việc cần làm, báo cho nhân viên và chờ hướng dẫn. |
| B · Chuẩn bị | Thêm khả năng tra cứu và soạn nháp để nhân viên xem. |
| C · Phối hợp và thực hiện | Thêm khả năng chuyển yêu cầu theo AGT-03 và thực hiện những hành động đã được ủy quyền. |

**Ca kiểm thử đề xuất.** Nếu THH cho phép tối đa C khi rà báo giá STEM và Minh chọn B, Agent soạn yêu cầu xác minh để Minh xem. Khi Minh chọn C, Agent được tự chuyển yêu cầu đến phòng Kỹ thuật nếu quy trình cho phép. Nếu trước lúc chuyển, THH hạ mức tối đa xuống B, máy chủ kiểm tra lại quyền, giữ nháp và báo cho Minh. Khi THH nâng giới hạn trở lại, giữ lựa chọn của Minh ở B cho đến khi Minh chủ động đổi. Các mức và quy tắc xử lý thay đổi này là đề xuất cho HTML và backend.

AGT-03 quy định cách phối hợp khi có yêu cầu hợp lệ. Phần dưới đề xuất điều kiện để Agent bắt đầu khi nhân viên chưa giao việc trực tiếp.

### Khi nào Agent bắt đầu?

- **Có yêu cầu mới** trong kênh được phép theo dõi. Xác định người cần xử lý, đầu ra, hồ sơ và hạn. Phân biệt việc của nhân viên với lời hẹn của người khác.
- **Có thay đổi ảnh hưởng đến việc đang làm** như khách sửa yêu cầu, kho cập nhật lịch hàng hoặc tài liệu có phiên bản mới. Chỉ kiểm tra lại phần bị ảnh hưởng.
- **Đến mốc cần kiểm tra** mà chưa thấy kết quả. Kiểm tra trạng thái thực tế trước khi nhắc. Nếu đã nhận đủ phản hồi thì cập nhật việc và dừng nhắc.

### Quyền chủ động theo từng nghiệp vụ

1. Với nguồn được cấp quyền, tự đối chiếu yêu cầu với công việc đang có. Tin nhắc lại cập nhật việc cũ. Hai yêu cầu độc lập trong cùng hội thoại được theo dõi riêng. Khi có nhiều hồ sơ phù hợp, đưa lựa chọn kèm lý do cho nhân viên xác nhận.
2. Khi xác định đúng việc và đã bật quyền chuẩn bị, tự tra cứu, lập nháp và đưa vào **Agent đang làm**. Nếu còn thiếu thông tin, ghi rõ ai đang giữ việc và hạn phản hồi trong **Đang chờ**.
3. Chỉ tự chuyển yêu cầu xác minh liên phòng ban khi nhân viên đã bật mức C và doanh nghiệp cho phép bước chuyển đó trong quy trình. Ở mức B, chuẩn bị nháp để nhân viên xem. Ở mức A, chỉ thông báo. Giữ quy định riêng về duyệt, ghi dữ liệu và gửi ra ngoài. Nội dung tin nhắn không cấp thêm quyền.
4. **Cần tôi xử lý** chỉ hiện khi nhân viên có quyết định cần đưa ra hoặc cần can thiệp để tránh trễ hạn. Cho xem tin gốc, lý do, việc đã làm và bước tiếp theo. Khi nhân viên tiếp quản, dừng tự động xử lý hội thoại theo phạm vi đã chọn.

### Ca thử THH · Hai việc của THCS Chu Văn An

Trong dữ liệu mẫu, cô Thu nhắn Viber đề nghị bỏ máy chiếu và màn chiếu khỏi báo giá phòng STEM trước 11h30. Biên bản khảo sát yêu cầu xác minh hai thiết bị còn dùng được. Cùng khách hàng có báo giá `BG-STEM-003` cho 30 bộ robot ST-01 đang chờ duyệt, hạn công việc 16h30.

- Ghép tin vào việc rà danh mục phòng STEM `stem-cva`, giữ nguyên báo giá robot. Đối chiếu phiếu khảo sát, soạn đề xuất tách hai thiết bị, ghi rõ tình trạng cần xác minh. Nếu được phép, nhờ phòng Kỹ thuật kiểm tra theo AGT-03.
- Thử nhận lại cùng tin và nhận tiếp yêu cầu giữ màn chiếu. Cập nhật đề xuất, giữ lịch sử, không nhân đôi công việc. Nếu chưa có đúng bảng giá thì không tự tính số tiền giảm. Minh xem thay đổi trước khi trình duyệt.
- Đo số việc bị tạo trùng, số lần ghép sai hồ sơ, số lần nhân viên phải nhắc và thời gian đến khi có đề xuất dùng được.

**Đối chiếu mã trước bản thử ngày 20/12.** Trong `workspace-site/worker`, `sales-studio.js` có lựa chọn phát hiện và chuẩn bị. `sales-listen-work37.js` cho tạo việc thủ công khi chưa có việc liên kết. `sales-flow34.js` có quy trình mẫu rà báo giá STEM và lịch mô phỏng. Tình huống trên dựa vào `sales-listen-fixtures37.js`, `sales-stem41.js`, `sales-api45.js` và `sales-work.js`. Đã đọc mã, chưa thử luồng AGT-04 tự chạy từ đầu đến cuối. Chưa có tác vụ máy chủ chạy nền cho luồng này.

<a id="ghi-nho-ban-giao"></a>

## AGT-05 · Agent học cách làm việc và hỗ trợ bàn giao

**Đã thống nhất ngày 20/12/2026 · Phương án C cho cách Agent ghi nhớ.** Agent chủ động phát hiện thói quen và đề xuất ghi nhớ. Nhân viên xác nhận một lần cho từng thói quen trong phạm vi đã chọn trước khi Agent dùng lại ở những công việc sau. Nội dung nghiệp vụ chính thức được lưu theo hồ sơ. Kinh nghiệm chỉ trở thành tri thức dùng chung sau khi người có thẩm quyền phê duyệt.

**Mục tiêu bàn giao.** Người tiếp nhận biết đã hứa gì, việc nào còn thiếu và cần liên hệ ai.

| Phạm vi | Agent dùng thông tin thế nào? | Khi đổi người phụ trách |
| --- | --- | --- |
| Cá nhân | Sau khi Minh xác nhận, ghi nhớ cách Minh muốn nhận kết quả, ví dụ đặt mục cần quyết định lên đầu bảng báo giá. | Giữ riêng cho Minh. Người mới dùng thiết lập của mình. |
| Khách hàng, dự án và công việc | Lưu yêu cầu, quyết định, cam kết, phiên bản hồ sơ và việc đang chờ kèm nguồn, người xác nhận và thời điểm. | Người nhận được cấp quyền mở tiếp đúng hồ sơ và xem lại căn cứ. |
| Phòng ban và doanh nghiệp | Đưa kinh nghiệm đã được người phụ trách duyệt vào Kho tri thức, ghi phạm vi và phiên bản áp dụng. | Dùng chung theo quyền. Khi quy định thay đổi, ưu tiên phiên bản còn hiệu lực. |

### Học từ lần nhân viên sửa kết quả

**Đề xuất cho giao diện.** Khi Minh nhiều lần tách chi phí thiết bị và phần mềm, Agent hỏi “Minh có muốn tách hai khoản này trong các báo giá STEM sau không?” và cho chọn phạm vi áp dụng.

- **Chỉ lần này** áp dụng thay đổi cho bản đang xử lý. Nếu Minh chưa trả lời, Agent cũng chưa lưu thành thói quen.
- **Ghi nhớ cho tôi** lưu lựa chọn cho riêng Minh và áp dụng cho các báo giá STEM tiếp theo. Minh có thể xem, sửa hoặc quên lựa chọn trong Agent Studio. Việc quên tùy chọn vẫn giữ lịch sử hồ sơ.
- **Đề xuất cho phòng** tạo bản đề xuất đã loại thông tin riêng không cần thiết. Trong lúc chờ duyệt, những nhân viên khác vẫn dùng mẫu hiện hành.

**Ca thử đề xuất.** Lần lượt kiểm tra khi Minh chưa xác nhận, đã xác nhận và đã yêu cầu quên. Thử cùng mẫu với nhân viên khác trước và sau khi được duyệt dùng chung. Kiểm tra bản báo giá đã phát hành vẫn giữ nguyên trong cả ba tình huống.

Giá, tồn kho, quyền duyệt và tình trạng công nợ phải đối chiếu nguồn hiện hành. Một ngoại lệ đã duyệt cho khách hàng cụ thể không tạo quyền hoặc chính sách mới.

### Ca thử THH · Bàn giao báo giá 10 bút cảm ứng cho An Linh

Trong dữ liệu mẫu, cô Ánh hỏi có thể nhận báo giá trước 11h không. Công việc ghi hạn 15h. Phiếu khảo sát ghi có máy tính bảng và màn hình tương tác. Agent cần phân biệt đề nghị của khách với hạn nội bộ, báo chênh lệch và soạn câu hỏi xác minh thiết bị. Chưa có căn cứ chọn BCU-01 hay BCU-02 hoặc xác nhận đã hứa giao trước 11h.

Khi Minh chuyển phòng hoặc nghỉ việc, tạo bản bàn giao từ hồ sơ được phép chia sẻ. Giữ hai mốc giờ, tình trạng xác minh, nguồn, bản nháp và bước tiếp theo. Người nhận tiếp tục trên hồ sơ gốc bằng tài khoản của mình. Nếu còn thiếu người nhận, báo quản lý để phân công. Không chuyển toàn bộ hội thoại riêng, thông tin đăng nhập hay quyền ủy nhiệm của Minh. Kiểm tra lại quyền với cả bản tóm tắt, kết quả tìm kiếm và công việc chạy nền. Dừng tác vụ mất quyền trước khi thực hiện hành động tiếp theo.

**Hiện trạng.** Đọc mã local trong `workspace-site/worker`. `sales-studio.js` và `sales-deals.js` lưu cấu hình và lịch sử mẫu theo thẻ trình duyệt. Ca An Linh dựa vào `sales-listen-fixtures37.js`, `sales-work.js` và `sales-source.js`. Chưa triển khai hoặc kiểm thử ghi nhớ dài hạn và bàn giao giữa hai tài khoản thật.

<a id="hieu-qua-cong-viec"></a>

## AGT-06 · Đo hiệu quả phối hợp giữa nhân viên và Agent

**Đề xuất ngày 20/12/2026 · Workspace doanh nghiệp.** Mở rộng mục **Giám sát → Hiệu quả AI** hiện có. Trên cùng một hồ sơ, tách hoạt động kỹ thuật, kết quả nghiệp vụ, thời gian của con người và chi phí.

### Kết quả kiểm tra trước khi sửa cách tính ngày 20/12

Xem [bản thử hiện tại](#thu-workspace-47) để đối chiếu cách tính theo đầu ra.

Đã thử riêng các hàm `status`, `list` và `impact` từ `workspace-site/worker/sales-activity.js` và `sales-monitor34.js` với báo giá giả lập, cấu hình mặc định và dữ liệu đầu vào tối giản. Cả duyệt và từ chối đều cho một việc hoàn tất, quy đổi 10 phút và 20.000 đồng theo giả định 120.000 đồng/giờ. Chờ duyệt và trả bổ sung đều cho 0. Hai lượt được duyệt chung mã việc chỉ tính một lần. Các lượt quy trình được đếm riêng. Đây là kiểm thử hàm, chưa kiểm thử toàn bộ giao diện. Số token và đơn giá trên bản thử là ước tính.

### Câu hỏi cho từng vai trò

| Người xem | Cần thấy và làm được gì? |
| --- | --- |
| Nhân viên | Xem việc sắp trễ, ai đang giữ bước tiếp theo, kết quả Agent cần kiểm tra và lý do phải sửa. |
| Trưởng phòng | Xem hồ sơ chờ lâu theo bước, thời điểm đủ đầu vào, số vòng sửa và nguyên nhân. Mở đúng hồ sơ để bổ sung thông tin hoặc điều phối người xử lý. |
| Ban giám đốc | So sánh từng nghiệp vụ theo số hồ sơ đạt mục tiêu, tỷ lệ đúng hạn, công lao động và chi phí cho một kết quả được chấp nhận. |
| Quản trị Agent | Tách theo Agent, phiên bản, nguồn, tra cứu trực tiếp, AI tại chỗ và cloud. Theo dõi lỗi, lượt chạy lại và chi phí để chọn phần cần cải thiện. |

### Quy tắc đo đề xuất

- **Kết quả.** Chốt đầu ra trước khi đo. Với mục tiêu gửi báo giá, một hồ sơ chỉ đạt khi có xác nhận gửi đúng bản đã duyệt. Nhiều Agent hoặc nhiều lần sửa vẫn tính một kết quả. Tách trạng thái chờ, trả sửa, từ chối và hủy. Một quyết định từ chối đúng quy định có thể hoàn thành việc kiểm soát, nhưng chưa đạt mục tiêu gửi báo giá.
- **Chất lượng.** Tính tỷ lệ đạt ngay lần đầu trên các hồ sơ đã có kết luận rà soát lần đầu. Phân loại lý do sửa do Agent, thiếu dữ liệu, khách đổi yêu cầu hoặc điều chỉnh nghiệp vụ. Ghi riêng trường hợp chưa xác định. Cho xem số hồ sơ và nguồn theo quyền.
- **Đúng hạn.** Tính số hồ sơ hoàn tất đúng hạn trên số hồ sơ đến hạn trong kỳ, gồm cả hồ sơ quá hạn còn mở. Hiện riêng hồ sơ hủy, thiếu hạn và lịch sử đổi hạn. Phân biệt hạn nội bộ, đề nghị của khách và cam kết đã xác nhận.
- **Thời gian.** Ghi mốc nhận, đủ dữ liệu, bắt đầu, chờ, tiếp tục, trình, trả, duyệt và gửi. Đo thời gian toàn trình theo đồng hồ, không cộng trùng các nhánh chạy song song. Tách chờ khách hàng, nguồn dữ liệu và từng bước nội bộ. Dùng mẫu đo công thực tế gồm kiểm tra, sửa và duyệt của tất cả người tham gia. Không suy năng suất từ thời gian mở màn hình hoặc lượng token.
- **Hiệu quả đầu tư.** So sánh nhóm hồ sơ tương đương về độ khó, đầu ra và chất lượng trước và sau khi dùng Agent. Báo cáo quy mô mẫu. Công giảm ước tính bằng công tham chiếu trừ công thực tế, kể cả khi kết quả âm. Phân bổ chi phí của mọi lượt, cả lượt lỗi và làm lại, cùng hạ tầng tại chỗ, cloud, tích hợp và vận hành. Tách giờ công có thể dùng cho việc khác khỏi tiền thực giảm chi. Khi chưa đủ dữ liệu, hiển thị “Chưa đủ dữ liệu” và tách phép tính minh họa khỏi kết quả thực đo.

### Ca thử An Linh · Số liệu giả định

Giả sử báo giá 10 bút cảm ứng mất 50 phút từ nhận đến gửi. Agent chạy 3 phút, nhân viên làm 6 phút trước khi chờ trường xác nhận thiết bị và 6 phút sau khi trường phản hồi. Đợi trường 35 phút. Các khoảng không chồng nhau. Nếu công tham chiếu của hồ sơ tương đương là 30 phút, công giảm ước tính là 18 phút. Đề xuất bổ sung loại thiết bị vào mẫu tiếp nhận và đo lại số lần phải hỏi trường.

**Tiêu chí kiểm thử.** Chạy lại ba lần trên một hồ sơ đã gửi chỉ ghi một kết quả và đủ chi phí. Hồ sơ bị từ chối không tự sinh phút tiết kiệm. Nếu hai bước chạy cùng lúc trong 5 và 8 phút, chỉ 8 phút trôi qua. Khi chờ khách, thời gian chờ không bị tính vào thời gian nhân viên trực tiếp xử lý.

<a id="agent-dieu-hanh"></a>

## AGT-07 · Agent điều hành cho CEO và Ban giám đốc

**Đã thống nhất ngày 20/12/2026.** Workspace doanh nghiệp có Agent điều hành riêng cho CEO và Ban giám đốc. Agent giúp lãnh đạo nhận diện vấn đề cần quyết định, xem căn cứ, giao việc và theo dõi đến khi có kết quả.

### Đề xuất tích hợp vào Workspace

- **Hôm nay** hiển thị bản tin đầu ngày theo phạm vi phụ trách của từng lãnh đạo. Ưu tiên việc cần quyết định, cam kết có nguy cơ trễ và chỉ đạo đang chờ kết quả. Gộp cảnh báo cùng hồ sơ. Nếu nguồn chưa đồng bộ, ghi rõ thời điểm cập nhật cuối và phần chưa xác minh.
- **Trò chuyện** cho lãnh đạo hỏi sâu về từng vấn đề. Tách dữ kiện có nguồn khỏi nhận định và phương án đề xuất. Từ mỗi nhận định, mở được hồ sơ hoặc chỉ số trong Giám sát theo quyền. Agent cá nhân giữ tùy chọn trình bày riêng của từng lãnh đạo.
- **Giao việc** ghi rõ kết quả cần đạt, phòng chịu trách nhiệm và hạn phản hồi. Sau khi lãnh đạo xác nhận chỉ đạo, chuyển cho Agent phòng ban phân công theo AGT-03. Giữ mã hồ sơ khi nhắc, cập nhật hoặc tiếp tục chỉ đạo.
- **Theo dõi** ghi nhận phản hồi, vướng mắc và bằng chứng hoàn thành. Chỉ đưa việc trở lại danh sách cần quyết định khi xuất hiện ngoại lệ hoặc đến hạn cần can thiệp. Phân biệt đã giao, đã nhận và đã đạt kết quả theo AGT-06.

Agent điều hành dùng quyền của lãnh đạo đang đăng nhập trong phạm vi được cấp. Mỗi người chỉ xem dữ liệu thuộc thẩm quyền. Quyền xem báo cáo không tự cấp quyền đọc hội thoại riêng, duyệt giao dịch hoặc thay đổi cam kết với khách hàng.

### Ca thử đề xuất tại THH · Hai dự án STEM trùng lịch

Giả sử hai dự án cần cùng một đội kỹ thuật trong một buổi. Agent đối chiếu lịch và cam kết của từng dự án. Nếu phòng Kỹ thuật có thể tự điều phối trong quyền hạn thì theo dõi kết quả. Nếu một phương án làm thay đổi mốc đã cam kết vượt thẩm quyền của trưởng phòng, trình lãnh đạo hai phương án kèm ảnh hưởng và thời điểm cần quyết định.

Lãnh đạo có thể yêu cầu phòng Kỹ thuật đề xuất lịch thay thế trước 10h. Kiểm tra rằng hệ thống chỉ tạo một yêu cầu, liên kết cả hai dự án, theo dõi phản hồi và giữ nguyên lịch với khách hàng cho đến khi có quyết định phù hợp. Thử cùng tình huống bằng hai tài khoản có phạm vi khác nhau để kiểm tra giới hạn dữ liệu.

**Hiện trạng.** Mã local trong `workspace-site/worker` đã có vai trò CEO và các mục ghim trong `sales-base34.js`, phạm vi Giám sát trong `sales-monitor34.js` và bước duyệt theo vai trò trong `sales-flow34.js`. [Bản thử ngày 20/12](#thu-workspace-47) đã có màn hình điều hành riêng cho CEO trong tình huống trùng lịch STEM. Phạm vi từng lãnh đạo và điều kiện trình cấp trên còn cần cấu hình theo doanh nghiệp.

<a id="agent-phong-ban"></a>

## AGT-08 · Tự tạo và phát hành Agent dùng chung

**Đã thống nhất ngày 20/12/2026 · Phân quyền tạo và phát hành Agent trong Workspace doanh nghiệp.**

| Vai trò | Quyền và trách nhiệm |
| --- | --- |
| Nhân viên | Tự tạo Agent cá nhân và đề xuất chia sẻ cho phòng ban hoặc doanh nghiệp. |
| Trưởng phòng | Tạo, phê duyệt và phát hành Agent cho phòng mình trong phạm vi quyền đã được cấp. |
| Ban giám đốc | Phê duyệt Agent dùng chung cho toàn doanh nghiệp. |
| Quản trị viên IT | Quản lý kết nối, bảo mật, mô hình AI, tài nguyên và quyền truy cập hệ thống. |
| RunIn.One | Cung cấp nền tảng, công cụ và các Agent tiêu chuẩn. |

Phê duyệt cho phép sử dụng Agent trong phạm vi đã chọn. Khi chạy, Agent vẫn phải kiểm tra quyền của từng người với nguồn dữ liệu và hành động liên quan. Việc phát hành không chuyển quyền, tệp riêng hoặc lịch sử của người tạo sang người dùng khác.

### Đề xuất cho Agent Studio

Nhân viên hoặc trưởng phòng mô tả nghiệp vụ bằng tiếng Việt và dùng các công cụ, nguồn dữ liệu đã được doanh nghiệp kết nối. Trước khi tạo mới, Agent Studio tìm Agent và kỹ năng gần nhất. Nếu chỉ khác mẫu đầu ra, ưu tiên thêm mẫu. Nếu cần một thao tác dùng lại, đề xuất thêm kỹ năng. Khi có nhiệm vụ, nhóm sử dụng, nguồn và trách nhiệm quản lý riêng, đề xuất tạo Agent.

### Ví dụ tại THH · Agent rà hồ sơ thầu giáo dục

> Khi phòng Kinh doanh nhận hồ sơ mời thầu thiết bị STEM, hãy lập bảng yêu cầu theo từng hạng mục, dẫn trang gốc, đối chiếu tài liệu sản phẩm và hồ sơ năng lực. Tách riêng những điểm cần Kỹ thuật xác minh. Chuẩn bị bản nháp để trưởng phòng xem.

1. **Tạo bản nháp.** Agent Studio đề xuất tên, nhiệm vụ, phòng quản lý, người phụ trách, đầu vào và bảng kết quả. Người tạo chỉnh bằng lời hoặc sửa từng mục. Hiển thị rõ công cụ còn thiếu, như đọc bảng từ PDF quét, để tránh hứa khả năng chưa có.
2. **Chọn nguồn và hành động.** Gắn hồ sơ mời thầu theo dự án, bộ tài liệu sản phẩm và hồ sơ năng lực được phép dùng. Bản thử chỉ đọc và soạn nháp. Quyền chuyển yêu cầu nội bộ theo AGT-03 và AGT-04 được cấu hình riêng. Giá dự thầu, gửi ra ngoài và nộp hồ sơ nằm ngoài phạm vi ví dụ.
3. **Chạy thử theo vai trò.** So sánh kết quả với mẫu trưởng phòng đã kiểm tra. Từng dòng nêu yêu cầu, vị trí trong hồ sơ, tài liệu đối chiếu, phiên bản, điểm còn thiếu và bước tiếp theo. Khi thiếu minh chứng, ghi “Chưa đủ căn cứ”. Nếu người dùng không được đọc nguồn, không để lộ nội dung qua bảng kết quả hoặc trích dẫn.
4. **Duyệt và phát hành.** Minh gửi đề xuất chia sẻ Agent rà hồ sơ thầu. Trưởng phòng Kinh doanh xem kết quả thử và phê duyệt phát hành cho phòng. Khi muốn mở rộng ra toàn doanh nghiệp, trình Ban giám đốc phê duyệt. Nếu cần thêm kết nối hoặc quyền truy cập hệ thống, chuyển yêu cầu tương ứng cho quản trị viên IT.
5. **Theo dõi và cập nhật.** Gắn người quản lý và phiên bản vào từng lượt. Khi đổi cấu hình, so sánh bản cũ và mới trên cùng bộ ca thử trước khi phát hành. Cho phép ngừng sử dụng hoặc quay lại phiên bản trước theo AGT-02. Giữ lịch sử kết quả đã tạo và kiểm tra lại quyền hiện tại khi khôi phục.

**Ca thử đề xuất.** Một phụ lục mới sửa số lượng thiết bị. Agent chỉ ra hai phiên bản và vị trí thay đổi. Nếu chưa xác định bản áp dụng, yêu cầu xác minh. Thử tiếp với thiếu tài liệu sản phẩm, hai nhân viên có quyền khác nhau và trường hợp người tạo chuyển phòng. Agent của phòng vẫn có người quản lý và chỉ dùng các nguồn còn được phép.

**Hiện trạng.** Đọc mã trong `workspace-site/worker`. `sales-agents.js` tạo Agent cá nhân từ Agent có sẵn. `sales-trial.js` mô phỏng chạy thử. `sales-studio.js` hỗ trợ bản nháp, phát hành riêng và khôi phục trong thẻ. `sales-library34.js` duyệt chia sẻ tên và nội dung mẫu. [Bản thử ngày 20/12](#thu-workspace-47) đã mô phỏng phát hành theo vai trò trong cùng thẻ. Chưa phát hành cấu hình Agent cho nhiều tài khoản thật trong phòng. Chưa thử đọc hồ sơ thầu thật.

<a id="viec-phat-sinh"></a>

## AGT-09 · Xử lý việc phát sinh chưa có quy trình

**Đã thống nhất ngày 20/12/2026 · Phương án C cho việc phát sinh.** Nhân viên giao mục tiêu mà không cần tạo Workflow trước. Agent cá nhân tự lập kế hoạch cho hồ sơ, phối hợp với các Agent chuyên môn và bắt đầu ngay những bước an toàn đã được ủy quyền trong phạm vi AGT-03 và AGT-04.

Khi một bước vượt thẩm quyền hoặc cần phê duyệt bắt buộc, Agent nêu rõ quyết định cần xin và chuyển đến đúng người có thẩm quyền. Chỉ bước đó và các bước phụ thuộc phải chờ. Những phần độc lập đủ điều kiện vẫn tiếp tục.

Nhân viên có thể xem, sửa, bổ sung, dừng hoặc tiếp quản kế hoạch bất cứ lúc nào trong **Chi tiết công việc**.

### Ví dụ giả định tại THH · Ngày hội STEM ở An Linh

> Trường An Linh muốn mượn 20 bộ robot ST-01 cho ngày hội STEM, cần hai kỹ thuật viên, xe vận chuyển và thu hồi thiết bị trong ngày. Chuẩn bị hai phương án và chi phí trước 15h hôm nay.

**Đầu ra cần giao** là hai phương án để Minh xem xét. Hạn 15h áp dụng cho bản đề xuất. Ngày tổ chức và địa điểm cụ thể cần xác minh trước khi chốt lịch và chi phí vận chuyển.

| Nhánh việc | Có thể chuẩn bị ngay trong phạm vi quyền | Điều kiện còn thiếu |
| --- | --- | --- |
| Kho | Kiểm tra số lượng, tình trạng thiết bị và quy định cho mượn | Xác nhận số bộ được phép cho mượn đúng ngày |
| Kỹ thuật | Xác định nhu cầu nhân sự và cách tổ chức theo ca | Thời gian, địa điểm và lịch của hai kỹ thuật viên |
| Vận chuyển | Lập phương án giao, nhận lại và kiểm đếm | Địa chỉ, giờ bàn giao và báo phí |
| Tài chính | Lập bảng chi phí cho phương án đủ 20 bộ và phương án dùng ít bộ hơn, chia ca | Đơn giá còn thiếu, xác nhận trường có chấp nhận chia ca hay không |

Mẫu kho Hà Nội có 32 bộ, đã giữ 8, còn 24 theo số liệu mẫu. Chưa có căn cứ xác nhận 20 bộ đủ điều kiện cho mượn. Bản đề xuất phải ghi rõ giả định. Việc giữ hàng, điều xe, đặt lịch nhân sự, chi tiền và trả lời trường cần quyền riêng.

### Đề xuất xử lý khi chưa rõ phòng chủ trì và lưu lại cách làm

1. Tìm hồ sơ liên quan và kiểm tra quy trình bắt buộc của từng hành động. Tách phần độc lập để làm song song. Nêu rõ bước phụ thuộc và thông tin còn thiếu. Khi đầu vào thay đổi, chỉ tính lại phần bị ảnh hưởng.
2. Với từng bước, áp dụng quyền người dùng, quyền Agent và mức chủ động đã chọn. Khi quy trình con được duyệt cho phép chuyển yêu cầu, dùng AGT-03 và AGT-04. Nếu chưa được phép, chuẩn bị nháp và nêu rõ ai có thể quyết định. Kế hoạch do Agent đề xuất không cấp thêm quyền.
3. Khi chưa rõ phòng chủ trì, người khởi tạo tạm theo dõi hồ sơ. Agent đề xuất đầu mối kèm lý do dựa trên chức năng phòng ban và dự án. Nếu chưa đủ căn cứ hoặc các phòng chưa thống nhất, chuyển vấn đề phân công đến người quản lý có thẩm quyền. Tiếp tục các bước đã được phép. Tránh tạo nhiều việc trùng hoặc chuyển vòng giữa các phòng.
4. Trước hạn, trình phần đã sẵn sàng cùng nguồn, giả định, vướng mắc và quyết định cần xin. Nếu chưa đủ hai phương án có căn cứ, báo phần còn thiếu và giữ trạng thái chưa đạt mục tiêu. Khi có kết quả, cho phép lưu cách làm thành bản nháp quy trình. Thay dữ liệu riêng bằng trường nhập và kiểm tra lại quyền, đầu mối, điều kiện kích hoạt trước khi dùng chung.

**Kiểm thử hàm trước khi sửa lỗi lịch.** Trong `workspace-site/worker`, thử riêng `intercept34` của `sales-suite34.js` và `fromChat`, `timing` của `sales-flow34.js` với thao tác “Lưu thành quy trình” sau một việc giả lập. Không ghi tệp ứng dụng hoặc kích hoạt lịch. Khi bỏ mốc giờ, bản nháp khởi động thủ công. Cả “trước 15h hôm nay” và “hằng ngày lúc 15h” đều cho lịch hằng ngày lúc 15h. Bản nháp cho tình huống An Linh chỉ có ba bước chung gồm nhận yêu cầu, chuẩn bị bản nháp và thông báo kết quả.

**Tiêu chí thử đề xuất.** Giữ hạn một lần tách khỏi lịch lặp. Thiếu ngày tổ chức vẫn lập được khung phương án. Thiếu quyền đặt xe không chặn tra kho. Khi khách đổi số lượng, giữ cùng mã hồ sơ, cập nhật phần bị ảnh hưởng và không đặt chỗ hoặc gửi ra ngoài. Khi Minh dừng hoặc tiếp quản, Agent không bắt đầu thêm bước tự động trong phạm vi đã dừng. Hiển thị các thao tác đã thực hiện và phần còn lại để Minh xử lý. [Bản thử ngày 20/12](#thu-workspace-47) đã có kế hoạch theo hồ sơ và đã sửa lỗi nhầm hạn một lần với lịch lặp.

<a id="thu-workspace-47"></a>

## Bản thử Workspace doanh nghiệp · 20/12/2026

**Phạm vi.** THH Holdings, tài khoản mẫu Nguyễn Minh. Bản HTML dùng những tình huống có sẵn và quy tắc nhận diện tiếng Việt. Các bước tiến triển bằng bộ hẹn giờ trong thẻ trình duyệt. Tải lại cùng thẻ giữ hồ sơ. Mở thẻ khác có thể bắt đầu một phiên mới. Các vai trò dùng để xem trước giao diện và quyết định trên cùng bộ dữ liệu thử.

### Từ yêu cầu của trường đến phương án giao cho Minh

1. Vào **Hôm nay → Giao mục tiêu** hoặc **Việc của tôi → Giao mục tiêu**. Cũng có thể nhập yêu cầu ở Trò chuyện rồi chọn **Giao mục tiêu nhiều bước**. Chọn mẫu **Ngày hội STEM** để xem kế hoạch, hoặc nhập yêu cầu, chọn dự án và hạn rồi bấm **Lập kế hoạch**. Kiểm tra tên việc trước khi **Bắt đầu phối hợp**.
2. Trong cùng hồ sơ, xem Kho hàng, Chuyên viên STEM và Dự án chạy song song. Chọn từng bước để xem kết quả và nguồn. Với mẫu 20 bộ ST-01, kho Hà Nội còn 24 bộ theo sổ. Quyền cho mượn và tình trạng thiết bị vẫn cần xác minh. Bước vận chuyển chờ lịch và địa điểm, bước dự toán chờ đầu vào.
3. Ở từng bước cần bổ sung, nhập nội dung đã xác minh hoặc chọn **Dùng dữ liệu mẫu → Cập nhật và tiếp tục**. Thử lần lượt với vận chuyển và dự toán. Có thể nhờ phòng phụ trách xác minh rồi nhập phản hồi mô phỏng. Không có tin nhắn thật gửi sang phòng khác.
4. Thử đổi riêng số lượng từ 20 lên 30 bộ. Hồ sơ giữ nguyên mã, lịch vận chuyển và bước kỹ thuật. Kho báo thiếu 6 bộ và dự toán cần cập nhật. Bản tổng hợp nêu điều kiện bổ sung thiết bị hoặc chia hai ca, mỗi ca 15 bộ. Các thay đổi khác trong nội dung yêu cầu có thể khiến kế hoạch được lập lại. Lịch sử giữ thông tin trước khi sửa.
5. Thử **Tạm dừng → Tiếp quản**, ghi kết quả một bước rồi **Trả lại Agent**. Nếu hoàn thiện thủ công, kiểm tra danh sách các bước sẽ bỏ qua. **Lưu nháp** giữ hồ sơ mở. **Xác nhận kết quả** chỉ chốt bản nội bộ. **Dừng** kết thúc kế hoạch và giữ lịch sử.
6. Sau khi xác nhận, chọn **Lưu thành quy trình**. Quy trình cá nhân mở ở dạng nháp, bắt đầu thủ công, chưa kích hoạt. Kiểm tra tên bước, quyền từng Agent và nhánh duyệt. Mẫu tái sử dụng giữ cấu trúc công việc và thay nội dung riêng bằng hướng dẫn nhập cho lần sau.

### Đối chiếu màn hình với yêu cầu

| Mã | Tình huống có thể thử | Kết quả và giới hạn |
| --- | --- | --- |
| AGT-03, AGT-09 | Ngày hội STEM, giao kiosk nhiều đợt, rà danh mục Chu Văn An, yêu cầu chưa rõ phòng chủ trì | Theo dõi từng bước, sửa, thêm bước có phụ thuộc và tiếp quản theo hồ sơ. Với 200 kiosk và đợt đầu 50 máy, tồn mẫu 160 máy, còn thiếu 40 máy cho toàn bộ yêu cầu. Mẫu giao nhiều đợt chỉ lập phương án. Luồng báo giá và trình duyệt vẫn có hồ sơ riêng. |
| AGT-04 | Từ **Hôm nay**, nhấn **Mức A** ở gợi ý Chu Văn An. Đổi vai Trưởng phòng để giới hạn mức tối đa trong **Menu và Agent cá nhân**. | Nhân viên chọn phát hiện, soạn nháp hoặc phối hợp trong giới hạn của phòng. Áp dụng cho ca thử rà thiết bị Chu Văn An. Tin đầu vào và phản hồi Kỹ thuật đều là mẫu. |
| AGT-05 | Chọn thứ tự trình bày, xác nhận ghi nhớ, quên tùy chọn và xem trước bàn giao tại việc An Linh | Ghi nhớ riêng tách khỏi bản bàn giao. Đề xuất mẫu cho phòng có bước xét duyệt riêng. Chưa bàn giao giữa hai tài khoản thật. |
| AGT-06 | **Giám sát → Hiệu quả AI**, mở lại hồ sơ đã xác nhận và đối chiếu với báo giá mới duyệt, bị từ chối hoặc đã gửi thử | Mỗi hồ sơ chỉ tính một đầu ra. Báo giá cần gửi thử để đạt mục tiêu gửi. Kế hoạch cần xác nhận nội bộ. Chỉ ước tính công khi có dữ liệu đối chiếu. Chưa có số đo năng suất thật. |
| AGT-07 | Từ tài khoản góc trái dưới, chọn **CEO → Điều hành hôm nay**. Đối chiếu lịch hai trường và giao Kỹ thuật đề xuất phương án. | Hai dự án trùng đội KT-01 một giờ. Chỉ đạo mẫu có người nhận theo phòng, hạn và lịch sử. Thử tiếp nhận trong cùng thẻ. Lịch thật không thay đổi. |
| AGT-08 | **Agent của tôi → Mẫu rà thầu STEM**. Xem trước và chạy thử rồi gửi đề xuất. Đổi vai **Trưởng phòng → Agent của tôi → Quản lý phát hành**. | Mẫu chỉ đọc đối chiếu 20 bộ với phụ lục 24 bộ. Trưởng phòng duyệt trong phòng. Mở rộng toàn THH cần vai CEO. Khi quay lại vai nhân viên, mẫu đã duyệt có nút **Dùng Agent**. Việc phát hành chỉ tồn tại trong phiên thử. |

**Đã kiểm tra.** Trên trình duyệt local đã thử chạy song song, chờ thông tin, tiếp quản, trả lại Agent, đổi số lượng, tải lại, xác nhận nội bộ, tạo quy trình tắt, đối chiếu hiệu quả, xem chỉ đạo CEO và duyệt mẫu theo vai trò. Đã thử mở đường dẫn hồ sơ riêng trong vai Trưởng phòng rồi quay lại vai nhân viên. Hạn “trước 15h ngày mai” được nhận là hạn một lần. Kiểm thử mã gồm `npm run validate`, `node scripts/check-goals.cjs`, `node scripts/check-deadline.cjs` và `node scripts/check-impact.cjs` trong `workspace-site`.

**Chờ backend.** Lưu hồ sơ, phiên bản kế hoạch, mã từng bước, quan hệ phụ thuộc, bằng chứng nguồn, quyết định và lịch sử chuyển người xử lý. Kiểm tra quyền ở máy chủ trước khi mở dữ liệu và trước mỗi hành động. Khi dừng hoặc tiếp quản, hủy việc chưa chạy và đối chiếu kết quả đang về để tránh làm trùng. Cần kiểm thử phân quyền nhiều tài khoản, chuyển việc liên phòng, thông báo, chạy nền, kết nối AI và hệ thống nguồn thật. Bản thử chưa giữ hàng, điều xe, đặt lịch, chi tiền hay liên hệ khách hàng.

<a id="to-chuc"></a>

## Workspace theo loại hình tổ chức · 20/12/2026

### Phạm vi đã thống nhất

Dùng chung nền tảng RunIn.One. Mỗi tổ chức khởi tạo Workspace với bộ Agent, dữ liệu, kho tri thức và quy trình phù hợp. Nhân viên có thể bắt đầu từ công việc hoặc hỏi RunIn AI bằng tiếng Việt. Hệ thống đề xuất Agent phù hợp, cho xem và thay đổi lựa chọn khi cần.

Ba tình huống ưu tiên là hộ kinh doanh, doanh nghiệp nhỏ và UBND xã, phường. Dùng luồng kinh doanh THH đang có để kiểm tra khả năng kết nối phần mềm doanh nghiệp. Dùng hồ sơ STEM Tam Bình làm tình huống minh họa cho phường. Cá nhân, doanh nghiệp lớn, trường học và bệnh viện là hướng mở rộng, chưa có yêu cầu chi tiết trong đợt này.

**Bổ sung cho nguyên tắc dữ liệu gốc ngày 19/12.** Chọn nơi quản lý chính cho từng nghiệp vụ khi thiết lập tổ chức. Đơn vị chưa có phần mềm có thể dùng sổ và bảng dữ liệu cơ bản của RunIn.One. Nếu đã dùng MISA, ERP hoặc hệ thống quản lý văn bản, ưu tiên kết nối và lưu mã tham chiếu tới hồ sơ gốc. Một đơn vị có thể dùng cả hai cách ở các nghiệp vụ khác nhau. Không tự ghi cùng một giao dịch vào hai sổ. Khi đổi hệ thống chính, cần đối chiếu số dư, hồ sơ đang mở và thời điểm chuyển đổi.

Cấu hình hai máy chủ HPE ở phần hạ tầng là phương án triển khai tại chỗ đã thảo luận. Chi phí, tài nguyên tối thiểu và hình thức cung cấp dịch vụ cho hộ kinh doanh còn cần đánh giá riêng.

### Khởi tạo tổ chức và bộ Agent đề xuất

1. Chọn loại hình, quy mô, lĩnh vực và địa bàn. Khai báo người phụ trách và người có quyền xác nhận từng loại hồ sơ. Một người có thể kiêm nhiều vai trò trong phạm vi đơn vị cho phép.
2. Chọn nghiệp vụ cần dùng. Với mỗi nghiệp vụ, khai báo nơi lưu dữ liệu gốc, cách nhập hoặc kết nối, quyền đọc và quyền ghi.
3. Xem trước menu, danh sách Agent, bảng dữ liệu, bộ tri thức, quy trình, lịch nhắc và quyền yêu cầu. Nêu rõ phần có thể dùng ngay, phần thiếu nguồn và phần chờ cấp quyền.
4. Kích hoạt những mục đã chọn. Cho chạy thử bằng dữ liệu mẫu tách biệt. Khi chạy lại thiết lập, giữ tùy chỉnh và tránh tạo trùng Agent, lịch, bảng hoặc quyền.
5. Mở **Hôm nay** theo vai trò. Người dùng nhìn thấy việc phải quyết định, việc Agent đang làm, việc đang chờ và tài liệu cần đọc. Quản trị viên có thể bật, tắt hoặc cập nhật từng Agent.

| Mẫu tổ chức | Người dùng chính | Việc nên hiện đầu tiên |
| --- | --- | --- |
| Hộ kinh doanh | Chủ hộ, người bán hàng, người hỗ trợ kế toán | Khoản thu chi chưa khớp, hóa đơn cần bổ sung, nghĩa vụ sắp đến kỳ |
| Doanh nghiệp nhỏ | Chủ doanh nghiệp, nhân viên kiêm nhiệm, kế toán nội bộ hoặc dịch vụ | Báo giá chờ duyệt, công nợ đến hạn, số liệu chưa đối chiếu, hợp đồng sắp hết hạn |
| UBND xã, phường | Văn thư, lãnh đạo, chuyên viên | Văn bản đến chờ phân công, thay đổi liên quan, nhiệm vụ và báo cáo sắp đến hạn |

### Hộ kinh doanh · 7 Agent đề xuất

| Agent | Dữ liệu được cấp | Kết quả cần kiểm tra |
| --- | --- | --- |
| Hóa đơn và chứng từ | Tệp hóa đơn, ảnh, chứng từ mua bán | Đọc trường dữ liệu, chỉ ra chỗ thiếu, nghi trùng hoặc cần người xác minh |
| Kế toán thu chi | Phiếu thu, phiếu chi, sao kê, giao dịch tiền mặt | Ghép thanh toán với chứng từ, đề xuất phân loại và ghi sổ |
| Kế toán thuế | Hồ sơ thuế của hộ, sổ đã xác nhận, biểu mẫu và bộ quy tắc áp dụng | Lịch nghĩa vụ, bảng tính thử, căn cứ, hồ sơ còn thiếu và bản nháp theo kỳ |
| Kho hàng | Phiếu nhập xuất, mã hàng, số lượng, giá mua | Tồn kho, chênh lệch kiểm kê và dữ liệu tính giá vốn |
| Bán hàng | Đơn hàng, hóa đơn bán ra, thông tin khách hàng | Doanh số, đơn chưa hoàn thành và khoản cần thu |
| Công nợ | Hợp đồng, hạn thanh toán, các khoản đã thu và trả | Số còn phải thu, phải trả, đề xuất nhắc hạn |
| Trợ lý chủ hộ | Dữ liệu đã đối chiếu từ các nghiệp vụ trên | Báo cáo ngày, dòng tiền, lợi nhuận tạm tính và các khoản còn thiếu căn cứ |

**Luồng mẫu.** Chủ hộ gửi hóa đơn nhập hàng. Agent đọc và đánh dấu trường chưa chắc chắn. Hệ thống tìm chứng từ trùng và đối chiếu với phiếu nhận hàng, sao kê hoặc xác nhận tiền mặt. Chủ hộ xem đề xuất, sửa và xác nhận. Nếu đã nhận hàng nhưng chưa trả tiền, hệ thống theo dõi khoản phải trả. Khi thanh toán, ghép giao dịch với khoản nợ đã có. Không tự coi hóa đơn đầu vào là bằng chứng đã chi tiền hoặc toàn bộ giá trị hàng nhập là chi phí của kỳ.

**Theo dõi thuế từ đầu kỳ.** Ghi loại hình, ngành nghề, phương pháp tính, kỳ áp dụng, nguồn quy định và người xác nhận cấu hình. Theo dõi dữ liệu phát sinh hằng ngày, đối chiếu định kỳ và lập hồ sơ năm khi áp dụng. Tách tiền thực thu, thực chi, doanh thu, chi phí và số liệu dùng tính thuế. Khi thiếu cấu hình, chứng từ hoặc quy tắc đã kiểm chứng, hiển thị phần còn thiếu và dừng kết luận số thuế.

Agent giải thích và đề xuất. Phép tính dùng quy tắc có phiên bản, ngày hiệu lực, căn cứ và bộ kiểm thử. Mỗi số liệu mở được dữ liệu đầu vào, công thức và kỳ tính. Người có thẩm quyền duyệt trước khi ghi sổ, chốt kỳ, ký hoặc nộp. Duyệt nội bộ, gửi hồ sơ và nhận biên nhận là ba sự kiện riêng.

### Doanh nghiệp nhỏ · Các nhóm Agent đề xuất

| Nhóm | Nghiệp vụ |
| --- | --- |
| Điều hành | Trợ lý giám đốc, tổng hợp báo cáo, phân tích dòng tiền |
| Kế toán | Chứng từ, kế toán tổng hợp, thuế, công nợ, đối soát ngân hàng |
| Kinh doanh | Khách hàng, tra tồn, báo giá, đơn hàng và chăm sóc sau bán |
| Nhân sự | Tuyển dụng, chấm công, nghỉ phép và tiền lương theo phạm vi được cấp |
| Hành chính | Văn bản, lịch họp, hợp đồng và nhắc việc |
| Mua hàng | So sánh nhà cung cấp, báo giá đầu vào và đề nghị mua |
| Pháp chế | Theo dõi thay đổi quy định và rà soát điều khoản hợp đồng |
| Marketing | Nội dung, kế hoạch kênh và phân tích thị trường |

**Luồng mẫu.** Giám đốc hỏi “Khách nào chậm trả, hợp đồng nào sắp hết hạn và tiền có đủ trả lương tháng này không?”. RunIn AI chia việc cho các Agent được phép. Báo cáo ghi thời điểm chốt số liệu, khoản dự kiến và số đã xác nhận. Khi thiếu quyền xem lương hoặc dữ liệu ngân hàng, trả phần độc lập và chỉ rõ phần chưa kết luận được. Cho lập nháp nhắc công nợ từ kết quả, kiểm tra người nhận và nội dung trước khi gửi.

Doanh nghiệp có cấu hình kế toán, thuế và phê duyệt riêng. Chỉ tái sử dụng những phần phù hợp từ luồng xử lý chứng từ của hộ kinh doanh.

### UBND xã, phường · 13 Agent đề xuất theo nhóm

| Nhóm | Agent chuyên môn | Đầu ra |
| --- | --- | --- |
| Tiếp nhận và theo dõi | Văn thư, Theo dõi pháp luật, Theo dõi chỉ đạo điều hành | Danh sách văn bản mới, số đến nếu có, loại văn bản và nơi xử lý đề xuất |
| Điều hành | Phân tích tác động, Trợ lý lãnh đạo, Quản lý nhiệm vụ | Hồ sơ bị ảnh hưởng, đề xuất giao việc, đầu mối, hạn và cảnh báo |
| Văn bản và báo cáo | Soạn thảo văn bản, Tổng hợp báo cáo | Dự thảo có căn cứ, phụ lục, số liệu và người duyệt |
| Chuyên ngành | Tài chính – ngân sách, Đầu tư – đấu thầu, Văn hóa – xã hội, Đất đai – xây dựng, Tiếp nhận phản ánh | Danh sách hồ sơ cần rà soát, tài liệu còn thiếu, dự thảo trả lời theo thẩm quyền |

| Nguồn | Cách tiếp nhận dự kiến | Phân biệt khi xử lý |
| --- | --- | --- |
| Pháp luật quốc gia | Cơ sở dữ liệu quốc gia về pháp luật, Công báo, Chính phủ, bộ ngành | Theo dõi luật, nghị định, thông tư, phạm vi và hiệu lực từng phần khi có căn cứ |
| Địa phương | Cổng công khai hoặc kết nối được cấp quyền của tỉnh, thành phố, sở, ngành | Lọc theo địa bàn, lĩnh vực, cơ quan và đối tượng áp dụng |
| Chỉ đạo và công văn đến | Hệ thống quản lý văn bản và điều hành của đơn vị | Theo số đến, nơi nhận, ý kiến chỉ đạo, yêu cầu báo cáo và hạn xử lý |
| Nội bộ | Quy chế, kế hoạch, biên bản, biểu mẫu và hồ sơ công việc được chia sẻ | Áp dụng quyền theo hồ sơ, đơn vị và người phụ trách. Giữ bản gốc và lịch sử điều chỉnh |

**Luồng mẫu tại Tam Bình.** Chuyên viên đăng ký theo dõi giáo dục và STEM. Khi có tài liệu mới, hệ thống nhận diện văn bản theo nguồn, số ký hiệu, cơ quan, ngày ban hành và phiên bản. Nếu xuất hiện ở nhiều kênh, liên kết cùng văn bản và giữ riêng từng lần nhận có chỉ đạo khác nhau. Đối chiếu điều khoản với phiên bản trước, xác định hồ sơ dự toán 2027 có thể bị ảnh hưởng và dẫn về đoạn gốc.

- Văn bản công khai mới tạo thông báo theo dõi. Văn bản đến có yêu cầu xử lý đi qua văn thư và người có thẩm quyền phân công. Một văn bản có thể phát sinh nhiều nhiệm vụ.
- Ghi rõ hạn nêu trong văn bản và hạn nội bộ được giao. Nếu thiếu căn cứ hoặc chưa rõ hiệu lực, chuyển chuyên viên xác minh. Không tự suy ra hạn, tính bắt buộc hoặc nguồn kinh phí.
- Lãnh đạo duyệt giao việc. Chuyên viên nhận nhiệm vụ, đính kèm kết quả, trình dự thảo. Theo dõi đến khi có xác nhận xử lý tại hệ thống chính. Giữ liên kết từ báo cáo về công việc và văn bản nguồn.
- Khi nguồn ngừng cập nhật, hiển thị lần kiểm tra thành công gần nhất và cảnh báo mất kết nối. Không báo “không có văn bản mới” khi chưa lấy được dữ liệu. Loại tài liệu bí mật nhà nước khỏi luồng thử nghiệm thông thường.

<a id="truy-vet"></a>

## Từ HTML đến backend

### Hiện trạng kiểm tra ngày 20/12/2026

Đối chiếu bản local trong `workspace-site/worker/` và kiểm thử tại `workspace-site/scripts/check-sales.cjs`. Bản chạy thử của nhân viên kinh doanh lấy từ mã nguồn trong dự án. `RunInOne_Workspace_Local.html` là bản xuất để thử trực tiếp. Khi phát triển, cập nhật mã nguồn rồi dựng lại HTML để tránh mất thay đổi.

| Phạm vi | Bằng chứng trên bản local | Phần còn chờ |
| --- | --- | --- |
| Agent và vai trò | `sales-catalog.js`, `sales-agents.js`, `sales-base34.js` có RunIn AI và 9 Agent gồm Kinh doanh, Kho hàng, Tài chính, Thư ký họp, Tài liệu, Dự án, Chuyên viên STEM, Kiểm soát hồ sơ, Trợ lý cá nhân. Có 4 vai trò thử gồm nhân viên kinh doanh, trưởng phòng, CEO và quản trị viên. | Hà và Huy có danh sách Agent mẫu riêng. Trình khởi tạo tổ chức, phân quyền máy chủ và việc chạy Agent thật còn chờ triển khai. |
| Tài liệu và Kho tri thức | `sales-knowledge45.js`, `sales-ingest46.js`, `sales-search46.js`, `sales-sync46.js`, `sales-studio.js` đã thử nhập Markdown, đối chiếu 5 đoạn, tải lại cùng thẻ, tạo phiên bản mới, mở Điều 5, bỏ nguồn, đồng bộ mẫu hai lần và tra thử bộ trong Agent Studio. | Lưu tệp lâu dài, OCR/PDF, tìm kiếm ngữ nghĩa, kiểm tra quyền máy chủ và đồng bộ nền thật. |
| Theo dõi và tích hợp | `sales-watch45.js` dùng tình huống mẫu để lọc, so sánh, xem ảnh hưởng và tạo việc. `sales-connect34.js` mô phỏng kết nối. | Cần nguồn được cấp phép, đồng bộ thật, xử lý thay đổi hiệu lực, phân công và phản hồi liên hệ thống. |
| Nghiệp vụ và phiên | Đã thử đăng nhập và quản lý phiên. `sales-api45.js` dùng dữ liệu mẫu theo thẻ. Báo giá có thể tính VAT từ mức nhập vào. | Sổ nghiệp vụ, quy tắc kế toán và thuế, dữ liệu liên thiết bị, phân quyền nhiều tổ chức và kiểm toán máy chủ. |

### Mã yêu cầu và tiêu chí nghiệm thu đề xuất

Các mã dưới đây bổ sung cho lộ trình 11 đợt ngày 19/12. **P0** ưu tiên luồng nghiệp vụ cốt lõi trong bản thử. **P1** ưu tiên sau khi luồng chính ổn định. Giữ mã từ khi thiết kế giao diện đến khi viết kiểm thử backend.

| Mã | HTML cần thể hiện | Backend cần bảo đảm | Ca nghiệm thu |
| --- | --- | --- | --- |
| ORG-01 · P0 | Chọn loại hình, nghiệp vụ, người phụ trách và nguồn chính | Cấu hình theo tổ chức, phiên bản mẫu và quyền | Khởi tạo lại cùng cấu hình không nhân đôi Agent hoặc lịch. Hộ kinh doanh không thấy menu văn thư xã. |
| AGT-01 · P0 | Danh mục Agent theo ngành, xem quyền, bật và tắt, chỉ ra cấu hình thiếu | Tách mẫu Agent khỏi bản cài tại đơn vị, kiểm tra quyền khi chạy | Tắt Agent thì dừng lượt tự động mới, giữ lịch sử và hồ sơ đã tạo. |
| AGT-03 · P0 | Một hồ sơ cho mục tiêu, việc từng Agent đang làm, kết quả và quyết định đang chờ | Kiểm tra quyền từng bước, lưu nguồn và lịch sử, tiếp tục đúng bước sau duyệt | Thử thiếu hàng và chờ duyệt. Tải lại vẫn thấy tiến độ, không tạo trùng báo giá, không lộ sổ công nợ. |
| AGT-04 · Đã chốt quyền cấu hình | Agent Studio hiển thị giới hạn của doanh nghiệp và lựa chọn cá nhân. Việc của tôi hiện nguồn, lý do và kết quả. | Kiểm tra quyền khi lưu và trước từng hành động, ghép đúng yêu cầu, theo dõi phiên bản và dừng khi tiếp quản. | Thử hạ quyền khi Agent chuẩn bị chuyển việc. Tin về máy chiếu không ảnh hưởng đến báo giá robot. Nhận trùng tin không nhân đôi việc. |
| AGT-05 · Đã chốt cách ghi nhớ | Quản lý ghi nhớ cá nhân trong Agent Studio, xem trước bản bàn giao trong hồ sơ | Chỉ lưu thói quen đã xác nhận, giữ nguồn và phạm vi, kiểm tra duyệt trước khi dùng chung. Kiểm tra lại quyền khi đổi người phụ trách. | Người nhận thấy hai mốc giờ của An Linh và việc cần hỏi, không thấy ghi chú riêng. Lựa chọn mã hàng lần trước không tự áp dụng. |
| AGT-06 · Đề xuất | Mở rộng Giám sát → Hiệu quả AI theo vai trò, truy về hồ sơ và bước chờ | Gắn lượt chạy, phiên bản, sự kiện, chi phí và kết quả với cùng mã hồ sơ, chống đếm trùng | Thử từ chối, làm lại, chạy song song và chờ khách. Không tự quy đổi thời gian khi thiếu dữ liệu. |
| AGT-07 · Đã chốt Agent điều hành | Từ Hôm nay mở căn cứ, hỏi sâu, xác nhận giao việc và theo dõi kết quả | Kiểm tra quyền từng lãnh đạo, lưu nguồn, chỉ đạo, hạn, trạng thái và kết quả theo hồ sơ | Hai dự án STEM trùng lịch chỉ tạo một yêu cầu điều phối. Không tự đổi lịch đã cam kết hoặc hiển thị dữ liệu ngoài quyền. |
| AGT-08 · Đã chốt phân quyền | Tạo Agent riêng, đề xuất chia sẻ, thử theo vai trò và phát hành đúng phạm vi | Lưu phiên bản, người quản lý, phạm vi và quyết định duyệt. Kiểm tra quyền mỗi lần chạy. | Thử phát hành trong phòng rồi mở rộng toàn doanh nghiệp. Hai người dùng chung phiên bản nhận kết quả theo quyền. Thu hồi quyền nguồn vẫn có hiệu lực khi khôi phục bản cũ. |
| AGT-09 · Đã chốt phương án C | Xem, sửa, bổ sung, dừng hoặc tiếp quản kế hoạch trong Chi tiết công việc | Kiểm tra quyền từng bước, theo dõi phụ thuộc, chờ quyết định đúng phạm vi và ghi nhận tiếp quản | Khi chờ duyệt điều xe vẫn tra được kho. Khi Minh tiếp quản, không tự chạy bước tiếp theo. Hạn 15h hôm nay không tạo lịch hằng ngày. |
| KB-01 · P0 | Chọn bộ tri thức chuyên ngành, xem nguồn và đoạn trích | Kiểm tra quyền tổ chức, người dùng, Agent, tài liệu và phiên bản | Thu hồi quyền một tệp rồi hỏi lại, mở liên kết cũ và tra thử trong Studio đều không trả nội dung đó. |
| SRC-01 · P0 | Thêm nguồn, hẹn lịch, xem kết quả, lỗi và thử lại | Lưu mốc đồng bộ thành công, nhận diện nội dung trùng và theo dõi thay đổi | Chạy hai lần cùng bản chỉ tạo một hồ sơ. Lượt lỗi giữ mốc cũ và hiển thị cảnh báo. |
| DATA-01 · P0 | Chọn sổ của RunIn.One hoặc phần mềm đang có cho từng nghiệp vụ | Ràng buộc nơi ghi chính, mã nguồn ngoài và đối soát | Kết nối bị ngắt không tự chuyển sang ghi một sổ thứ hai. |
| HKD-01 · P0 | Nhập hóa đơn, đối chiếu, sửa, xác nhận, xem sổ và công nợ | Quản lý chứng từ, nghiệp vụ, thanh toán và liên kết điều chỉnh | Nhập hóa đơn mua chịu hai lần chỉ có một khoản phải trả. Thanh toán một phần chỉ giảm số còn nợ tương ứng. |
| TAX-01 · P0 | Hồ sơ thuế, lịch, bảng tính thử và dự thảo theo kỳ | Bộ quy tắc có phiên bản, thời gian áp dụng, đầu vào và dấu vết phép tính | Thiếu phương pháp tính phải yêu cầu bổ sung. Thay quy tắc mới không tự sửa kỳ đã chốt. |
| SME-01 · P0 | Hỏi nhiều Agent, xem báo cáo, nguồn và phần còn thiếu | Tổng hợp theo quyền, thời điểm dữ liệu và trạng thái xác nhận | Có quyền xem công nợ nhưng thiếu quyền lương thì vẫn trả phần công nợ, không tiết lộ lương hoặc kết luận đủ tiền. |
| GOV-01 · P0 | Theo dõi văn bản, xem thay đổi, điều khoản và hồ sơ liên quan | Quản lý văn bản, từng lần nhận, quan hệ sửa đổi và hiệu lực | Một thông tư ở hai nguồn không tạo hai cảnh báo giống nhau. Công văn giao việc kèm theo vẫn có hồ sơ nhận riêng. |
| GOV-02 · P0 | Đề xuất nhiệm vụ, duyệt phân công, nhắc hạn, lập báo cáo | Liên kết người giao, người nhận, hạn gốc, hạn nội bộ, kết quả và mã phản hồi | Tin công khai không tự giao việc. Một công văn giao hai nhiệm vụ phải theo dõi riêng từng kết quả. |
| APR-01 · P0 | So sánh bản nháp với bản duyệt và theo dõi gửi | Xác minh quyền, phiên bản được duyệt, chống gửi lặp, lưu biên nhận | Sửa dữ liệu sau duyệt phải duyệt lại. Nếu chưa rõ kết quả gửi, đối soát trước khi thử lại. |
| HOME-01 · P1 | Hôm nay và báo cáo điều hành theo mẫu tổ chức | Tổng hợp từ dữ liệu cùng tổ chức và đúng phạm vi | Mỗi chỉ số mở ra đúng danh sách hồ sơ nguồn và thời điểm cập nhật. |
| AGT-02 · P1 | Xem thay đổi phiên bản Agent, thử và khôi phục | Quản lý phiên bản, giữ tùy chỉnh và lịch sử chạy | Cập nhật mẫu không ghi đè quyền riêng hoặc tự bật thêm quyền ghi. |

### Dữ liệu và nguyên tắc tích hợp đề xuất

Các trường sau dùng để thống nhất ý nghĩa giữa bản mô phỏng và API. Tên bảng, tuyến API và cách tách dịch vụ còn mở.

| Nhóm | Thông tin cần giữ xuyên suốt |
| --- | --- |
| Tổ chức, người dùng và Agent | `organization_id`, người dùng, vai trò, mẫu tổ chức, mã Agent, phiên bản, người chịu trách nhiệm, công cụ và nguồn được phép |
| Nguồn và tài liệu | Hệ thống chính, mã ngoài, mã tài liệu, phiên bản, vị trí trích dẫn, mức bảo mật, lần đồng bộ gần nhất, lỗi và lịch sử |
| Kế toán và thuế | Mã chứng từ, đối tác, ngày phát sinh, số tiền và tiền tệ, thanh toán đã ghép, bút toán đề xuất, kỳ, quy tắc, người duyệt, liên kết điều chỉnh |
| Văn bản và nhiệm vụ | Cơ quan, số ký hiệu, ngày ban hành, ngày hiệu lực, phiên bản, lần nhận, chỉ đạo, điều khoản, hồ sơ liên quan, đầu mối, thời hạn và kết quả |
| Thao tác và phê duyệt | Mã yêu cầu, lượt chạy, người hoặc Agent thực hiện, phiên bản đầu vào, quyết định, thời điểm, mã chống trùng, kết quả ghi và biên nhận nếu có |

- Máy chủ xác định tổ chức và quyền từ phiên hợp lệ. Áp dụng cùng phạm vi cho dữ liệu, tệp, chỉ mục tìm kiếm, bộ nhớ đệm, hàng đợi, nhật ký và báo cáo. Kiểm thử hai đơn vị có cùng số hóa đơn hoặc cùng số công văn.
- Tách trạng thái tài liệu, tình trạng thanh toán, tình trạng phê duyệt và kết quả gửi. Cho phép lần theo một chỉ số trên Hôm nay đến nghiệp vụ, quyết định và tài liệu gốc.
- Dùng số thập phân cho tiền, quy định cách làm tròn trong từng bộ quy tắc. Khóa phiên bản đã duyệt, tạo bản điều chỉnh có liên kết khi cần sửa.
- Giữ dữ liệu thử tách khỏi dữ liệu thật. Chưa có nguồn được cấp quyền thì hiển thị thiếu kết nối hoặc cho nhập tệp được phép. Không dùng dữ liệu mẫu để lấp phần thiếu trong báo cáo thật.

### Căn cứ cần rà soát trước khi lập trình quy tắc

| Chủ đề | Nguồn tham chiếu chính thức | Điểm cần xác nhận |
| --- | --- | --- |
| Kế toán hộ kinh doanh | [Thông tư 152/2025/TT-BTC](https://chinhphu.vn/?docid=216533&orggroupid=4&pageid=27160) | Đối tượng, loại sổ, biểu mẫu và chứng từ của từng trường hợp |
| Thuế hộ kinh doanh | [Nghị định 68/2026/NĐ-CP](https://vanban.chinhphu.vn/?docid=217111&pageid=27160) và [Nghị định 141/2026/NĐ-CP](https://congbao.chinhphu.vn/van-ban/nghi-dinh-so-141-2026-nd-cp-469455.htm) | Phương pháp, kỳ, nghĩa vụ kê khai và quyết toán theo thời điểm áp dụng |
| Văn thư | [Nghị định 30/2020/NĐ-CP](https://vanban.chinhphu.vn/?docid=199378&pageid=27160) và quy chế của từng địa phương | Nơi tiếp nhận, số đến, thẩm quyền phân công, phát hành, theo dõi và lưu hồ sơ |
| Nguồn pháp luật | [Dịch vụ dữ liệu văn bản pháp luật](https://ws.vbpl.vn/) và [Công báo điện tử](https://congbao.chinhphu.vn/) | Điều kiện khai thác, quyền truy cập, độ đầy đủ của lịch sử và quan hệ sửa đổi |

Danh mục khởi đầu ngày 20/12/2026. Trước khi áp dụng phải rà soát văn bản còn hiệu lực, sửa đổi, hướng dẫn liên quan và có người phụ trách chuyên môn kiểm tra bộ ca tính mẫu. Chưa chốt bất kỳ ngưỡng doanh thu, thuế suất hay hạn kê khai cố định nào trong tài liệu này.

<a id="quyet-dinh"></a>

## Nhật ký quyết định và nội dung trao đổi tiếp

| Ngày | Quyết định hoặc kết quả | Phạm vi |
| --- | --- | --- |
| 19/12/2026 | Chọn kiến trúc tại chỗ và Hybrid AI, giữ Workspace hiện có, ưu tiên tri thức và đào tạo | Định hướng sản phẩm. Chi tiết Workflow lưu trong `RunInOne_AgenticOS_Workflows.md`. |
| 20/12/2026 | Đối chiếu mã AgenticOS, cập nhật Tài liệu và Kho tri thức, kiểm tra luồng nhập, trích nguồn và gắn bộ cho Agent | HTML local của nhân viên. Đồng bộ ngoài vẫn mô phỏng. |
| 20/12/2026 | Dùng một nền tảng với mẫu theo loại hình, hỗ trợ đơn vị chưa có phần mềm và đơn vị đã có hệ thống nguồn | Bổ sung yêu cầu cho hộ kinh doanh, doanh nghiệp nhỏ và xã, phường. Lần cập nhật này chỉ thay đổi tài liệu. |
| 20/12/2026 | ORG-01, AGT-01, HKD-01, TAX-01, GOV-01 và GOV-02 đã có luồng HTML thử với ba tài khoản cấu hình sẵn | Đã kiểm tra chọn và đổi tài khoản trên Chrome. Dữ liệu theo thẻ. THH giữ quy trình nhân viên kinh doanh hiện có. |
| 20/12/2026 | AGT-03 · Chốt [phương án C](#agent-doanh-nghiep) cho Workspace doanh nghiệp, kết hợp Agent cá nhân với Agent chuyên môn dùng chung | Đã chốt mô hình. Cần xác định quyền tự thực hiện và ngưỡng trình duyệt cho từng nghiệp vụ tại THH. |
| 20/12/2026 | AGT-03 · Đề xuất tách quyền theo hành động và theo dõi giao hàng từng đợt. Đã đối chiếu mã luồng báo giá. | Chưa chốt quyền tự giao việc xác minh nội bộ. Chưa thay đổi HTML hoặc backend. |
| 20/12/2026 | AGT-03 · Chốt phương án C về phân công liên phòng ban. Agent cá nhân tự gửi yêu cầu. Agent phòng nhận tự xử lý hoặc phân công người phù hợp. | Giải quyết điểm còn mở về xác minh nội bộ, giữ quyền quản lý nhân sự ở phòng nhận. Mới cập nhật tài liệu. |
| 20/12/2026 | AGT-04 · Đề xuất Agent chủ động phát hiện và chuẩn bị việc, dùng tình huống THCS Chu Văn An để kiểm tra ghép hồ sơ | Cần chốt khi nào được tự yêu cầu phòng khác xác minh nếu nhân viên chưa trực tiếp giao việc. Chưa thay đổi HTML hoặc backend. |
| 20/12/2026 | AGT-04 · Doanh nghiệp đặt mức chủ động tối đa theo nghiệp vụ. Nhân viên tự cấu hình Agent cá nhân trong giới hạn đó. | Đã chốt nguyên tắc phân quyền. Các mức A, B, C và ca kiểm thử là đề xuất. Chưa thay đổi HTML hoặc backend. |
| 20/12/2026 | AGT-05 · Đề xuất tách thói quen cá nhân, hồ sơ công việc và tri thức dùng chung. Bổ sung ca bàn giao An Linh. | Cần chốt cách xác nhận trước khi Agent lưu thói quen suy ra từ các lần chỉnh sửa. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-05 · Chốt phương án C. Agent đề xuất ghi nhớ, nhân viên xác nhận một lần theo phạm vi. Nghiệp vụ lưu theo hồ sơ, tri thức dùng chung cần phê duyệt. | Đã chốt nguyên tắc. Giao diện và ca kiểm thử bàn giao vẫn là đề xuất. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-06 · Đề xuất đo theo đầu ra nghiệp vụ và công thực tế. Đã tái hiện việc quy đổi cả hồ sơ bị từ chối trong kiểm thử hàm. | Cần chốt tiêu chí hoàn tất theo nghiệp vụ và phạm vi báo cáo. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-07 · Chốt xây dựng Agent điều hành riêng cho CEO và Ban giám đốc của Workspace doanh nghiệp. | Đề xuất tích hợp với Hôm nay, Trò chuyện, Giám sát và Phê duyệt. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-08 · Đề xuất tự tạo Agent phòng ban trong Agent Studio và chạy thử với tình huống rà hồ sơ thầu giáo dục. | Cần chốt ai được tạo, phát hành trong phòng và duyệt khi mở rộng phạm vi. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-08 · Chốt phân quyền tạo và phát hành Agent. Nhân viên đề xuất chia sẻ, trưởng phòng duyệt trong phòng, Ban giám đốc duyệt phạm vi toàn doanh nghiệp. | IT quản lý quyền hệ thống và tài nguyên. RunIn.One cung cấp nền tảng, công cụ và Agent tiêu chuẩn. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-09 · Đề xuất lập kế hoạch cho việc phát sinh, giao từng phần theo quyền và lưu lại cách làm. Tái hiện lỗi nhầm hạn một lần với lịch lặp khi lưu Workflow. | Cần chốt cách xác định người theo dõi và quyền bắt đầu khi chưa có phòng chủ trì. Chưa sửa HTML hoặc backend. |
| 20/12/2026 | AGT-09 · Chốt phương án C. Agent tự lập kế hoạch, phối hợp và làm ngay phần an toàn đã được ủy quyền. Nhân viên có thể can thiệp hoặc tiếp quản bất cứ lúc nào. | Quy tắc chọn đầu mối khi chưa rõ phòng chủ trì và cách lưu quy trình còn ở mức đề xuất. Chưa sửa HTML, backend hoặc lỗi nhận diện lịch. |
| 20/12/2026 | AGT-03 đến AGT-09 · [Cập nhật HTML Workspace doanh nghiệp và kiểm tra trên trình duyệt](#thu-workspace-47). | Đã thử giao mục tiêu, xử lý song song, tiếp quản, xác nhận, tạo quy trình nháp và đổi vai. Chờ kiểm soát ở máy chủ và kết nối thật. |
| 20/12/2026 | APP-01 đến APP-03 · Chốt [trung tâm dịch vụ nội bộ](#ung-dung-doanh-nghiep), mở từ danh mục hoặc Trò chuyện. | Giữ menu Ứng dụng. Thử danh mục do doanh nghiệp cấu hình trên dữ liệu THH, dùng lại các luồng hiện có. |
| 20/12/2026 | APP-01 đến APP-03 · Đã thử danh mục 13 nghiệp vụ, tạo nháp qua chat, xem quyền và quản trị danh mục. | Khắc phục tạo trùng nháp điều xe và mua hàng khi đổi cách nhập. Agent và nguồn gắn theo mẫu, chờ backend thực hiện quyền và giao dịch thật. |

**Các điểm cần bàn tiếp**

1. Sau khi thử ba tài khoản, chọn phần cần ưu tiên tiếp theo giữa thiết lập nguồn dữ liệu theo nghiệp vụ, cấu hình Agent và báo cáo tổng hợp cho chủ doanh nghiệp nhỏ.
2. Xác định loại hình hộ kinh doanh mẫu, đối tượng duyệt, phạm vi ghi sổ, định dạng hóa đơn và cách bàn giao cho kế toán dịch vụ.
3. Chọn các nghiệp vụ doanh nghiệp giữ ở MISA hoặc ERP, dữ liệu nào RunIn.One quản lý và cách đối chiếu khi mất kết nối.
4. Chọn hệ thống quản lý văn bản địa phương có thể tích hợp, lĩnh vực theo dõi, người xác minh hiệu lực và cấp duyệt giao việc.
5. Xác định mô hình triển khai, cách tách dữ liệu khách hàng, tài nguyên và chi phí cho từng nhóm.

**Cách duy trì một luồng thông tin**

Mỗi lần trao đổi, cập nhật ngay mục liên quan và thêm một dòng nhật ký có ngày, mã yêu cầu, quyết định, điểm thay đổi và nội dung còn mở. Nếu thay thế quyết định cũ, ghi rõ phần bị thay thế và giữ lại lý do. Khi sửa HTML, ghi màn hình, dữ liệu thử, cách tái hiện, kết quả và giới hạn. Khi làm backend, gắn cùng mã với API, quyền, quy tắc, trạng thái lỗi và kiểm thử tích hợp. Ghi mã commit khi đã có. Không ghi mật khẩu, khóa kết nối hoặc chứng từ thật vào tài liệu.

### ORG-01 và AGT-01 · Quyết định thử ba tài khoản ngày 20/12/2026

Đăng thống nhất cập nhật HTML và tạm thời đặt ba lựa chọn trên cùng một trang local. Mỗi lựa chọn mở trực tiếp không gian làm việc đã cấu hình. Người thử có thể đổi tài khoản rồi quay lại trong cùng thẻ. Đây là các danh tính minh họa phục vụ kiểm thử giao diện. Đăng nhập thật tiếp tục dùng cơ chế xác thực riêng.

| Tài khoản mẫu | Vai trò và đơn vị minh họa | Luồng cần thử |
| --- | --- | --- |
| `ha.hkd` | Nguyễn Thu Hà, chủ hộ kinh doanh An Nhiên | Nhập hóa đơn mua chịu, xác nhận, trả một phần, kiểm tra sổ thu chi, công nợ và hồ sơ thuế nháp |
| `minh.kd` | Nguyễn Minh, nhân viên kinh doanh THH Holdings | Giữ Workspace hiện có, gồm công việc, báo giá, tài liệu, kho tri thức và Agent Studio |
| `huy.tb` | Trần Quang Huy, chuyên viên Văn hóa – Xã hội, UBND phường Tam Bình | Phân biệt văn bản đến và văn bản theo dõi, mở nguồn, xem ảnh hưởng, đề xuất giao việc và soạn báo cáo |

Hai tên mới và dữ liệu nghiệp vụ là ví dụ thiết kế. Mỗi lựa chọn có phạm vi lưu riêng trong phiên thử. Kiểm tra tải lại, chuyển qua lại cả ba tài khoản và thu gọn menu. Chưa cấp quyền truy cập hệ thống thật, tự nộp hồ sơ thuế hay ban hành văn bản. Backend sau này xác định danh tính và quyền từ phiên máy chủ.

### Kết quả thử ba tài khoản · 20/12/2026

Mở [RunIn.One local](http://127.0.0.1:53825/) trên máy chạy bản thử. Nhấp một thẻ để vào ngay. Bấm **Đổi tài khoản** ở cuối menu trái để quay lại. Các thẻ dùng dữ liệu mẫu. Mở **Đăng nhập bằng mật khẩu** nếu cần kiểm tra phiên xác thực riêng. Cổng 4177 chạy bản nhân viên cũ tại thời điểm kiểm tra.

| Mã | Cách kiểm tra | Kết quả |
| --- | --- | --- |
| ORG-01, AGT-01 | Trên Chrome, chuyển Hà → Huy → Minh → Hà. Thu gọn menu, mở Công nợ rồi tải lại. Kiểm tra quyền của Agent Kế toán thuế. | Ba thẻ mở đúng vai trò. Số dư của Hà và việc đã giao của Huy được giữ riêng khi đổi qua lại. Hộ kinh doanh có 7 Agent mẫu, phường có 13. Tắt Agent ẩn nút hỏi riêng, vẫn giữ lịch sử. |
| HKD-01 | Xác nhận mua chịu HD-2612-089 trị giá 3.100.000 đ, ghi trả 1.000.000 đ, hỏi “Còn phải trả bao nhiêu?”. | Chrome hiển thị 2.100.000 đ còn nợ trên hóa đơn và 4.700.000 đ tổng phải trả. Câu trả lời liên kết đến Công nợ. Kiểm thử logic riêng đã kiểm tra trùng và cập nhật tồn kho. |
| TAX-01 | Mở Hồ sơ thuế, chọn kỳ và nhập tỷ lệ giả định để tính thử. | Kiểm thử logic đã tạo nháp. Chưa có bộ quy tắc thuế áp dụng thực tế, ký hoặc nộp hồ sơ. |
| GOV-01, GOV-02 | Mở mẫu CV-42 về STEM Tam Bình, xem trích nguồn và yêu cầu khảo sát. Đề xuất việc, trình lãnh đạo rồi mô phỏng duyệt. | Chrome hiển thị Đã giao, hạn nội bộ 22/12 và hạn báo cáo 25/12/2026. Câu hỏi về STEM dẫn tới CV-42 và TT-08 mẫu. Kiểm thử logic đã chạy tiếp qua soạn và duyệt báo cáo. |
| THH, KB-01 | Mở Hôm nay, Hộp thư, Tài liệu, Kho tri thức, thu gọn menu và đổi tài khoản. | Các màn hình mở được. Bộ kiểm thử nhân viên hiện có đã chạy lại thành công. Mẫu THH chưa bao phủ toàn bộ nghiệp vụ kế toán doanh nghiệp nhỏ. |

**Mã nguồn và cách dựng lại.** Sửa các mẫu ở `workspace-site/preview/` và luồng nhân viên ở `workspace-site/worker/`. Từ `workspace-site/` chạy `npm run build:preview` và `npm run validate`. Từ thư mục dự án, lệnh `node .home-dec17/v22/preview25.mjs` khởi động bản local ở cổng 53825 khi cổng trống và cấu hình đăng nhập local có sẵn. Trang chọn tài khoản được dựng riêng bằng `scripts/preview.mjs`, tách khỏi bản triển khai của máy chủ.

**Giới hạn của bản thử.** Ba lựa chọn là cấu hình sẵn cho HTML. Dữ liệu lưu trong phiên của thẻ, có thể mất khi đóng thẻ. Chỉ dùng dữ liệu giả lập. Phân tách dữ liệu trong trình duyệt phục vụ kiểm thử giao diện. Backend cần xác thực người dùng, kiểm tra quyền theo tổ chức và nguồn ở mỗi thao tác, quản lý hồ sơ lâu dài và lưu dấu vết phê duyệt. Agent trả lời theo logic mẫu. Chưa có đồng bộ văn bản thật hoặc phát hành báo cáo.

### Quy ước giao diện dùng chung · ORG-01 · 20/12/2026

Lấy Workspace nhân viên THH làm chuẩn cho hộ kinh doanh và UBND xã, phường. Qua kiểm tra Chrome, hai bản mới dùng tiêu đề 25 px và tên mục 16 px, trình duyệt tự tạo nét đậm. THH dùng 20 px và 14 px trên trang Hôm nay. Dùng chung CSS trang Hôm nay để các lần cập nhật tiếp theo giữ cùng cách trình bày.

- Nền nội dung trắng, chữ chính gần đen, mô tả xám. Cỡ chữ nội dung và menu 13 px, chú thích 12 px, nhãn trạng thái 11 px. Tắt tạo nét đậm giả. Chỉ nhấn tiêu đề, lựa chọn hiện hành, số liệu chính và việc cần chú ý.
- Đặt ngày trên lời chào, ưu tiên Việc của tôi. Giữ màu xanh cho thao tác trên thanh bên và mục đang chọn. Cùng vị trí tìm kiếm, thu gọn và đổi tài khoản.
- Từng đơn vị giữ các nghiệp vụ, số liệu, Agent và nguồn dữ liệu riêng. Khi nghiệm thu, đối chiếu cả bảng dữ liệu, biểu mẫu, hộp thoại và menu thu gọn.

**Kiểm tra trên Chrome sau khi sửa.** Đã mở 10 màn hình của Hà và 9 màn hình của Huy ở kích thước 1470 × 797. Cả hai dùng trực tiếp `worker/sales-today.css` cho Hôm nay. Đã đối chiếu với Minh về cỡ chữ, độ đậm, màu và vị trí của lời chào, tên mục Việc của tôi, hàng menu được chọn và hàng menu thường. Các mục này khớp bản THH. Đã thử mở chứng từ, hồ sơ STEM, chuyển nhóm việc, thu gọn menu và đổi tài khoản. Các trang nghiệp vụ riêng dùng tiêu đề 21 px. Chưa kiểm tra trên thiết bị di động.

### Đề xuất ba tên miền phụ · ORG-01 · 20/12/2026

**Đang trao đổi, chưa chốt tên hoặc thay đổi hạ tầng.** Giữ `runin.one` làm trang giới thiệu. Khi chạy thử với khách hàng, mỗi nhóm có một địa chỉ vào thẳng màn hình đăng nhập phù hợp. Mỗi địa chỉ có thể phục vụ nhiều đơn vị.

| Địa chỉ đề xuất | Người sử dụng | Nghiệp vụ ưu tiên |
| --- | --- | --- |
| `hkd.runin.one` | Chủ hộ, nhân viên cửa hàng, kế toán dịch vụ được ủy quyền | Hóa đơn, sổ thu chi, công nợ, kho và hồ sơ thuế nháp |
| `workspace.runin.one` | Doanh nghiệp nhỏ đến lớn, gồm THH | Kinh doanh, báo giá, dự án, kế toán, phê duyệt và kết nối hệ thống có sẵn |
| `congvu.runin.one` | Cán bộ, chuyên viên và lãnh đạo xã, phường | Văn bản đến, theo dõi thay đổi, phân công, nhắc hạn và báo cáo nội bộ |

**Cách tổ chức phần mềm.** Dùng chung mã nguồn cho khung giao diện theo chuẩn THH, Trò chuyện, Tài liệu, Kho tri thức, Agent và Phê duyệt. Từng nhóm chọn các phân hệ, thuật ngữ, báo cáo và quy trình mặc định. Từng đơn vị quyết định nguồn chính, người duyệt và quyền của Agent. Ví dụ, hộ kinh doanh và doanh nghiệp nhỏ đều có thể bật phân hệ chứng từ. Có thể dùng chung phần đọc hóa đơn và phát hiện trùng, sau đó áp dụng quy tắc ghi sổ và duyệt riêng. Nếu hộ chuyển thành công ty, cần xác nhận phạm vi chuyển dữ liệu và giữ lịch sử theo chủ thể cũ.

**Cách xác định đơn vị.** Tên miền phụ gợi ý loại hình khi đăng nhập. Máy chủ xác định tổ chức từ danh sách đơn vị người dùng được phép truy cập và kiểm tra quyền trong phiên đã chọn. Kế toán phụ trách hai hộ chọn đúng hộ trước khi xem sổ. Chuyên viên của hai phường vào cùng một địa chỉ nhưng có kho nội bộ và hồ sơ riêng. Với đơn vị cần cài tại chỗ, dùng cùng phiên bản phần mềm với địa chỉ nội bộ, kho dữ liệu, kết nối và cấu hình AI riêng theo phương án triển khai.

**Thứ tự đề xuất.** Giữ trang chọn ba tài khoản trên local. Hiện `workspace-site/scripts/preview.mjs` chọn giao diện theo tài khoản mẫu, còn `workspace-site/preview/shell.js` chọn phân hệ hộ hoặc phường. Bước tiếp theo là cấu hình loại hình độc lập với tên tài khoản, dùng chung thành phần giao diện và chỉ nạp phân hệ được bật. Khi có đăng nhập và phân quyền nhiều tổ chức, thử hai đơn vị cùng loại có trùng số chứng từ hoặc số văn bản. Kiểm tra cả liên kết trực tiếp, tìm kiếm, trích nguồn của Agent và chuyển đơn vị. Chỉ mở các địa chỉ cho khách hàng sau khi kiểm tra xong phạm vi dữ liệu.

### Đối chiếu HanoiWork và phạm vi dùng thử ở UBND · 20/12/2026

**GOV-03 đến GOV-06 · Đề xuất kiểm chứng.** Bản Tam Bình ban đầu có một chuyên viên Văn hóa – Xã hội, bốn mục nghiệp vụ, bảy văn bản mẫu và 13 mô tả Agent. Người thử có thể bấm duyệt ngay trong màn hình của chuyên viên. Chừng đó chưa chứng minh được cách cả cơ quan làm việc chung. Cần thử cùng một hồ sơ từ các vị trí khác nhau, truy được người đang giữ việc, căn cứ, thời hạn, đầu ra, trách nhiệm phối hợp và nguyên nhân trễ.

| Nguồn công khai | Điều rút ra cho bản thử |
| --- | --- |
| [Phường Xuân Đỉnh, 10/04/2026](https://xuandinh.hanoi.gov.vn/chuyen-doi-so/phuong-xuan-dinh-tap-huan-su-dung-hanoiwork-cho-can-bo-cong-chuc-vien-chuc-2835260411145216315.htm) | Cán bộ dùng chung lịch, họp, danh bạ, trao đổi và quản lý nhiệm vụ. Tra cứu văn bản và tóm tắt bằng AI đã được giới thiệu. Cần chứng minh lợi ích bằng quy trình cụ thể. |
| [Báo Điện tử Chính phủ, 03/07/2026](https://thanglong.chinhphu.vn/ha-noi-doi-moi-danh-gia-can-bo-lay-hieu-qua-cong-viec-va-du-lieu-so-lam-thuoc-do-103260703174743686.htm) | Nối mục tiêu, nhiệm vụ, sản phẩm có minh chứng và người kiểm tra. Số liệu của năm đơn vị thí điểm chỉ phản ánh nhóm thí điểm. |
| [Báo Điện tử Chính phủ, 26/11/2026](https://thanglong.baochinhphu.vn/ha-noi-kien-tao-nen-tang-so-cho-quan-tri-do-thi-thong-minh-103261126131136611.htm) | HanoiWork được báo cáo có khoảng 85.500 tài khoản và theo dõi hơn 1,3 triệu nhiệm vụ. Chưa suy ra số người dùng hằng ngày. Phân biệt iHanoi phục vụ người dân với HanoiWork phục vụ cán bộ. |

**Hướng thử.** Giữ khung giao diện THH. Dùng các vai trò và tình huống hư cấu minh họa cho Tam Bình. Mỗi địa phương có thể cấu hình sơ đồ tổ chức, thẩm quyền và phần mềm nguồn riêng. Kết quả đối chiếu dựa trên tài liệu công khai, chưa khảo sát trực tiếp hệ thống nội bộ của Hà Nội hoặc Tam Bình.

- GOV-03. Bàn làm việc theo vai trò, giao và duyệt việc, phối hợp liên phòng, trả sửa có lý do, theo dõi hạn và người chịu trách nhiệm.
- GOV-04. Lịch và trao đổi nội bộ, tài liệu họp, kết luận gắn nhiệm vụ và người nhận.
- GOV-05. Một cửa và phản ánh dân sinh, phân biệt việc nội bộ với trạng thái tại hệ thống nguồn. Chỉ dùng hồ sơ mẫu, tránh dữ liệu định danh.
- GOV-06. Điều hành, tổng hợp theo sản phẩm, trễ hạn và bằng chứng. Dùng số liệu để hỗ trợ rà soát, không tự chấm điểm hoặc xếp loại con người.

- GOV-07. Lắng nghe theo kênh người dùng được phép theo dõi, gồm nhóm chat, nhiệm vụ, tin giao việc và thay đổi từ hệ thống nội bộ. Phân biệt tin để biết, yêu cầu cần xác nhận và cập nhật cho việc đã có. Lưu dấu nguồn, người giao, thời điểm, mã gốc và liên kết đến hồ sơ. Đề nghị ghép trùng, cho cán bộ xem và xác nhận trước khi lập việc hoặc ghép. Tin nhắn riêng và nhóm ngoài phạm vi không được thu thập.
- GOV-08. Kết nối theo đơn vị với quản lý văn bản, giao việc, lịch họp và Một cửa. Hiện phạm vi, lần nhận gần nhất, lỗi và quyền đọc hoặc ghi. Bản mẫu dùng sự kiện giả lập. Backend cần bộ kết nối theo API được cấp quyền, hoặc nhập tệp nếu chưa có API. Đối chiếu theo đơn vị, nguồn, mã đối tượng và phiên bản. Xử lý sự kiện lặp, thay đổi hạn, thu hồi quyền và mất kết nối. Giữ trạng thái chính thức ở nguồn. Mọi thao tác ghi về hệ thống bên ngoài cần quyền, xác nhận, kết quả tiếp nhận và nhật ký.

[Thành ủy Hà Nội, 03/12/2026](https://app.thanhuyhanoi.vn/tin-tuc/bi-thu-thanh-uy/ban-chi-dao-57-thanh-uy-lua-chon-nhiem-vu-dot-pha-san-pham-chu-luc-de-tap-trung-nguon-luc-trien-khai-ngay-tu-dau-nam-2027-50059284.html) cập nhật quy mô 181 cơ quan, đơn vị, khoảng 86.500 tài khoản đã khởi tạo, 1,81 triệu nhiệm vụ, 164.530 lịch họp và 12.090 luồng phê duyệt. Đây là số lũy kế công bố, chưa đo mức sử dụng hằng ngày. [Tài liệu giới thiệu và hướng dẫn OKR/KPI Hà Nội](https://sqhx-hanoi.mediacdn.vn/91579363132710912/2026/6/8/tai-lieu-gioi-thieu-he-thong-okr-kpi-ha-noi-17808956961471944507679.pdf) mô tả cả bước rà soát, yêu cầu chỉnh sửa và tổng hợp báo cáo.

#### Bản HTML thử ngày 20/12/2026

Giữ ba thẻ đăng nhập. Trong thẻ UBND phường Tam Bình, nút **Đổi vai trò** chuyển giữa chín nhân vật mẫu cùng nhìn một hồ sơ. Mỗi nơi cần xác nhận danh sách phòng, nhiệm vụ và thẩm quyền thực tế trước khi áp dụng. Tên người, mã, hạn, nội dung văn bản, cuộc họp, trạng thái kênh và số liệu ở đây đều là ví dụ.

| Vị trí trong bản thử | Hành động chính |
| --- | --- |
| Phó Chủ tịch | Rà soát đơn vị, việc quá hạn, ý kiến chỉ đạo, duyệt kết quả và phản hồi, soạn báo cáo giao ban. |
| Trưởng phòng Văn hóa – Xã hội | Giao việc trong phòng, kiểm tra tiến độ và minh chứng, duyệt đổi hạn hoặc trả sửa. |
| Văn thư | Rà soát văn bản đã vào sổ, đề xuất đầu mối, ghi biên bản và lịch họp. |
| Chuyên viên Văn hóa – Xã hội | Theo dõi nhóm trường, đối chiếu văn bản STEM, cập nhật khảo sát, trình kết quả. |
| Tài chính và đô thị | Đối chiếu dự toán, phản hồi yêu cầu phối hợp, báo vướng mắc và kiểm tra hiện trường. |
| Một cửa | Phân loại, chuyển việc, yêu cầu bổ sung, soạn phản hồi, đối chiếu kết quả tại nguồn. |
| Tư pháp và an sinh | Theo dõi mã hồ sơ, đối chiếu dữ liệu thuộc phạm vi và nộp sản phẩm theo việc. |

**Tình huống trình diễn**

1. Vào Lắng nghe bằng vai Trần Quang Huy. Zalo nhắc ảnh hiện trường ZL-018, phần mềm giao việc báo hạn mới NV-037 phiên bản 2. Gắn cả hai tin vào nhiệm vụ khảo sát đã có. Từ nhiệm vụ mở lại CV-37 và phản ánh PA-08. Trình đổi hạn nội bộ từ 21 sang 22/12, nhập lý do và chuyển sang trưởng phòng để quyết định. Hạn theo văn bản vẫn là 23/12.
2. Chuyên viên đô thị ghi ý kiến phối hợp. Huy nhận xử lý, lưu tiến độ, nhập mã minh chứng, soạn báo cáo và trình. Trưởng phòng trả sửa kèm lý do hoặc duyệt. Các lần trình có lịch sử. Sau duyệt, Một cửa còn phải soạn trả lời, trình lãnh đạo và đối chiếu mã kết quả nguồn. Bước này mô phỏng hoàn toàn.
3. Với một tin mới như yêu cầu tổng hợp lượt đọc thư viện, kiểm tra kết quả cần nộp và người nhận rồi trình phân công. Cán bộ chỉ mở tin gốc trong phạm vi kênh của mình. Người duyệt có thể đọc phần đề xuất được chia sẻ.
4. Đổi sang lãnh đạo, mở Lịch & cuộc họp, xem biên bản họp về an toàn sân chơi, giao việc từ kết luận KL-18. Từ Điều hành & kết quả, lọc nhiệm vụ trễ, xem vướng mắc và lưu dự thảo giao ban theo phạm vi. Các nhóm họp và danh bạ có trong Trao đổi nội bộ.
5. Trong Kết nối, thử tạm dừng nguồn, khôi phục lịch mẫu bị gián đoạn hoặc nhận lại tin đã có. Với bảng giao việc, dán tối đa 20 dòng, mỗi dòng 5 ô phân tách bằng Tab theo thứ tự mã, phiên bản, tiêu đề, hạn, kết quả. Mẫu có 2 dòng hợp lệ và 1 bản cũ. Nhập lại chỉ thấy 2 trùng và 1 cũ. Mỗi lần nhập cần xem trước và xác nhận. Dòng hợp lệ vào hàng chờ Lắng nghe để cán bộ xử lý.

**Ranh giới tích hợp ở bản thử.** Zalo nhóm công vụ và Teams có tin mẫu, Viber và WhatsApp mặc định tắt. Bốn nguồn nội bộ minh họa gồm điều hành công việc, quản lý văn bản, lịch cơ quan và Một cửa. Bảng dán từ Excel được xử lý cục bộ. Chưa có API trực tiếp, kết nối tài khoản, đồng bộ hai chiều, gửi ra ngoài hay xác thực nhiều người. Mã minh chứng chỉ là tham chiếu nhập tay. Ghép theo mã và soạn từ dữ liệu có sẵn dùng quy tắc minh họa. Chưa có mô hình đọc luồng tin thực tế. Đổi vai trong một thẻ trình duyệt phục vụ kiểm thử, không đại diện cho phân quyền máy chủ. Chỉ dùng dữ liệu giả lập.

#### Các điều kiện cần kiểm chứng trước khi viết bộ kết nối thật

- Chọn một hệ thống giao việc tại đơn vị thí điểm và một nhóm công vụ được duyệt. Ghi rõ đơn vị quản lý, tài liệu API hoặc định dạng xuất, loại tài khoản, quyền truy cập từng nhóm và trường dữ liệu. HanoiWork là hệ thống đối chiếu chức năng. Chưa xác minh quyền truy cập API của HanoiWork hoặc bất kỳ phần mềm nào tại Tam Bình.
- Với mỗi nguồn, lưu mã tổ chức, mã kết nối, loại đối tượng, mã nguồn, phiên bản hoặc mã sự kiện, người giao, người nhận, thời điểm phát sinh, thời điểm nhận, phạm vi được đọc và liên kết gốc. Một nhiệm vụ có thể tham chiếu nhiều sự kiện. Sự kiện đến muộn không ghi đè phiên bản mới. Ưu tiên mã gốc rồi mới gợi ý ghép theo nội dung. Ghi nhận ai đã đồng ý ghép, lý do đổi hạn, hạn trước và sau.
- Bộ kết nối nội bộ nhận thay đổi theo cơ chế nguồn cho phép, chuyển vào hàng đợi, kiểm tra quyền và đối chiếu trước khi hiển thị cho cán bộ. Khi nguồn ngắt, giữ mốc nhận thành công, hiển thị độ trễ và thử nhận phần thiếu. Kiểm tra lại quyền khi mở tin gốc, tìm kiếm, sinh câu trả lời và xuất báo cáo. Thu hồi quyền phải có hiệu lực cả với chỉ mục tìm kiếm, bộ nhớ đệm và tệp đính kèm.
- Thử nghiệm đầu tiên chỉ đọc. Quản lý văn bản giữ bản phát hành, phần mềm giao việc giữ phân công chính thức, Một cửa giữ trạng thái giải quyết, nhóm chat cung cấp ngữ cảnh. Lưu riêng trạng thái công việc nội bộ, trạng thái ghi về nguồn và mã tiếp nhận. Phần ghi cần thiết kế theo từng quyền đã cấp, duyệt, kiểm tra xung đột phiên bản và lưu nhật ký. Áp dụng chính sách xử lý tại chỗ của đơn vị cho tài liệu và nội dung chat.
- Đo trước và sau thí điểm cùng loại hồ sơ. Theo dõi thời gian từ lúc nhận tin đến khi có người nhận việc, số việc trùng, số lần nhập lại, tỷ lệ trễ, tỷ lệ kết quả thiếu minh chứng, số đề xuất Agent ghép sai và thời gian lập báo cáo giao ban. Chỉ báo cáo cải thiện khi có số liệu thực đo.

**Kiểm tra mã nguồn.** Trong thư mục `workspace-site`, chạy `node scripts/check-ward.mjs` để kiểm thử các vai trò, liên kết nguồn, phiên bản, phê duyệt và đối chiếu hồ sơ. Chạy `node scripts/preview.mjs` sau khi đã có bản dựng nền để xuất lại HTML thử. Kiểm tra trên Chrome với cuộn và thu gọn menu, chọn vai, đổi hạn, minh chứng, trạng thái Một cửa và nhập lại bảng. Mọi thay đổi thuộc bản thử local.
