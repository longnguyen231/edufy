# Bản Đặc Tả Tính Năng: Cập Nhật Đăng Ký Gia Sư Bằng CV

**Nhánh tính năng**: `004-fix-register-tutor`  
**Ngày tạo**: 2025-10-07  
**Trạng thái**: Nháp  
**Đầu vào**: Mô tả người dùng: "tôi muốn sửa lại tính năng đăng ký gia sư. Đối với phần thông tin cá nhân tôi chỉ cần tutor nộp CV sau đó CV sẽ được gửi bằng method POST đến URL \"http://localhost:5678/webhook-test/c99bf19d-ae40-40ef-a84a-50a3284b0cb7\", chúng ta cũng cần hiển thị notice là trong CV của người dùng cần có các field như \"tên, họ, ngày sinh, giới tính, email, số điện thoại, địa chỉ, điểm mạnh, điểm yếu\". Cuối cùng tutor chỉ cần confirm các thông tin đã được tự động điền và nộp CV. nhánh này sẽ có tên 004-fix-register-tutor"

## Làm Rõ Yêu Cầu

### Phiên 2025-10-07
- Hỏi: Webhook cần nhận những dữ liệu gì? → Đáp: Chỉ nhận tệp CV; tuyệt đối không gửi kèm chứng chỉ hay dữ liệu khác.
- Hỏi: Hỗ trợ định dạng CV nào? → Đáp: PDF, DOCX, DOC; dung lượng ≤ 10 MB.
- Hỏi: Khi webhook trả JSON trích xuất, người dùng được phép chỉnh sửa tới mức nào? → Đáp: Có thể chỉnh tất cả các trường, hệ thống ghi nhận giá trị chỉnh tay.
- Hỏi: Nút “Bạn có bằng cấp hoặc chứng chỉ nào không?” hiển thị khi nào? → Đáp: Chỉ sau khi JSON từ webhook được hiển thị để người dùng kiểm tra.
- Hỏi: Xử lý chứng chỉ ra sao? → Đáp: Lưu/đồng bộ qua kênh backend riêng (API nội bộ) sau khi người dùng xác nhận; không gửi lên webhook.
- Hỏi: Retry webhook như thế nào? → Đáp: Tự thử lại một lần; nếu tiếp tục lỗi thì báo tiếng Việt kèm link hỗ trợ.

## Kịch Bản Người Dùng & Kiểm Thử *(bắt buộc)*

### Câu chuyện chính
Ứng viên gia sư vào trang đăng ký, đọc các yêu cầu cần có trong CV, tải CV lên và nhấn “Gửi CV”. Hệ thống gửi tệp CV lên webhook, nhận lại JSON trích xuất, hiển thị các trường cho gia sư kiểm tra và chỉnh sửa nếu cần. Sau khi dữ liệu được hiển thị, nút “Bạn có bằng cấp hoặc chứng chỉ nào không?” xuất hiện để gia sư bổ sung tài liệu. Gia sư xác nhận thông tin và nộp; CV đã được webhook tiếp nhận, dữ liệu chỉnh sửa và chứng chỉ được gửi sang kênh backend riêng.

### Kịch bản chấp nhận
1. **Nếu** gia sư tải một CV hợp lệ và nhấn “Gửi CV” **khi** kết nối ổn định, **thì** hệ thống gửi FormData chỉ chứa tệp CV tới webhook và nhận lại JSON trích xuất; người dùng thấy thông báo thành công hoặc lỗi tiếng Việt.
2. **Nếu** webhook trả JSON hợp lệ **khi** người dùng ở bước xác nhận, **thì** giao diện hiển thị các trường trích xuất (họ, tên, ngày sinh, giới tính, email, số điện thoại, địa chỉ, điểm mạnh, điểm yếu) đã được điền sẵn và cho phép chỉnh sửa.
3. **Nếu** JSON trích xuất đã được hiển thị **khi** người dùng xem màn hình, **thì** nút “Bạn có bằng cấp hoặc chứng chỉ nào không?” xuất hiện; khi chọn “Có”, hệ thống mở vùng upload chứng chỉ và hiển thị danh sách tệp.
4. **Nếu** người dùng xác nhận dữ liệu **khi** nhấn “Xác nhận & hoàn tất”, **thì** hệ thống lưu các chỉnh sửa, đồng bộ dữ liệu + chứng chỉ tới kênh backend riêng (không phải webhook) và hiển thị thông báo thành công; nếu lỗi thì hiển thị thông báo tiếng Việt.

### Tình huống biên
- CV sai định dạng hoặc >10 MB → hệ thống từ chối và hiển thị message tiếng Việt.
- Webhook trả lỗi lần đầu → hệ thống retry một lần; nếu vẫn lỗi, thông báo lỗi hiển thị kèm hướng dẫn liên hệ.
- Webhook trả JSON thiếu trường → hệ thống đánh dấu trường thiếu, yêu cầu người dùng tự bổ sung trước khi xác nhận.
- Người dùng bật nút chứng chỉ nhưng không đính tệp → danh sách chứng chỉ rỗng, hệ thống vẫn cho phép hoàn tất (chỉ gửi CV).

## Yêu Cầu *(bắt buộc)*

### Yêu cầu chức năng
- **FR-001**: Hệ thống PHẢI hiển thị thông báo cố định bằng tiếng Việt liệt kê đầy đủ các trường buộc phải có trong CV (họ, tên, ngày sinh, giới tính, email, số điện thoại, địa chỉ, điểm mạnh, điểm yếu).
- **FR-002**: Hệ thống PHẢI cho phép tải và gửi duy nhất một tệp CV (PDF/DOCX/DOC, ≤10 MB) lên webhook khi người dùng nhấn “Gửi CV”.
- **FR-003**: Hệ thống PHẢI nhận JSON phản hồi từ webhook, hiển thị các trường trích xuất kèm danh sách `missingFields`/`warnings` (nếu có) và cho phép người dùng chỉnh sửa từng trường trước khi xác nhận.
- **FR-004**: Hệ thống PHẢI lưu lại mọi giá trị chỉnh sửa và phân biệt được giữa dữ liệu trích xuất và dữ liệu người dùng nhập tay (để phục vụ lưu trữ).
- **FR-005**: Nút “Bạn có bằng cấp hoặc chứng chỉ nào không?” CHỈ được hiển thị sau khi JSON trích xuất đã được hiển thị; khi người dùng chọn “Có”, hệ thống PHẢI cung cấp vùng tải nhiều tệp chứng chỉ (PDF/JPG/PNG ≤10 MB mỗi tệp, tối đa 10 tệp) cùng danh sách xem/gỡ trước khi xác nhận.
- **FR-006**: Hệ thống PHẢI đảm bảo các tệp chứng chỉ và dữ liệu đã xác nhận được lưu và gửi qua kênh backend riêng (API/hàng đợi) sau khi người dùng nhấn “Xác nhận & hoàn tất”; tuyệt đối không gửi chứng chỉ trong request webhook.
- **FR-007**: Hệ thống PHẢI retry gửi CV tới webhook tối đa một lần nếu gặp lỗi (mạng hoặc phản hồi 5xx) và hiển thị thông báo tiếng Việt kèm thông tin liên hệ hỗ trợ khi vẫn thất bại.

### Thực thể chính
- **TutorCvUpload**: Thông tin tệp CV (tên, định dạng, kích thước, trạng thái gửi webhook, thời điểm gửi, kết quả retry).
- **ExtractedProfile**: Dữ liệu trích xuất từ webhook (các trường CV) cùng giá trị chỉnh sửa và cờ nguồn dữ liệu.
- **CertificateAsset**: Danh sách chứng chỉ tùy chọn (tên tệp, định dạng, kích thước, trạng thái lưu tạm, thời điểm tải).
- **SubmissionAudit**: Lịch sử gửi CV (thành công/ thất bại), thông báo lỗi, thời điểm retry.

---

## Checklist Rà Soát & Chấp Nhận
*Được kiểm tra tự động trong quá trình xử lý*

### Chất lượng nội dung
- [x] Không nêu chi tiết triển khai kỹ thuật
- [x] Tập trung vào giá trị người dùng/ nghiệp vụ
- [x] Viết hướng tới đối tượng phi kỹ thuật
- [x] Hoàn thiện mọi mục bắt buộc

### Độ đầy đủ yêu cầu
- [x] Không còn nhãn [NEEDS CLARIFICATION]
- [x] Yêu cầu test được và rõ ràng  
- [x] Tiêu chí thành công đo lường được
- [x] Phạm vi được giới hạn rõ
- [x] Xác định rõ giả định/ phụ thuộc (backend cung cấp kênh dữ liệu phụ)

---

## Trạng Thái Thực Thi
*Được cập nhật trong quá trình xử lý*

- [x] Đã phân tích mô tả người dùng
- [x] Đã trích xuất khái niệm chính
- [x] Đã đánh dấu điểm cần làm rõ
- [x] Đã mô tả kịch bản người dùng
- [x] Đã xây dựng yêu cầu
- [x] Đã nhận diện thực thể
- [ ] Checklist rà soát đã đạt

---
