# Hướng Dẫn Nhanh – Quy Trình Nộp CV Gia Sư

## Điều kiện tiên quyết
- Node.js 18+
- Trình quản lý gói (`pnpm` khuyến nghị)
- Webhook nhận CV hoạt động tại `http://localhost:5678/webhook-test/c99bf19d-ae40-40ef-a84a-50a3284b0cb7`
- (Tuỳ chọn) API/hàng đợi nội bộ để lưu chứng chỉ sau xác nhận

## Các bước
1. **Cài phụ thuộc**
   ```bash
   pnpm install
   ```
2. **Khởi động development server**
   ```bash
   pnpm dev
   ```
3. **Mở trang đăng ký gia sư**
   - Truy cập `http://localhost:3000/register` (hoặc `/apply` nếu dùng route khác).
   - Kiểm tra banner tiếng Việt liệt kê đầy đủ trường cần có trong CV.
4. **Upload và gửi CV**
   - Chọn CV hợp lệ (PDF/DOCX/DOC ≤10 MB).
   - Nhấn “Gửi CV”; quan sát request FormData chỉ chứa trường `cvFile` tới webhook và phản hồi JSON trả về.
5. **Kiểm tra dữ liệu trích xuất**
   - Xác nhận các trường được điền tự động từ JSON.
   - Chỉnh sửa một vài trường và đảm bảo hiển thị lưu lại.
6. **Bật nút chứng chỉ**
   - Sau khi JSON hiển thị, nhấn “Bạn có bằng cấp hoặc chứng chỉ nào không?” → gắn 1–2 tệp PDF/JPG/PNG.
   - Kiểm tra danh sách file và khả năng gỡ từng tệp.
7. **Hoàn tất**
   - Nhấn “Xác nhận & hoàn tất”; đảm bảo CV không bị gửi lại và thông báo thành công hiển thị.
   - Nếu có API chứng chỉ, xác nhận request tương ứng phát sinh sau bước hoàn tất.

## Checklist kiểm thử thủ công
- [ ] Thông báo yêu cầu CV hiển thị xuyên suốt.
- [ ] Upload từ chối tệp >10 MB hoặc sai định dạng với thông điệp tiếng Việt.
- [ ] Nhấn “Gửi CV” gửi FormData chỉ chứa `cvFile` và webhook trả JSON.
- [ ] Các trường hiển thị đúng dữ liệu JSON, chỉnh sửa lưu lại.
- [ ] Nút chứng chỉ chỉ xuất hiện sau khi JSON hiển thị; danh sách tệp hoạt động.
- [ ] Mô phỏng JSON thiếu trường (missingFields khác rỗng) và xác nhận UI yêu cầu người dùng bổ sung trước khi cho phép hoàn tất.
- [ ] Retry webhook diễn ra tối đa một lần khi mô phỏng lỗi; thông báo lỗi tiếng Việt.
- [ ] Nút hoàn tất hiển thị thông báo thành công; không gửi lại CV lần hai.
- [ ] (Nếu có API chứng chỉ) xác nhận request chứng chỉ xảy ra sau khi người dùng hoàn tất, không phải khi gửi CV.
