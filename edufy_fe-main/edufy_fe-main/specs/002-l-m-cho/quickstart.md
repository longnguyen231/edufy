# Quickstart – Tutor Application Intake

## Prerequisites
- Node.js 18+
- Package manager (`pnpm` preferred, `npm` supported)

## Steps
1. **Install dependencies**
   ```bash
   pnpm install
   ```
2. **Start development server**
   ```bash
   pnpm dev
   ```
3. **Navigate to application page**
   - Visit `http://localhost:3000/apply`
   - Hoàn thành Bước 1 với thông tin hợp lệ → Tiếp tục sang Bước 2
   - Kiểm tra rằng tiến trình cập nhật và nút "Tiếp tục" bị vô hiệu khi dữ liệu thiếu
4. **Hoàn thiện Bước 2**
   - Nhập mã chứng chỉ, tên chứng chỉ, ngày hiệu lực và ngày hết hạn hợp lệ
   - Tải lên 1–3 tệp PNG/JPG/PDF ≤ 10 MB để kiểm tra giới hạn và hiển thị danh sách
   - Chọn "Xem tóm tắt" để mở phần tổng hợp
5. **Xác nhận tóm tắt & gửi hồ sơ**
   - Kiểm tra phần "Thông tin cá nhân" và "Thông tin chứng chỉ" hiển thị đúng giá trị
   - Nhấn "Chỉnh sửa" để quay lại từng bước và xác nhận dữ liệu được giữ nguyên
   - Nhấn "Gửi hồ sơ" để gửi; quan sát toast thành công xuất hiện

## Manual Validation Checklist
- [ ] Trường nào bỏ trống/không hợp lệ hiển thị thông báo lỗi tương ứng.
- [ ] Chuyển bước thành công chỉ khi tất cả trường bắt buộc hợp lệ.
- [ ] Giới hạn 10 tệp và 10 MB/bản ghi hoạt động, hiển thị cảnh báo khi vượt quá.
- [ ] Phần tóm tắt hiển thị đầy đủ thông tin và cho phép chỉnh sửa lại từng bước.
- [ ] Toast thành công hiển thị sau khi gửi; toast lỗi xuất hiện khi cố tình ngắt kết nối (tắt mạng, thử lại).
- [ ] Sau khi gửi thành công, form reset về trạng thái ban đầu và quay lại Bước 1.
