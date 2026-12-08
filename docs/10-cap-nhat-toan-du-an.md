# Cập nhật và hoàn thiện dự án Portfolio Map

Tài liệu ghi lại các thay đổi đã thực hiện trong đợt rà soát và hoàn thiện. Không gồm các hạng mục cần migration hoặc dịch vụ email chưa được cấu hình.

## Đã cập nhật

### Backend

- Từ chối JWT nếu người dùng không còn tồn tại hoặc đã bị khóa, kể cả token vẫn còn hạn.
- Bổ sung lọc tìm kiếm dự án theo nhiều loại, nhiều tag và bounding box; kiểm tra tọa độ, page và pageSize ở API.
- Bổ sung `GET /api/saved-projects/{projectId}` để Company kiểm tra trạng thái lưu chính xác, không dò một trang danh sách giới hạn.
- Giới hạn lịch sử chat AI tối đa 6 mục, chỉ nhận vai trò `user`/`assistant` và tối đa 2000 ký tự mỗi mục.
- Thêm unit test cho xác thực tài khoản, giới hạn lịch sử AI và trạng thái lưu dự án.

### Frontend

- Tìm kiếm trên bản đồ gửi một request với toàn bộ bộ lọc và giới hạn kết quả theo viewport; tiêu chí lọc được lưu trong URL để khôi phục/chia sẻ.
- Thêm trang Company Dashboard có chỉnh sửa hồ sơ, danh sách dự án đã lưu và liên hệ đã gửi, kèm phân trang.
- Thêm route được bảo vệ theo vai trò Company và liên kết từ thanh điều hướng.
- Trạng thái lưu/liên hệ trên trang chi tiết dự án chỉ hiển thị cho Company; trạng thái lưu lấy trực tiếp theo dự án.
- Inbox tải theo trang từ API và làm mới dữ liệu sau thao tác đánh dấu đã đọc.
- Khởi tạo chatbot từ lịch sử phiên đã lưu, cô lập trạng thái theo người dùng và tránh render lại chỉ để tải dữ liệu phiên.
- Tách trang theo route và tải bản đồ theo nhu cầu; chunk lớn nhất sau build hiện dưới 500 kB.

### Kiểm thử và tài liệu

- Thêm workflow GitHub Actions để cài dependencies, lint/build frontend và chạy backend tests khi mở PR vào `develop`, cũng như push lên `develop`/`main`.
- Bổ sung kịch bản kiểm thử cho JWT, chat AI, dashboard, trạng thái lưu và tìm kiếm/inbox trong `docs/06-test.md`.
- Ghi lại các lỗi đã gặp và cách phòng tránh trong `docs/09-loi-da-gap.md`.

## Kết quả xác minh

- `npm.cmd --prefix frontend run lint` — đạt, không còn cảnh báo lint.
- `npm.cmd --prefix frontend run build` — đạt; đã tách route chunk, không còn cảnh báo kích thước chunk.
- `dotnet test backend\PortfolioMap.Api\PortfolioMap.Api.slnx --no-restore` — đạt, 9/9 test.
- Chưa xác minh các luồng cần SQL Server, JWT thực hoặc dữ liệu seed 300 ghim.
- Browser smoke test không chạy được do môi trường thiếu browser executable Playwright; không tự tải browser.

## Đã hoãn theo phạm vi

- Không tạo hoặc sửa migration/schema.
- Chưa làm chức năng báo cáo nội dung cần lưu DB.
- Chưa làm xác minh email hoặc khôi phục mật khẩu vì chưa có SMTP.
- Chưa xác minh thủ công các API qua Scalar và các luồng browser end-to-end.
