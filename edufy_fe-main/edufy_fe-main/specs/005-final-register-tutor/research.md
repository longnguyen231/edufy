# Nghiên cứu & Quyết định kỹ thuật

## 1. Xử lý form đăng ký gia sư bước 1
- **Quyết định**: Sử dụng `react-hook-form` kết hợp bộ resolver `zod` để quản lý trạng thái form và kiểm tra dữ liệu cho biểu mẫu thông tin cơ bản của gia sư.
- **Lý do**: Dự án đã chuẩn hóa `react-hook-form` + `zod` ở các biểu mẫu quan trọng (ví dụ đăng ký học viên) nên tái sử dụng giúp thống nhất trải nghiệm và rút ngắn thời gian phát triển.
- **Phương án thay thế**: Tự viết logic `useState` + validate thủ công bị loại vì tốn công lặp lại quy tắc đã tồn tại và khó tái sử dụng thông báo lỗi tiếng Việt.

## 2. Luồng OTP cho gia sư
- **Quyết định**: Tách một component OTP input tái sử dụng từ trang `/register/otp`, dùng chung logic countdown, dán clipboard và kiểm soát trạng thái.
- **Lý do**: Giữ trải nghiệm OTP đồng nhất giữa học viên và gia sư, hạn chế bug khi cập nhật, chỉ cần điều chỉnh copy và endpoint.
- **Phương án thay thế**: Viết mới toàn bộ OTP UI bị loại vì dễ sai khác, gây bất nhất và tốn thời gian kiểm thử thủ công.

## 3. Lưu và làm mới token sau khi verify OTP
- **Quyết định**: Sau khi `/v1/otp/verify` thành công, gọi `/v1/auth/tutor/token` để nhận cặp access/refresh token, sau đó dispatch `signIn` vào Redux và cho phép `authenticatedApi` sử dụng refresh token có sẵn.
- **Lý do**: Kho luồng học viên đã dùng Redux để lưu token và refresh qua `/v1/auth/refresh-token`; tận dụng lại giúp giảm logic mới. Token cần sẵn sàng để gọi dịch vụ CV (có thể yêu cầu xác thực).
- **Phương án thay thế**: Lưu token trong `sessionStorage` riêng lẻ bị loại vì không đi qua reducer nên không tương thích interceptors refresh hiện có.

## 4. Đồng bộ giới hạn OTP với backend
- **Quyết định**: Tin cậy giới hạn 10 lần resend/giờ và dữ liệu hiển thị thời gian hết hạn do backend trả về, frontend chỉ đọc metadata trong response `/v1/otp/send` để render đếm ngược.
- **Lý do**: Backend đã quản lý thời hạn và hạn mức; frontend tránh hardcode dễ sai lệch, chỉ cần hiển thị lại thông tin.
- **Phương án thay thế**: Tự tính timer cố định 10 phút bị loại vì backend có thể thay đổi cấu hình mà không cần sửa frontend.

## 5. Điều hướng sang giai đoạn nộp CV
- **Quyết định**: Lưu trạng thái đăng ký đã xác thực vào Redux (ví dụ `user.role === "TUTOR_PENDING_CV"`) và chuyển hướng nội ứng từ trang đăng ký -> `/apply` để sử dụng luồng CV cũ, kèm guard chặn truy cập nếu chưa xác thực.
- **Lý do**: `apply/page.tsx` đang xử lý CV; chỉ cần điều chỉnh guard thay vì tạo route mới, giảm chồng chéo UI.
- **Phương án thay thế**: Tạo hẳn `/apply/cv` độc lập bị loại vì phải nhân đôi layout, breadcrumb và toast.

## 6. Quản lý giới hạn lỗi OTP
- **Quyết định**: Backend khóa sau 5 lần sai. Frontend hiển thị bộ đếm còn lại và vô hiệu hóa form khi đã bị khóa, đồng thời yêu cầu người dùng chờ thông báo mới hoặc liên hệ hỗ trợ.
- **Lý do**: Giữ thông tin minh bạch cho người dùng, phù hợp yêu cầu đặc tả và giúp support dễ truy vết.
- **Phương án thay thế**: Không hiển thị số lần còn lại bị loại vì khó hiểu nguyên nhân không nhập được OTP.

## 7. Ghi chú tái sử dụng từ luồng đăng ký học viên
- Form học viên dùng `react-hook-form` kết hợp validate thủ công trong component, vì vậy hook mới sẽ kế thừa cách tổ chức field mapping, utils chuẩn hóa số điện thoại và thông báo lỗi tiếng Việt.
- Trang `/register/otp` quản lý OTP bằng mảng 6 ký tự, countdown resend, lưu email vào `sessionStorage`; hook gia sư sẽ copy cấu trúc này để đảm bảo hành vi đồng nhất.
- Dòng chảy sau khi xác thực OTP của học viên gọi `authService.getToken` và dispatch vào Redux; gia sư cũng sẽ sử dụng cùng slice `auth` để giữ chung interceptor refresh token.
