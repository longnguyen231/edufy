# Tasks: Luồng đăng ký gia sư xác thực email qua OTP

**Input**: Thiết kế tại `/specs/005-final-register-tutor/`
**Prerequisites**: `plan.md`, `research.md`, `data-model.md`, `contracts/tutor-auth.yaml`, `quickstart.md`

## Phase 3.1: Setup
- [x] T001 Rà soát cấu trúc `src/app/apply` và tạo thư mục `src/app/apply/register/` với file `page.tsx` trống để chứa luồng form + OTP; đảm bảo `layout.tsx` vẫn dùng chung.
- [x] T002 Cập nhật CTA "Trở thành gia sư" trong `src/component/Header.tsx` và mọi liên kết tương ứng để điều hướng tới `/apply/register`.
- [x] T003 Đọc kỹ luồng đăng ký học viên hiện có (`src/app/register/page.tsx`, `src/app/register/otp/page.tsx`, hook/components liên quan) để ghi lại các pattern cần tái sử dụng cho gia sư; note lại điểm khác biệt trong `research.md`.

## Phase 3.2: Core Implementation (no automated tests)
- [x] T004 [P] Bổ sung kiểu dữ liệu cho luồng gia sư trong `src/type/auth.d.ts` (MailType `REGISTER` dùng chung nhưng thêm flag phân biệt tutor/student trong auth service, payload/token) và `src/type/tutor.d.ts` (struct `TutorRegistrationPayload`, `TutorOtpSession`), bám sát cách student đã khai báo.
- [x] T005 [P] Mở rộng `src/service/auth.ts` để hỗ trợ luồng gia sư: thêm tham số phân biệt tutor/student cho OTP, đăng ký tutor (`/v1/auth/tutor/register`) và trao đổi token (`/v1/auth/tutor/token`).
- [x] T006 Cập nhật `src/service/auth.ts` và `src/service/api.ts` để chia sẻ logic refresh token với gia sư (bổ sung hàm đăng xuất/tạo token nếu cần dùng chung) mà không phá vỡ luồng học viên.
- [x] T007 [P] Tạo hook `src/hook/useTutorRegistration.ts` quản lý bước form → OTP, countdown resend, giới hạn 5 lần sai; clone cấu trúc state và mutation từ `src/app/register/*` trước khi điều chỉnh cho nghiệp vụ gia sư.
- [x] T008 [P] Tách component OTP tái sử dụng `src/component/ui/OtpInput.tsx` dựa trên UI trang `/register/otp`, hỗ trợ 6 ô, paste, autofocus và props linh hoạt cho cả hai luồng.
- [x] T009 [P] Xây dựng form thủ công `src/component/forms/TutorManualForm.tsx` dùng `react-hook-form` + `zod`, reuse các helper/validator từ luồng học viên khi phù hợp (ví dụ regex, thông báo lỗi) và bổ sung trường dành riêng cho gia sư.
- [x] T010 [P] Tạo component xác thực OTP `src/component/forms/TutorOtpVerify.tsx` hiển thị countdown, số lần còn lại, nút resend (giới hạn 10 lần/giờ) và thông báo trạng thái khóa, copy UX của học viên và cập nhật copy tiếng Việt phù hợp.
- [x] T011 Cập nhật `src/lib/tutor-application.ts` cùng `src/hook/useTutorApplication.ts` để (a) chặn truy cập khi chưa xác thực email, (b) nhận trạng thái từ Redux và reset đúng sau khi hoàn tất, đảm bảo không phá vỡ behaviour hiện tại của bước gửi CV.
- [x] T012 Hoàn thiện trang `src/app/apply/register/page.tsx` tích hợp form + OTP, toast thông báo, điều hướng sang `/apply` sau khi nhận token, tái dùng `toast`/`useRouter` như luồng học viên.
- [x] T013 Điều chỉnh `src/app/apply/page.tsx` bổ sung guard: nếu chưa xác thực email thì chuyển hướng tới `/apply/register` hoặc hiển thị cảnh báo, đồng bộ nút "Bắt đầu" theo trạng thái role trong Redux.
- [x] T014 Cập nhật `src/util/error.ts` để map thông báo backend (hết hạn OTP, vượt quá số lần gửi) sang tiếng Việt rõ ràng, theo chuẩn định dạng thông báo của trang đăng ký học viên.

## Phase 3.3: Integration & Manual Validation
- [ ] T015 Liên kết Redux `src/redux/slices/reduce.ts` và selector `useAuth` để lưu role `TUTOR_PENDING_CV`, refresh token mới; đảm bảo `providers.tsx` không cần thay đổi và login học viên vẫn ổn.
- [ ] T016 Dây chuyền điều hướng: lưu email đang chờ trong `sessionStorage`, xóa khi verify, cập nhật metadata/SEO (nếu có) trong `src/app/apply/layout.tsx` hoặc `src/app/register/...` để trải nghiệm nhất quán giữa hai luồng.
- [ ] T017 Cập nhật `specs/005-final-register-tutor/quickstart.md` (nếu cần) và xây dựng checklist kiểm thử thủ công chi tiết cho 5 kịch bản đã mô tả; xác nhận toàn bộ thông báo tiếng Việt và đồng bộ copy với luồng học viên.
- [ ] T018 Thực hiện kiểm thử thủ công theo quickstart: form hợp lệ, sai OTP đủ 5 lần, resend quá 10 lần/giờ, verify thành công chuyển sang `/apply`, refresh token hoạt động; ghi nhận kết quả hoặc giới hạn mới trong `research.md`.

## Phase 3.4: Polish
- [ ] T019 [P] Soát xét accessibility cho form/OTP (focus trap, nhãn, thông báo lỗi) và điều chỉnh ARIA nếu cần trong các component mới, đảm bảo tương đồng với luồng học viên.
- [ ] T020 [P] Kiểm tra hiệu năng: tránh render dư (memo hóa component OTP, debounce gửi lại), xác nhận bundle không tăng đáng kể; so sánh với trang đăng ký học viên để giữ chuẩn.
- [ ] T021 [P] Dọn dẹp: xóa placeholder/console.log, chạy `npm run lint && npm run build` đảm bảo pass, cập nhật README nếu có hướng dẫn mới cho gia sư.

## Dependencies
- T001 → T012 (route phải tồn tại trước khi dựng UI)
- T002 trước khi kiểm thử điều hướng (ảnh hưởng T016/T018)
- T003 cần hoàn tất để làm chuẩn tham chiếu cho T004-T014
- T004 hoàn tất trước T007/T009/T010/T014
- T005 → T007/T010/T012/T018
- T006 → T015 (đảm bảo refresh dùng chung)
- T007/T008/T009/T010 song song sau T004/T005
- T011 phụ thuộc T007-T010
- T012 phụ thuộc T007-T011
- T013 sau T012
- T014 sau T005 và trước T018
- T015 sau T006
- T018 sau toàn bộ tích hợp (T012-T017)
- T019-T021 chạy cuối khi mọi luồng ổn định

## Parallel Execution Example
```
# Sau khi hoàn tất T003, T004 và T005, có thể chạy đồng thời:
Task: "T007 [P] Tạo hook useTutorRegistration.ts"
Task: "T008 [P] Tách component OTP tái sử dụng"
Task: "T009 [P] Xây dựng form thủ công"
Task: "T010 [P] Tạo component xác thực OTP"
```

## Notes
- Mọi bước phải bám sát pattern từ luồng đăng ký học viên để giữ trải nghiệm và giảm rủi ro.
- Không tạo hoặc chỉnh sửa file test tự động theo hiến pháp; mọi kiểm thử ở dạng thủ công.
- Đảm bảo toàn bộ copy, thông báo, label đều bằng tiếng Việt có dấu.
- Commit nhỏ theo từng task, đính kèm mô tả ngắn gọn.
