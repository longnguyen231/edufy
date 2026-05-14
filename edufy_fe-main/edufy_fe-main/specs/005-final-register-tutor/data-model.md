# Mô hình dữ liệu & Trạng thái

## 1. Hồ sơ đăng ký gia sư (TutorRegistrationPayload)
- **Mục đích**: Gửi từ biểu mẫu bước 1 tới `/v1/auth/tutor/register`.
- **Thuộc tính**:
  - `email` (string, bắt buộc, định dạng email, lowercase).
  - `password` (string, bắt buộc, tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt).
  - `firstName` (string, bắt buộc, ≤100 ký tự, loại bỏ khoảng trắng dư).
  - `lastName` (string, bắt buộc, ≤100 ký tự).
  - `phone` (string, bắt buộc, chuẩn hóa về đầu số `+84`).
  - `dateOfBirth` (ISO string, bắt buộc, người dùng ≥18 tuổi theo yêu cầu gia sư).
- **Quy tắc**: Payload gửi lên backend chỉ chứa các trường trên; các thông tin bổ sung (địa chỉ, kinh nghiệm, môn dạy) được thu thập ở bước CV sau khi xác thực email.

## 2. Phiên OTP gia sư (TutorOtpSession)
- **Mục đích**: Theo dõi trạng thái nhập OTP ở frontend.
- **Thuộc tính**:
  - `email` (string) — khóa xác định phiên.
  - `attemptsLeft` (number) — giảm từ 5 xuống 0.
  - `resendQuota` (number) — số lần resend đã dùng trong 1 giờ (tối đa 10).
  - `expiresAt` (ISO string) — thời điểm hết hạn do backend trả về từ `/v1/otp/send`.
  - `status` (`"pending" | "verified" | "locked" | "expired"`).
- **Quan hệ**: Gắn với Hồ sơ đăng ký thông qua `email`.

## 3. Token gia sư sau xác thực (TutorAuthTokens)
- **Mục đích**: Lưu trong Redux để dùng cho mọi request khác.
- **Thuộc tính**:
  - `accessToken` (string, JWT).
  - `refreshToken` (string).
  - `issuedAt` (ISO string) — thời điểm nhận token.
  - `role` (string) — dự kiến `TUTOR_PENDING_CV` để điều hướng.

## 4. Trạng thái ứng dụng `useTutorRegistration`
- **Thuộc tính re-render**:
  - `step` (`"form" | "otp" | "verified"`).
  - `isSubmitting` (boolean).
  - `isVerifyingOtp` (boolean).
  - `formErrors` (Record<mã-trường, string>).
  - `serverMessage` (string | null).
  - `otpSession` (TutorOtpSession | null).
- **Hành vi**:
  - `submitForm(values)` → gọi service, lưu email, chuyển `step = "otp"`.
  - `verifyOtp(code)` → cập nhật `otpSession`, khi success bật `step = "verified"` và điều hướng.
  - `resendOtp()` → cập nhật `resendQuota`, `expiresAt`.
  - `reset()` → quay về form ban đầu nếu người dùng hủy.

## 5. Liên kết với luồng Apply (TutorApplicationFlow)
- **Trạng thái**:
  - `hasVerifiedEmail` (boolean) — lấy từ Redux `auth.isAuthenticated` và `user?.role`.
  - `cvStatus` (đã có trong hook hiện tại) — giữ nguyên.
- **Quy tắc**:
  - Nếu `hasVerifiedEmail === false`, chặn truy cập `/apply` và chuyển hướng tới `/apply/register` / hiển thị message.
  - Khi `hasVerifiedEmail === true`, bỏ chặn và cho phép `useTutorApplication` hoạt động.

