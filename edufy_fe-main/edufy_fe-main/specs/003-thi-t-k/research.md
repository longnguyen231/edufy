# Phase 0 Research: Đổi mới trang đăng ký tiếng Việt

## Decision: Dùng `react-hook-form` với validate thuần
- **Rationale**: Cho phép kiểm soát hoàn toàn logic (regex email, mật khẩu, chuẩn số điện thoại, giới hạn tuổi) và dễ xử lý feedback người dùng; tránh lỗi phát sinh từ resolver bên ngoài.
- **Alternatives considered**: `yup` hoặc `zod` — ban đầu phù hợp nhưng người dùng yêu cầu bỏ để tránh lỗi; viết resolver tùy chỉnh — phức tạp hơn so với rules thuần.

## Decision: Chuẩn hóa số điện thoại Việt Nam +84
- **Rationale**: Clarification yêu cầu chấp nhận số Việt Nam với tùy chọn mã quốc gia. Regex `(\+84|0)([3|5|7|8|9]\d{8})` bao phủ đầu số di động hiện hành và cho phép bỏ số 0 khi dùng +84.
- **Alternatives considered**: Thư viện `libphonenumber-js` — không cần thiết cho phạm vi chỉ Việt Nam; chấp nhận mọi số quốc tế — trái với đặc tả.

## Decision: Ràng buộc tuổi lớp 1–12 (6–18)
- **Rationale**: Clarification nêu đối tượng là học sinh lớp 1–12. Xác định tuổi dựa trên ngày sinh (>=6 và <=18) giúp ngăn dữ liệu ngoài phạm vi.
- **Alternatives considered**: Kiểm định dạng ngày duy nhất — không đủ đảm bảo đối tượng phù hợp; kiểm tra giới hạn mềm qua UI — dễ bị bỏ qua khi gọi API trực tiếp.

## Decision: Thiết kế nền với ảnh `bright-study-background.jpg` + lớp phủ
- **Rationale**: Ảnh sáng cần lớp phủ gradient để đảm bảo văn bản trắng/đen dễ đọc và đáp ứng chuẩn tương phản.
- **Alternatives considered**: Thay đổi bảng màu — bị loại vì yêu cầu giữ nguyên; dùng pattern CSS khác — không tận dụng tài nguyên có sẵn.

## Decision: Tích hợp API qua `src/service/auth.ts`
- **Rationale**: Constitution yêu cầu mọi gọi HTTP ở `src/service`. Tạo hàm `registerUser` dùng `publicApi.post` giữ phân tách rõ ràng và tái sử dụng được cho future flows.
- **Alternatives considered**: Gọi API trực tiếp trong component — vi phạm Service and Utility Isolation; dùng hook chuyên biệt trong `src/hook` — quá phạm vi vì chưa có nhu cầu toàn cục.
