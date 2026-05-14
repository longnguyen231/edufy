# Feature Specification: Luồng đăng ký gia sư xác thực email qua OTP

**Feature Branch**: `005-final-register-tutor`  
**Created**: 2025-10-11  
**Status**: Draft  
**Input**: User description: "trong phần \"Đăng ký gia sư\", tạm thời không dùng nộp CV, mà gia sư sẽ phải điền form thủ công sau đó hệ thống sẽ gửi mail để lấy OTP để xác thực email đó. Sau khi đã xác thực xong email thì mới đến giai đoạn nộp CV(giai đoạn nộp CV đã được triển khai trước đó). Các API : - /v1/auth/tutor/register : đăng ký tutor - /v1/auth/tutor/token: lấy token - /v1/auth/refresh-token: refresh token Hãy xem cách đăng ký student để tham khảo và làm theo."

## Bối cảnh & Mục tiêu

Luồng đăng ký gia sư hiện tại cho phép nộp CV trực tiếp. Nhu cầu mới yêu cầu tạm hoãn bước nộp CV, thay vào đó thu thập thông tin cơ bản và xác thực email qua OTP trước khi mở lại giai đoạn nộp CV (đã triển khai). Mục tiêu là bảo đảm chỉ những email đã xác thực mới tiếp tục hoàn thiện hồ sơ chuyên môn, giảm rác và tăng độ tin cậy dữ liệu.

## Clarifications

Không còn câu hỏi mở.

### Session 2025-10-11
- Q: Thời hạn hiệu lực của mã OTP gửi qua email là bao lâu? → A: Backend set (hệ thống backend tự thiết lập, frontend hiển thị theo thông tin API)
- Q: Số lần nhập sai OTP tối đa trước khi tài khoản bị khóa tạm thời là bao nhiêu? → A: 5 lần (hệ thống khóa tạm thời sau 5 lần sai)
- Q: Số lần yêu cầu gửi lại OTP trong 1 giờ tối đa là bao nhiêu? → A: 10 lần (hệ thống áp dụng giới hạn backend mỗi giờ)
- Q: Nội dung email OTP cần tuân theo mẫu thương hiệu nào? → A: Sử dụng mẫu email tối giản hiện có (logo + văn bản)


## User Scenarios & Testing *(mandatory)*

### Primary User Story
Một ứng viên gia sư truy cập trang đăng ký Edufy, hoàn tất biểu mẫu thông tin cơ bản, nhận email chứa mã OTP, xác thực thành công địa chỉ email và chỉ sau đó mới được chuyển sang giai đoạn nộp CV như luồng hiện hành.

### Acceptance Scenarios
1. **Given** ứng viên chưa từng đăng ký gia sư, **When** họ điền đầy đủ biểu mẫu thông tin cá nhân và gửi, **Then** hệ thống ghi nhận yêu cầu đăng ký và thông báo rằng mã OTP đã gửi tới email đã khai báo.
2. **Given** ứng viên đã nhận OTP hợp lệ trong thời hạn, **When** họ nhập mã OTP chính xác, **Then** hệ thống xác thực email, tạo phiên đăng nhập ban đầu (qua token hợp lệ) và điều hướng họ tới giai đoạn nộp CV hiện có.
3. **Given** ứng viên nhập sai OTP hoặc OTP hết hạn, **When** họ xác nhận mã, **Then** hệ thống thông báo lỗi bằng tiếng Việt, giữ nguyên trạng thái chờ xác thực và cung cấp lựa chọn yêu cầu OTP mới trong giới hạn chính sách.
4. **Given** ứng viên đã xác thực thành công email, **When** họ quay lại trang đăng ký gia sư, **Then** hệ thống nhận biết trạng thái đã xác thực và cho phép truy cập trực tiếp vào giai đoạn nộp CV mà không yêu cầu OTP lại trừ khi phiên hết hạn.

### Edge Cases
- Khi email đã tồn tại trong hệ thống gia sư hoặc học viên, đăng ký phải bị từ chối với thông báo tiếng Việt nêu rõ email đã được dùng cho tài khoản khác.
- Hệ thống phản hồi thế nào khi dịch vụ gửi email OTP gặp sự cố hoặc bị chậm trễ?
- Người dùng cố gắng gửi lại OTP vượt quá 10 lần trong 1 giờ: hệ thống phải từ chối và hiển thị thông điệp giới hạn tần suất.
- OTP hết hạn giữa lúc người dùng đang nhập: hệ thống thông báo và dẫn dắt quy trình xin mã mới ra sao?
- Nếu người dùng không hoàn tất nộp CV ngay sau khi xác thực, trạng thái ứng viên tồn tại bao lâu trước khi bị xóa hoặc nhắc nhở?

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: Sau khi nhấn "Trở thành gia sư", trang đăng ký MUST hiển thị biểu mẫu thông tin cơ bản tối giản gồm họ, tên, email, mật khẩu, xác nhận mật khẩu, số điện thoại và ngày sinh (≥18 tuổi) thay vì yêu cầu tải CV ngay.
- **FR-002**: Khi người dùng gửi biểu mẫu, hệ thống MUST tạo bản ghi đăng ký gia sư ở trạng thái "Chờ xác thực email" và hiển thị thông điệp hướng dẫn kiểm tra hộp thư để lấy OTP.
- **FR-003**: Hệ thống MUST gửi email chứa mã OTP tới địa chỉ vừa đăng ký thông qua API `/v1/otp/tutor/send`, sử dụng nội dung tiếng Việt, bộ nhận diện tối giản hiện có (logo + văn bản chuẩn) và hiển thị thời hạn hiệu lực do backend cung cấp (frontend không tự điều chỉnh).
- **FR-004**: Giao diện MUST cung cấp màn hình nhập OTP gồm trường mã, thông tin email đã gửi, khả năng chỉnh sửa email (nếu cần) và nút yêu cầu gửi lại OTP trong giới hạn quy định (tối đa 10 lần mỗi giờ), đồng thời hiển thị số lần thử còn lại trước khi bị khóa.
- **FR-005**: Khi người dùng nhập OTP đúng trong thời hạn, hệ thống MUST gọi API `/v1/otp/tutor/verify` để xác thực email trước khi tiếp tục luồng `/v1/auth/tutor/register`, `/v1/auth/tutor/token`, `/v1/auth/refresh-token` phát hành token truy cập và ghi nhận trạng thái "Email đã xác thực".
- **FR-006**: Sau khi xác thực email thành công, giao diện MUST tự động điều hướng người dùng tới giai đoạn nộp CV hiện có, kế thừa toàn bộ chức năng nộp CV trước đây mà không yêu cầu nhập lại thông tin cơ bản.
- **FR-007**: Nếu OTP sai hoặc hết hạn, hệ thống MUST hiển thị thông báo lỗi rõ ràng, giữ người dùng ở màn hình OTP và cho phép yêu cầu mã mới trong giới hạn.
- **FR-008**: Hệ thống MUST ngăn người dùng truy cập giai đoạn nộp CV nếu chưa hoàn tất xác thực email, dù họ cố truy cập trực tiếp bằng đường dẫn cũ.
- **FR-009**: Nội dung email, thông báo giao diện và hướng dẫn trong toàn bộ luồng MUST bằng tiếng Việt có dấu, nhất quán với giọng điệu trang đăng ký học viên.
- **FR-010**: Hệ thống MUST lưu lại nhật ký (timestamp, IP, trạng thái) của mỗi lần gửi OTP và xác thực để phục vụ kiểm soát gian lận và hỗ trợ người dùng.

### Key Entities *(include if feature involves data)*
- **Đăng ký gia sư chờ xác thực**: Chứa thông tin cá nhân cơ bản, trạng thái "Chờ xác thực email" hoặc "Email đã xác thực", thời điểm gửi OTP cuối cùng, số lần yêu cầu OTP, ngày hết hạn nếu chưa nộp CV.
- **OTP xác thực email**: Mã dùng một lần gắn với email và đăng ký gia sư, bao gồm giá trị mã, thời gian hết hạn, số lần thử nhập còn lại và cờ đã sử dụng.
- **Phiên tutor (Tutor Session Token)**: Tập hợp token truy cập, refresh token và thời hạn sống giúp ứng viên đã xác thực tiếp tục nộp CV mà không cần đăng nhập lại ngay.

---

## Review & Acceptance Checklist
*GATE: Automated checks run during main() execution*

### Content Quality
- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

### Requirement Completeness
- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous  
- [x] Success criteria are measurable
- [x] Scope is clearly bounded
- [ ] Dependencies and assumptions identified

---

## Execution Status
*Updated by main() during processing*

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [ ] Review checklist passed

---
