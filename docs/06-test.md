# Test

Cách thử: Scalar tại `/scalar/v1` hoặc giao diện web.

| Mã   | Chức năng                 | Các bước                                                  | Kết quả mong đợi                                               | Kết quả thật                                              |
| ---- | ------------------------- | --------------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------- |
| T-01 | Đăng ký                   | Gửi email, mật khẩu, họ tên, vai trò hợp lệ               | 201, tạo tài khoản                                             |                                                           |
| T-02 | Đăng ký trùng email       | Đăng ký lại email đã có                                   | 409, `{ message, errors }`                                     |                                                           |
| T-03 | Đăng nhập sai mật khẩu    | Gửi sai mật khẩu                                          | 401 hoặc 400                                                   |                                                           |
| T-04 | Thả ghim                  | Student gửi dự án hợp lệ                                  | 201, ghim hiện trên bản đồ                                     |                                                           |
| T-05 | Thả ghim type sai         | Gửi type không hợp lệ                                     | 400, `{ message, errors }`                                     |                                                           |
| T-06 | Sửa dự án người khác      | Student sửa dự án không phải của mình                     | 403                                                            |                                                           |
| T-07 | Sửa dự án Mobile          | Mở form sửa dự án Mobile                                  | Hiện đúng Mobile, không thành Web                              | Đạt 12/11/2026: giữ đúng Mobile sau khi lưu (dữ liệu giả) |
| T-08 | Xem hồ sơ công khai       | GET `/api/users/{id}` của Student                         | 200, trả hồ sơ public và profile Student từ DB, không có email | Chưa chạy: cần SQL Server và API                          |
| T-09 | Hồ sơ không tồn tại       | GET `/api/users/not-found`                                | 404, `{ message, errors }`                                     | Chưa chạy: cần SQL Server và API                          |
| T-10 | Cập nhật hồ sơ            | Có token Student, PUT `/api/users/me` với body hợp lệ     | 200, DB và response có thông tin mới                           | Chưa chạy: cần SQL Server, JWT và API                     |
| T-11 | Chưa đăng nhập            | Không token, PUT `/api/users/me`                          | 401, `{ message, errors }`                                     | Chưa chạy: cần khởi động API                              |
| T-12 | Đổi mật khẩu không hợp lệ | Có token, mật khẩu mới dưới 8 ký tự hoặc xác nhận sai     | 400, `{ message, errors }`                                     | Chưa chạy: cần SQL Server, JWT và API                     |
| T-13 | Đổi mật khẩu sai hiện tại | Có token, gửi `currentPassword` sai                       | 400, `{ message, errors }`                                     | Chưa chạy: cần SQL Server, JWT và API                     |
| T-14 | Đổi mật khẩu              | Có token, PUT `/api/users/me/password` với dữ liệu hợp lệ | 200, đăng nhập được bằng mật khẩu mới                          | Chưa chạy: cần SQL Server, JWT và API                     |
| T-15 | Tải ảnh đại diện          | Có token, POST `/api/users/me/avatar` với JPEG/PNG hợp lệ | 200, trả URL và ảnh được lưu, truy cập được                    | Chưa chạy: cần SQL Server, JWT và API                     |
| T-16 | Tải file không phải ảnh   | Có token, upload file sai đuôi hoặc chữ ký ảnh            | 400, `{ message, errors }`                                     | Chưa chạy: cần JWT và API                                 |

## T-17: Hiệu năng API ghim bản đồ

Điều kiện: đã có script seed 300 ghim của Sơn, API chạy bằng SQL Server thực và dữ liệu Project có trạng thái Active.

Các trường hợp đo `GET /api/map/pins`:

| Trường hợp | Khung | Gọi thử | Thời gian trung bình | Thời gian lớn nhất | Kết quả |
| --- | --- | --- | --- | --- | --- |
| T-17A | Một khu vực nhỏ | 5 lần | Chưa đo | Chưa đo | Chờ seed S1-10 |
| T-17B | Toàn Đà Nẵng | 5 lần | Chưa đo | Chưa đo | Chờ seed S1-10 |
| T-17C | Khung rất lớn | 5 lần | Chưa đo | Chưa đo | Chờ seed S1-10 |

Ghi nhận thời gian từ lúc gửi request tới khi nhận đủ response. Mục tiêu thời gian trung bình và thời gian lớn nhất đều dưới 500 ms. Nếu vượt 500 ms, báo Hải để xem xét index thay vì tự thêm index/schema trong thẻ này.

## T-18: Giới hạn và cấu trúc dữ liệu ghim

| Thử nghiệm | Các bước | Kết quả mong đợi | Kết quả thật |
| --- | --- | --- | --- |
| T-18A | Gọi khung chứa trên 500 dự án Active | Response không vượt 500 phần tử | Chưa chạy: cần dữ liệu lớn |
| T-18B | Kiểm tra từng object trong response | Chỉ có `id`, `title`, `lat`, `lng`, `type`, `thumbnailUrl` | Chưa chạy: cần API/database |

## T-19: Trải nghiệm bản đồ với 300 ghim

| Thử nghiệm | Các bước | Kết quả mong đợi | Kết quả thật |
| --- | --- | --- | --- |
| T-19A | Kéo bản đồ, zoom với 300 ghim | Không có hiện tượng giật đáng kể; ghim cập nhật theo khung | Chưa chạy: cần seed và giao diện |
| T-19B | Chụp màn hình sau khi kéo/zoom | Gửi ảnh minh họa cho Hải | Chưa có ảnh |

## T-20: Kiểm tra trạng thái tài khoản và hội thoại AI

| Thử nghiệm | Các bước | Kết quả mong đợi | Kết quả thật |
| --- | --- | --- | --- |
| T-20A | Gửi request bằng JWT của tài khoản đang hoạt động | Request được xác thực | Đạt qua unit test `JwtPrincipalValidatorTests` |
| T-20B | Khóa hoặc xóa người dùng đã được cấp JWT rồi gửi request | 401, lỗi theo `{ message, errors }` | Đạt kiểm tra logic bằng unit test; chưa chạy API với SQL Server |
| T-20C | Gửi chat với trên 6 mục lịch sử, vai trò không hợp lệ hoặc nội dung trên 2000 ký tự | 400, có `errors` theo trường; không gọi Gemini | Đạt qua unit test `AiControllerTests` |

## T-21: Khu vực công ty và lưu dự án

| Thử nghiệm | Các bước | Kết quả mong đợi | Kết quả thật |
| --- | --- | --- | --- |
| T-21A | Mở `/company/dashboard` khi là Company | Hiện hồ sơ, dự án đã lưu và liên hệ đã gửi theo trang | Chưa chạy giao diện/API thật |
| T-21B | Mở `/company/dashboard` khi chưa đăng nhập hoặc sai vai trò | Chuyển tới đăng nhập hoặc báo không đủ quyền | Chưa chạy giao diện/API thật |
| T-21C | Company gọi `GET /api/saved-projects/{projectId}` | 200 `{ "isSaved": true/false }` đúng theo tài khoản | Đạt qua unit test service; chưa chạy API với SQL Server |
| T-21D | Student hoặc khách gọi endpoint trạng thái đã lưu | 403 hoặc 401 tương ứng | Chưa chạy qua Scalar |

## T-22: Tìm kiếm và hộp thư phân trang

| Thử nghiệm | Các bước | Kết quả mong đợi | Kết quả thật |
| --- | --- | --- | --- |
| T-22A | Tìm dự án với nhiều `types`, `tagIds` và đủ bốn tọa độ viewport | Một trang kết quả phù hợp, không cộng trùng tổng | Chưa chạy qua Scalar |
| T-22B | Gửi bounding box thiếu tọa độ hoặc tọa độ sai | 400, `{ message, errors }` | Chưa chạy qua Scalar |
| T-22C | Mở inbox và chuyển trang; đánh dấu lời nhắn đã đọc | Chỉ tải trang cần thiết và trạng thái được làm mới từ API | Chưa chạy giao diện/API thật |
| T-22D | Áp dụng bộ lọc, tải lại hoặc chia sẻ URL | Bộ lọc loại/tag/trường/từ khóa được khôi phục từ query string | Chưa chạy browser test |
