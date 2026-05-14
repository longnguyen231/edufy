# Quickstart: Đổi mới trang đăng ký tiếng Việt

## Mục tiêu
- Xác nhận giao diện trang đăng ký hiển thị tiếng Việt với nền `bright-study-background.jpg` và lớp phủ đảm bảo độ tương phản.
- Kiểm tra toàn bộ thông báo lỗi tiếng Việt cho từng trường và logic tuổi/số điện thoại.
- Đảm bảo luồng đăng ký thành công gọi API `POST /v1/auth/register` và hiển thị thông điệp xác nhận.

## Chuẩn bị
1. `cd edufy`
2. Thiết lập biến môi trường `NEXT_PUBLIC_API_BASE_URL` trỏ tới môi trường backend phù hợp hoặc mock server.
3. Chạy `npm install` (lần đầu) và `npm run dev`.

## Kiểm tra thủ công
1. Mở `http://localhost:3000/register`.
2. Xác nhận nền hiển thị ảnh học tập và form giữ màu sắc cũ; văn bản tiêu đề mô tả lợi ích bằng tiếng Việt.
3. Bỏ trống form, bấm "Đăng ký" → tất cả trường hiển thị lỗi tiếng Việt tương ứng.
4. Nhập email sai định dạng (`hocvien`) → lỗi "Email không hợp lệ" xuất hiện ngay khi blur / submit.
5. Nhập mật khẩu không đủ mạnh → lỗi mô tả yêu cầu ≥8 ký tự, chữ hoa, chữ thường, số, ký tự đặc biệt.
6. Nhập mật khẩu mạnh nhưng xác nhận khác → lỗi "Mật khẩu và xác nhận không khớp".
7. Nhập số điện thoại `0912345678` và kiểm tra payload gửi đi `+84912345678`; thử `+84912345678` để bảo đảm không báo lỗi.
8. Chọn ngày sinh ngoài phạm vi (ví dụ 2019 → tuổi <6) → xuất hiện lỗi yêu cầu độ tuổi lớp 1–12.
9. Điền dữ liệu hợp lệ và gửi → tải loading trên nút, API nhận yêu cầu; mô phỏng phản hồi 201 → hiển thị thông báo thành công và nút/đường dẫn điều hướng.
10. Giả lập lỗi 409 từ API → hiển thị thông điệp lỗi tiếng Việt từ server hoặc fallback "Email đã được sử dụng".

## Hoàn tất
- Ghi nhận hành động tiếp theo (ví dụ điều hướng sang `/login`).
- Dừng server bằng `Ctrl+C`.
