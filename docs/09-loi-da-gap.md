# Lỗi đã gặp

Ghi lại để không mắc lại. Mẫu: lỗi, nguyên nhân, cách sửa.

- Dấu conflict (`<<<<<<<`) bị commit trong `Program.cs` (PR #34): không build được. Cách tránh: trước khi commit, tìm `<<<<<<<` trong toàn bộ dự án.
- File ảnh chụp (`register-preview.png`) lỡ commit: không commit ảnh chụp thử.
- Thư mục `.playwright-mcp/` sinh ra khi dùng Playwright: không commit, thêm vào `.gitignore`.
- PR #16: type không hợp lệ phải trả 400 `{ message, errors }`.
- JWT còn hiệu lực sau khi tài khoản bị khóa: chỉ kiểm tra chữ ký và hạn token chưa đủ; hiện xác thực trạng thái người dùng khi token được xác minh.
- Tìm kiếm theo nhiều bộ lọc từng gọi nhiều request rồi cộng tổng: một dự án có thể bị đếm trùng; hiện gửi một request với các tham số lặp và viewport.
- Inbox dùng mảng cache phía trình duyệt làm trạng thái phân trang: trang đọc có thể lệch dữ liệu máy chủ; hiện yêu cầu API theo từng trang và làm mới query sau khi đánh dấu đã đọc.
- Dashboard Company cần gọi các hook React cùng thứ tự ở mọi lần render; chuyển kiểm tra quyền xuống sau hook và vẫn khóa trang bằng `ProtectedRoute`.
