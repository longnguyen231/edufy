# Tổng Hợp Nghiên Cứu Phase 0

## Gửi CV trực tiếp qua webhook
- **Quyết định**: Sử dụng HTTP POST tới `http://localhost:5678/webhook-test/c99bf19d-ae40-40ef-a84a-50a3284b0cb7` với payload FormData chỉ chứa tệp CV.
- **Lý do**: Đáp ứng yêu cầu gửi ngay CV sau khi người dùng nhấn nút mà không cần bước kiểm tra/trích xuất trung gian; giữ endpoint hiện hữu, đơn giản hóa UX.
- **Phương án loại bỏ**:
  - Đệm CV vào backend riêng trước rồi mới gọi webhook → Bị loại vì thêm độ trễ và sai yêu cầu.
  - Gửi base64 thay vì FormData → Bị loại vì tăng kích thước payload và phức tạp hóa backend.

## Xử lý chứng chỉ tùy chọn
- **Quyết định**: Cho phép tải tối đa 10 tệp chứng chỉ (PDF/JPG/PNG ≤ 10 MB/tệp), lưu state ở client và sẵn sàng gửi qua API nội bộ khi backend cung cấp endpoint.
- **Lý do**: Duy trì trải nghiệm nhẹ nhàng cho đa số ứng viên (chỉ CV) nhưng vẫn hỗ trợ người có chứng chỉ; tránh phụ thuộc vào webhook (chỉ nhận CV).
- **Phương án loại bỏ**:
  - Đính chứng chỉ vào webhook hiện hữu → Bị loại vì trái yêu cầu "chỉ gửi CV" và có nguy cơ làm webhook quá tải.

## Chiến lược retry và thông báo tiếng Việt
- **Quyết định**: Với mỗi lần gửi CV, nếu nhận lỗi mạng/5xx → retry tối đa một lần; nếu vẫn lỗi thì hiển thị toast/ thông báo tiếng Việt kèm liên hệ hỗ trợ.
- **Lý do**: Đảm bảo UX ổn định, tuân thủ yêu cầu tiếng Việt, phù hợp với hiến pháp cấm test tự động (dựa vào thử nghiệm thủ công).
- **Phương án loại bỏ**:
  - Retry vô hạn → Bị loại vì gây kẹt hàng đợi và trải nghiệm xấu.
  - Không retry → Bị loại vì ép người dùng tự thao tác lại trong lỗi tạm thời.

## Quản lý giới hạn và thông điệp
- **Quyết định**: Áp dụng kiểm tra client-side cho CV và chứng chỉ (định dạng/ kích thước) với thông báo tiếng Việt; hiển thị hướng dẫn rõ ràng về nội dung cần có trong CV.
- **Lý do**: Ngăn tệp lỗi lên server, giảm chi phí xử lý và đảm bảo người dùng hiểu yêu cầu ngay từ đầu.
- **Phương án loại bỏ**:
  - Chỉ kiểm tra phía backend → Bị loại vì phản hồi chậm và khó diễn đạt lỗi rõ ràng.

## Đồng bộ dữ liệu phụ sang backend
- **Quyết định**: Làm việc với backend để tạo endpoint hoặc hàng đợi nhận dữ liệu xác nhận + chứng chỉ sau khi webhook xử lý CV; trước mắt lưu dữ liệu trong state và hiển thị cho người dùng biết đã ghi nhận.
- **Lý do**: Giữ hợp đồng webhook đơn giản, cho phép backend tùy biến pipeline chứng chỉ, đồng thời không chặn phát hành tính năng.
- **Phương án loại bỏ**:
  - Không thu thập chứng chỉ → Bị loại vì bỏ mất yêu cầu nghiệp vụ.
  - Ghi tạm vào localStorage → Bị loại vì thiếu an toàn và dễ mất dữ liệu.
