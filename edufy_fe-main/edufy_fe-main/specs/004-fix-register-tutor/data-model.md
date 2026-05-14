# Mô Hình Dữ Liệu – Quy Trình Nộp CV Gia Sư

## Thực thể

### TutorCvUpload
- **Thuộc tính**
  - `file` (File) – tệp CV người dùng tải lên để gửi webhook.
  - `fileName` (string) – tên gốc hiển thị cho người dùng và lưu audit.
  - `mimeType` (enum: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, `application/msword`).
  - `sizeBytes` (number) – ≤ 10 * 1024 * 1024.
  - `uploadedAt` (ISO 8601 string) – thời điểm hoàn tất upload tại client.
  - `webhookStatus` (enum: `idle`, `sending`, `succeeded`, `failed`).
  - `retryCount` (number) – số lần đã thử gửi.
  - `lastWebhookError` (string | null) – thông báo lỗi tiếng Việt hiển thị cho người dùng.

- **Ràng buộc**
  - Chỉ giữ một CV; upload mới ghi đè trước khi gửi.
  - FormData gửi webhook chỉ chứa trường `cvFile`.

### ExtractedProfile
- **Thuộc tính**
  - `fields` (record) – tập các trường: `firstName`, `lastName`, `dateOfBirth`, `gender`, `email`, `phoneNumber`, `address`, `strengths`, `weaknesses`.
  - `sourceMap` (record<string, `"webhook" | "manual"`>) – nguồn dữ liệu của từng trường.
  - `missingFields` (string[]) – danh sách trường webhook không trích được.
  - `warnings` (string[]) – cảnh báo từ webhook (ví dụ nghi ngờ định dạng, mâu thuẫn dữ liệu).
  - `receivedAt` (ISO 8601 string | null) – thời điểm nhận JSON từ webhook.
  - `isReadyForReview` (boolean) – true khi JSON đã hiển thị cho người dùng kiểm tra.

- **Ràng buộc**
  - Giá trị mặc định rỗng; cập nhật khi webhook trả JSON.
  - `missingFields` phải được hiển thị rõ ràng để người dùng điền tay trước khi hoàn tất.
  - `warnings` hiển thị dạng banner/cảnh báo để người dùng rà soát.
  - Khi người dùng chỉnh sửa, `sourceMap` gán tương ứng `manual`.

### CertificateAsset
- **Thuộc tính**
  - `id` (string) – định danh tạm thời trên client.
  - `file` (File) – tệp chứng chỉ tải kèm.
  - `fileName` (string) – tên gốc hiển thị.
  - `mimeType` (enum: `application/pdf`, `image/jpeg`, `image/png`).
  - `sizeBytes` (number) – ≤ 10 * 1024 * 1024.
  - `uploadedAt` (ISO 8601 string).
  - `persisted` (boolean) – đã gửi thành công tới kênh backend riêng hay chưa.

- **Ràng buộc**
  - Tối đa 10 chứng chỉ.
  - Chỉ hiển thị module add/remove khi `ExtractedProfile.isReadyForReview = true`.
  - Không gửi chung với webhook.

### SubmissionAudit
- **Thuộc tính**
  - `id` (string)
  - `cvFileName` (string)
  - `webhookStatus` (enum: `succeeded`, `failed`)
  - `attempts` (number)
  - `lastTriedAt` (ISO 8601 string)
  - `supportNotified` (boolean)

- **Ràng buộc**
  - Ghi nhận mỗi lần thử gửi CV để hỗ trợ theo dõi lỗi.

## Quy tắc dẫn xuất/kiểm tra
- Sau khi webhook trả JSON thành công, `ExtractedProfile.isReadyForReview = true` và nút chứng chỉ mới hiển thị.
- `missingFields` khác rỗng → giao diện phải đánh dấu trường cần bổ sung trước khi cho phép xác nhận.
- `warnings` khác rỗng → hiển thị cảnh báo tiếng Việt cho người dùng.
- Chứng chỉ phải vượt qua kiểm tra định dạng/kích thước trước khi thêm vào danh sách.
- Dữ liệu chỉnh sửa được lưu ngay vào `ExtractedProfile.fields` và `sourceMap` cập nhật.

## Chuỗi trạng thái
1. **Upload**: người dùng chọn CV → lưu `TutorCvUpload` → kiểm tra định dạng.
2. **Send to webhook**: nhấn “Gửi CV” → `webhookStatus = sending` → send FormData chỉ chứa CV → nhận JSON hoặc lỗi.
3. **Review**: nếu nhận JSON → cập nhật `fields`, `missingFields`, `warnings`, đặt `isReadyForReview = true` → hiển thị form chỉnh sửa/ chứng chỉ.
4. **Retry webhook (nếu lỗi)**: khi lỗi → retry 1 lần, nếu vẫn lỗi → cập nhật audit và hiển thị thông báo hỗ trợ.
5. **Confirm**: người dùng nhấn “Xác nhận & hoàn tất” → lưu chỉnh sửa, giữ danh sách chứng chỉ để gửi qua API nội bộ khi có → thông báo thành công.
