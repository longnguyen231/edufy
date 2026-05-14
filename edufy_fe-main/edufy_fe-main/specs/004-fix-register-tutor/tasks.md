# Tasks: Cập Nhật Đăng Ký Gia Sư Bằng CV

**Đầu vào**: Bộ tài liệu tại `/specs/004-fix-register-tutor/`
**Điều kiện tiên quyết**: plan.md, research.md, data-model.md, quickstart.md

## Danh sách công việc
- [ ] T001 Cập nhật kiểu dữ liệu trong `edufy/src/type/tutor.d.ts` (TutorCvUpload, ExtractedProfile, CertificateAsset, WebhookDeliveryAttempt, SubmissionAudit).
- [ ] T002 Điều chỉnh helper trong `edufy/src/lib/tutor-application.ts` để quản lý trạng thái tải CV, kết quả webhook, chỉnh sửa thủ công và danh sách chứng chỉ (không gửi chứng chỉ qua webhook).
- [ ] T003 Triển khai hàm gửi CV trong `edufy/src/service/tutor.ts`: tạo FormData chỉ chứa `cvFile`, retry tối đa một lần, trả JSON trích xuất; log trạng thái vào SubmissionAudit.
- [ ] T004 Bổ sung service/hook phụ (ví dụ `edufy/src/service/certificate.ts` hoặc placeholder) để chuẩn bị gửi dữ liệu xác nhận + chứng chỉ qua kênh backend riêng (API/hàng đợi) khi có endpoint.
- [ ] T005 Mở rộng `edufy/src/hook/useTutorApplication.ts` để điều phối quy trình: tải CV, gửi webhook, nhận JSON (kèm missingFields/warnings), lưu chỉnh sửa, bật nút chứng chỉ, quản lý retry, gọi service chứng chỉ sau khi người dùng hoàn tất.
- [ ] T006 Cập nhật `edufy/src/component/forms/TutorUploadCvStep.tsx` thành bước “Tải & gửi CV”: hiển thị hướng dẫn, vùng upload, nút “Gửi CV”, trạng thái gửi và thông báo lỗi/ retry.
- [ ] T007 Viết mới/ cập nhật `edufy/src/component/forms/TutorReviewStep.tsx` để hiển thị dữ liệu trích xuất kèm missingFields/warnings, cho phép chỉnh sửa, bật nút chứng chỉ và quản lý danh sách chứng chỉ.
- [ ] T008 Điều chỉnh `edufy/src/component/forms/TutorConfirmationStep.tsx` (hoặc gộp với bước 2) để hiển thị lại dữ liệu cuối cùng, nút “Xác nhận & hoàn tất” và trạng thái gửi chứng chỉ (nếu có API).
- [ ] T009 Cập nhật `edufy/src/app/register/page.tsx` và `edufy/src/app/apply/page.tsx` nhằm điều phối hai bước mới (tải CV → rà soát), hiển thị StepIndicator phù hợp và phản hồi tiếng Việt.
- [ ] T010 [P] Điều chỉnh `edufy/src/component/ui/StepIndicator.tsx` / copy liên quan để phản ánh 2 bước “Tải CV” và “Xác nhận thông tin”.
- [ ] T011 Rà soát thông báo tiếng Việt trong `forms`, `FileUploadZone`, trang đăng ký; đảm bảo mô tả rõ yêu cầu CV, retry và hỗ trợ.
- [ ] T012 Cập nhật `specs/004-fix-register-tutor/quickstart.md` theo UX thực tế, đặc biệt các bước gửi CV và hiển thị JSON.
- [ ] T013 Thực thi checklist thủ công trong quickstart, ghi nhận lỗi nếu có.
- [ ] T014 Chạy `pnpm lint` trong thư mục `edufy/` và xử lý cảnh báo.

## Phụ thuộc
- T002 phụ thuộc T001.
- T003 phụ thuộc T002.
- T004 phụ thuộc T001 (để dùng kiểu) và cần chạy sau T003 để biết cấu trúc dữ liệu.
- T005 phụ thuộc T002–T004.
- T006 phụ thuộc T001–T003.
- T007 phụ thuộc T005 (state) và T006 (luồng CV hoàn thành).
- T008 phụ thuộc T005–T007.
- T009 phụ thuộc T005–T008.
- T010 phụ thuộc T009 (chốt số bước).
- T011 phụ thuộc T006–T010.
- T012 phụ thuộc T006–T011.
- T013 phụ thuộc T012.
- T014 chạy cuối cùng.

## Gợi ý chạy song song
- Sau khi hoàn tất T005, có thể thực hiện T006 (UI bước 1) và T007 (UI bước 2) song song nếu phối hợp rõ giao diện.
- T010 có thể chạy song song với T011 khi StepIndicator cập nhật độc lập.

## Nhắc nhở
- Không gửi chứng chỉ trong request webhook.
- Không tạo test tự động; dựa vào checklist thủ công.
- Giữ mọi thông báo/ tài liệu bằng tiếng Việt có dấu.
- Commit theo từng mốc logic.
