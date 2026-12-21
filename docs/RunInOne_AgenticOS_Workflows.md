# RunIn.One • Đối chiếu trình thiết kế quy trình với AgenticOS

**19/12/2026 · Bản local nhân viên kinh doanh · Chưa triển khai**

Nguồn tham chiếu do Đăng chọn là [vstorm-co/agenticos](https://github.com/vstorm-co/agenticos). Mốc kiểm tra trên nhánh main là [5dcaf3a](https://github.com/vstorm-co/agenticos/commit/5dcaf3a06fae86796269712f3df0e66d470ec1e2) (1.129.0). Đã đọc mã giao diện và phần xử lý quy trình trên GitHub. Chưa chạy máy chủ AgenticOS. Bản RunIn.One được thử trên Chrome với dữ liệu mô phỏng.

**Kết luận**  
Bản RunIn.One đã có trình thiết kế trực quan. Điểm cần hoàn thiện trước tiên là cách một bước chọn bước tiếp theo và lấy dữ liệu đầu vào. Chỉ đổi vị trí thẻ sẽ không giải quyết được hai việc này.

## Đối chiếu theo mã nguồn

Các tên tệp RunIn.One dưới đây nằm trong `workspace-site/worker/` của dự án. Mỗi liên kết AgenticOS dẫn đến đúng đoạn mã tham chiếu.

| Chức năng | AgenticOS | RunIn.One local |
| --- | --- | --- |
| Vẽ sơ đồ | [WorkflowCanvas](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/workflows/canvas/workflow-canvas.tsx#L23-L41) dùng React Flow. [WorkflowGraphView](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/workflows/canvas/workflow-graph-view.tsx#L191-L215) nhận đầu nối và lưu thay đổi. | `sales-flow34.js` hàm `canvas` tự tính vị trí và vẽ đường nối theo thứ tự các bước. `sales-viewport42.js` xử lý phóng, thu, kéo và bản đồ nhỏ. |
| Nối bước | [isConnectionValid](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/workflows/canvas/graph-adapter.ts#L189-L203) kiểm tra cổng và kiểu dữ liệu. [connectNodes](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/stores/workflow-editor-store.ts#L781-L815) bỏ qua đường trùng, lưu riêng bước, đường nối và ánh xạ. | Có thể đổi thứ tự trong cùng nhánh. Chưa chọn trực tiếp cổng nguồn và cổng đích hoặc xóa riêng một dây nối. |
| Chuyển dữ liệu | [autoBindings](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/workflows/canvas/graph-adapter.ts#L243-L278) đề xuất trường đầu vào tương thích và giữ lựa chọn đã có. | `config` cho chọn bảng nguồn. Chưa ánh xạ từng trường giữa các bước. |
| Điều kiện | [logic_if](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/backend/app/workflows/nodes/logic_if/_handler.py#L62-L83) đánh giá biểu thức trên giá trị nhận được và chọn nhánh đúng hoặc sai. | `config` và `advance` dùng ngưỡng tiền để chọn Giám đốc hoặc Trưởng phòng. |
| Phê duyệt | [ports_for và routes](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/backend/app/workflows/nodes/human_approval/_handler.py#L206-L233) trả kết quả theo lựa chọn. Có thể cấu hình tối đa 5 cách đồng ý, ngoài nhánh từ chối. | `path42` và `allowedRevision42` có hai hướng Đồng ý và Yêu cầu sửa. Nhánh sửa chưa thêm được một bước duyệt mới. |
| Kiểm tra vòng lặp | [rule7NoCycles](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/frontend/src/components/workflows/validation/rules.ts#L676-L705) và [_rule_7_no_cycles](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/backend/app/workflows/graph/validate.py#L1227-L1268) đều kiểm tra chu trình. | Nếu nghiệp vụ cần trình lại sau khi sửa, có thể thiết kế lần duyệt mới ở phía sau. Nối ngược thành vòng không phải tiêu chí sao chép từ AgenticOS. |
| Cập nhật bản ghi | [table.record.update](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/backend/app/workflows/nodes/table_record_update/_handler.py#L39-L78) nhận mã dòng, các ô cần đổi, phiên bản kỳ vọng tùy chọn và khóa thao tác khi ghi. | Bước Dữ liệu chưa có cấu hình mã bản ghi hay cặp cột và giá trị. `advance` ghi nhật ký mô phỏng. |
| Lưu tiến độ | [dispatcher.py](https://github.com/vstorm-co/agenticos/blob/5dcaf3a06fae86796269712f3df0e66d470ec1e2/backend/app/services/workflow_execution/dispatcher.py#L1-L39) lưu kết quả từng lần chạy bước và xếp việc tiếp theo vào hàng đợi. | `sales-base34.js` lưu trong `sessionStorage`. Tải lại cùng thẻ có thể khôi phục bản nháp. Kích hoạt trên bản local chưa chạy nền. |

## Kiểm thử đã thực hiện trên RunIn.One

[Mở quy trình mẫu THCS Chu Văn An](http://127.0.0.1:4177/work#workflows/stem-cva) khi máy chủ local đang chạy và dùng dữ liệu mẫu.

- Thêm bước “Đối chiếu báo giá đã sửa” vào nhánh Yêu cầu sửa và chọn nguồn “Báo giá của tôi”. Hoàn tác, làm lại và tải lại cùng thẻ giữ đúng tên và nguồn. Nhật ký chạy thử đi qua bước mới và bỏ qua nhánh Đồng ý.
- Với nhánh Đồng ý, mô phỏng mất kết nối tại bước soạn báo giá. Thử lại thành công và nhật ký chỉ ghi nhận một lần duyệt.
- Thao tác thực hiện trong thẻ thử riêng, không ghi vào dữ liệu thật. Chưa thay đổi mã nguồn sản phẩm.

## Ca kiểm thử đề xuất cho lần phát triển kế tiếp

1. **Nối nhánh.** Sau khảo sát, cho phép chạy song song việc kiểm tra danh mục và tra kho. Khi cả hai có kết quả, mới tính giá. Xóa một dây phải giữ nguyên hai bước và chỉ ra dữ liệu nào đang thiếu.
2. **Ánh xạ theo mã.** Chuyển mã thiết bị, số lượng và kho từ phiếu khảo sát sang bước tra tồn. Nếu hai mã cùng tên, yêu cầu chọn mã trước khi tính giá.
3. **Rẽ nhánh theo dữ liệu.** Với THCS Chu Văn An, tách máy chiếu và màn chiếu khỏi danh mục mua mới sau khi xác nhận còn sử dụng được. Nếu chưa xác nhận thì tạo việc hỏi lại.
4. **Duyệt và lưu.** Khi yêu cầu sửa, tạo bản nháp mới và cho phép trình lại ở bước duyệt tiếp theo. Khi đồng ý, cập nhật đúng dòng theo mã báo giá. Thử lại không tạo thêm dòng. Nếu bản ghi đổi trong lúc chờ duyệt, phải hiển thị thay đổi trước khi ghi.

Tài liệu hỗ trợ gồm [hướng dẫn Workflows](https://vstorm-co.github.io/agenticos/workflows/) và [danh mục bước xử lý](https://vstorm-co.github.io/agenticos/reference/workflow-nodes/). Nếu mã nguồn thay đổi, đối chiếu commit mới trước khi đánh giá lại.
