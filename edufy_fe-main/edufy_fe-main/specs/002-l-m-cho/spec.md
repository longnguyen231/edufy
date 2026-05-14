# Feature Specification: Trang đăng ký gia sư hai bước Edufy

**Feature Branch**: `002-l-m-cho`  
**Created**: 2025-10-02  
**Status**: Draft  
**Input**: User description: "làm cho tôi trang đăng ký để trở thành gia sư, khi bấm vào trở thành gia sư ở header. Làm đẹp và đồng màu với trang home. Form của nó bao gồm các trường: firstname, lastname, date_of_birth, phone_number, adress, gender code(nvarchar(100)), cert_name(nvarchar(100)), valid_from(DateTime), valid_to(DateTime) và thêm cho tôi 1 cái file để có thể đăng được nhiều ảnh. Làm cho tôi khi bước 1 là điền thông tin các trường như: firstname, lastname, date_of_birth, phone_number, adress, gender thì continue để sang bước 2 để nhập các trường còn lại. Sử dụng cho tôi react hookform và usemutation khi submit. APi tôi viết sau"

## Clarifications

### Session 2025-10-02
- Q: Định dạng và dung lượng tối đa cho mỗi ảnh minh chứng cần hạn chế như thế nào? → A: JPG, PNG hoặc PDF, tối đa 10 MB mỗi file
- Q: Khi người dùng ở bước 2, bạn có muốn hiển thị một bước xem lại tổng hợp thông tin trước khi gửi không? → A: Có, hiển thị phần tóm tắt trước khi gửi
- Q: Bạn muốn cho phép người dùng tải lên tối đa bao nhiêu ảnh minh chứng? → A: Tối đa 10 ảnh

## User Scenarios & Testing *(mandatory)*

### Primary User Story
Một ứng viên gia sư truy cập trang Edufy, nhấn nút "Trở thành gia sư" trên header và được dẫn tới trang đăng ký mới với giao diện đồng điệu trang chủ, nơi họ hoàn thành biểu mẫu hai bước và gửi hồ sơ cùng ảnh chứng minh năng lực.

### Acceptance Scenarios
1. **Given** người dùng đang ở bất kỳ trang nào có header chuẩn, **When** họ chọn mục "Trở thành gia sư", **Then** hệ thống điều hướng tới trang đăng ký gia sư với bố cục và màu sắc nhất quán thương hiệu Edufy.
2. **Given** người dùng đang ở bước 1 của biểu mẫu, **When** họ điền đầy đủ các trường họ tên, ngày sinh, số điện thoại, địa chỉ và giới tính, **Then** nút tiếp tục khả dụng và hệ thống chuyển họ sang bước 2 mà vẫn lưu các dữ liệu đã nhập.
3. **Given** người dùng đã sang bước 2 và cung cấp mã hồ sơ, tên chứng chỉ, thời gian hiệu lực, tải lên tối đa 10 ảnh hợp lệ và xem lại tóm tắt thông tin, **When** họ xác nhận gửi, **Then** hệ thống ghi nhận thành công, hiển thị thông điệp cảm ơn và hướng dẫn bước tiếp theo.

### Edge Cases
- Người dùng bỏ trống trường bắt buộc ở bước 1 hoặc 2 phải nhận được thông báo lỗi rõ ràng, giữ nguyên dữ liệu hợp lệ đã nhập.
- Nếu người dùng tải ảnh vượt quá giới hạn kích thước (10 MB), định dạng không thuộc JPG/PNG/PDF, hoặc vượt quá 10 ảnh, trang phải từ chối file đó với lời nhắc thân thiện.
- Nếu kết nối bị gián đoạn khi gửi hồ sơ, trang phải thông báo thất bại và cho phép thử lại mà không mất dữ liệu đã nhập.
- Người dùng cần khả năng quay lại bước trước để chỉnh sửa thông tin và có thể duyệt lại toàn bộ dữ liệu trong phần tóm tắt trước khi gửi.

## Requirements *(mandatory)*

### Functional Requirements
- **FR-001**: Đường dẫn "Trở thành gia sư" trong header MUST điều hướng tới trang đăng ký gia sư mới.
- **FR-002**: Trang đăng ký MUST trình bày hero/khối giới thiệu đồng tông màu, typography và hiệu ứng với trang home nhằm củng cố nhận diện thương hiệu.
- **FR-003**: Biểu mẫu MUST hoạt động theo hai bước, trong đó Bước 1 thu thập firstname, lastname, date_of_birth, phone_number, address và gender; người dùng chỉ vào được Bước 2 khi hoàn thành các trường bắt buộc.
- **FR-004**: Bước 2 MUST thu thập code, cert_name, valid_from, valid_to và cung cấp khu vực tải lên nhiều hình ảnh minh chứng năng lực hỗ trợ định dạng JPG/PNG/PDF với dung lượng tối đa 10 MB mỗi file, cho phép tối đa 10 ảnh và yêu cầu tối thiểu 1 ảnh.
- **FR-005**: Trang MUST hiển thị chỉ báo tiến trình (ví dụ: "Bước 1/2", "Bước 2/2") để người dùng biết vị trí trong quy trình.
- **FR-006**: Hệ thống MUST hiển thị phần tóm tắt ở cuối Bước 2, cho phép người dùng kiểm tra toàn bộ dữ liệu nhập trước khi gửi và quay lại bước tương ứng để chỉnh sửa.
- **FR-007**: Hệ thống MUST hiển thị thông báo lỗi thân thiện tại chỗ cho từng trường khi người dùng bỏ trống hoặc nhập sai định dạng (ví dụ: ngày sinh không hợp lệ, số điện thoại sai cấu trúc).
- **FR-008**: Sau khi gửi thành công, trang MUST hiển thị thông điệp xác nhận và mô tả ngắn về bước xử lý tiếp theo (ví dụ thời gian phản hồi dự kiến) và reset biểu mẫu khi người dùng muốn gửi hồ sơ mới.
- **FR-009**: Trang MUST duy trì bố cục đáp ứng tốt trên thiết bị di động, bảo đảm hai bước, phần tóm tắt, khu vực thông tin, và phần tải ảnh dễ thao tác trên màn hình nhỏ.
- **FR-010**: Người dùng MUST có khả năng quay lại Bước 1 từ Bước 2 mà không mất dữ liệu đã nhập trước đó.
- **FR-011**: Hệ thống MUST thông báo lỗi gửi hồ sơ nếu có sự cố máy chủ hoặc kết nối, đồng thời cho phép người dùng thử lại ngay.

### Key Entities *(include if feature involves data)*
- **Hồ sơ gia sư (Tutor Application)**: Tập hợp thông tin cá nhân (firstname, lastname, date_of_birth, phone_number, address, gender), thông tin chứng chỉ (code, cert_name, valid_from, valid_to) và bộ sưu tập tối đa 10 hình ảnh minh chứng; trạng thái nộp hồ sơ chưa xác định trong yêu cầu.
- **Tệp minh chứng (Proof Asset)**: Mỗi ảnh người dùng tải lên đi kèm dữ liệu mô tả tối thiểu (tên file, định dạng JPG/PNG/PDF, dung lượng ≤10 MB) trong phạm vi tối đa 10 tệp; chưa yêu cầu mô tả bổ sung cho từng ảnh.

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
- [x] Dependencies and assumptions identified

---

## Execution Status
*Updated by main() during processing*

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed

---
