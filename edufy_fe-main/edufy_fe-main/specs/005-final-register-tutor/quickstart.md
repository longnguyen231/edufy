# Quickstart kiểm thử thủ công

## Tiền đề
- Frontend chạy `npm run dev` với biến môi trường API trỏ tới server staging đã bật các endpoint `/v1/auth/tutor/*` và `/v1/otp/*`.
- Có tài khoản email hợp lệ để nhận OTP, không bị trùng trong hệ thống.

## Bước kiểm thử chính
1. **Điền biểu mẫu gia sư**
   - Điều hướng tới `/apply/register` (hoặc CTA "Trở thành gia sư" mới).
   - Nhập đầy đủ họ, tên, email, mật khẩu (và xác nhận), số điện thoại, ngày sinh (≥18 tuổi).
   - Bấm "Gửi thông tin" → nhận toast thành công và thông báo kiểm tra email.

2. **Nhận OTP và xác thực**
   - Màn hình chuyển sang bước OTP, hiển thị email, thời gian hết hạn và bộ đếm số lần còn lại.
   - Nhập OTP chính xác → hệ thống báo thành công, tự động gọi `/v1/auth/tutor/token`, lưu token và điều hướng sang trang nộp CV.

3. **Kiểm tra điều hướng sang xin CV**
   - Xác nhận người dùng được chuyển tới `/apply` với bước "Gửi CV".
   - Tải thử một CV → webhook vẫn hoạt động như trước.

4. **Thử sai OTP và resend**
   - Làm mới quy trình bằng email mới.
   - Nhập sai OTP 4 lần → bộ đếm giảm dần.
   - Lần sai thứ 5 → hiển thị trạng thái khóa tạm thời.
   - Thử yêu cầu OTP >10 lần/giờ → backend trả lỗi, giao diện thông báo giới hạn.

5. **Refresh token**
   - Sau khi xác thực, chờ access token hết hạn (hoặc giả lập phản hồi 401) → interceptor phải dùng refresh token để lấy access token mới thành công.

## Kỳ vọng hiển thị
- Toàn bộ copy, thông báo lỗi, nút bấm bằng tiếng Việt đầy đủ dấu.
- Thành phần OTP reuse styling của trang đăng ký học viên.
- Khi email đã tồn tại, form trả về lỗi tại chỗ và không chuyển sang bước OTP.

## Dọn dẹp
- Đăng xuất tài khoản gia sư mới tạo (nếu có) thông qua menu người dùng.
- Xóa mục `pendingOtpEmail` trong `sessionStorage` nếu thử nghiệm dở dang.

