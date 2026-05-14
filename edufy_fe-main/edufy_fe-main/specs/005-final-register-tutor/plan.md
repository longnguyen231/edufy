# Implementation Plan: Luồng đăng ký gia sư xác thực email qua OTP

**Branch**: `005-final-register-tutor` | **Date**: 2025-10-11 | **Spec**: `specs/005-final-register-tutor/spec.md`
**Input**: Feature specification từ `/specs/005-final-register-tutor/spec.md`

## Summary
Luồng đăng ký gia sư được tách thành ba giai đoạn: (1) điền biểu mẫu thông tin cơ bản, (2) xác thực email qua OTP nội dung tiếng Việt và (3) chuyển sang trang nộp CV đã triển khai. Frontend phải xây dựng lại trang "Trở thành gia sư" để hỗ trợ form thủ công, UI nhập OTP, giới hạn 5 lần sai và 10 lần resend/giờ, đồng thời tích hợp các API `/v1/auth/tutor/register`, `/v1/otp/tutor/send`, `/v1/otp/tutor/verify`, `/v1/auth/tutor/token` và `/v1/auth/refresh-token`. Sau khi verify OTP, ứng viên được phát hành token và điều hướng sang luồng nộp CV hiện hữu.

## Technical Context
**Language/Version**: TypeScript 5.x, Next.js 14.2, React 18  
**Primary Dependencies**: react-hook-form, @hookform/resolvers, zod, @tanstack/react-query, axios, Tailwind CSS, lucide-react  
**Storage**: Redux + redux-persist cho token, sessionStorage dùng tạm cho email OTP  
**Testing**: Automated tests bị cấm theo hiến pháp  
**Target Platform**: Web (Next.js App Router, CSR + SSR)  
**Project Type**: Frontend single-codebase  
**Performance Goals**: Đảm bảo render nhẹ, OTP UI phản hồi trong <100ms; không tạo round-trip dư thừa  
**Constraints**: Copy tiếng Việt chuẩn, giới hạn OTP (5 sai, 10 resend/giờ), guard `/apply` chỉ cho phép sau verify email  
**Scale/Scope**: 1 trang biểu mẫu mới + 1 màn OTP + điều chỉnh trang `/apply`, thêm 5 endpoint service

## Constitution Check (Initial)
- Đặt component OTP và form mới trong `src/component` và `src/app/apply` đúng trách nhiệm thư mục. → **PASS**
- State cục bộ form/OTP dùng hook mới trong `src/hook`, token lưu Redux `src/redux`. → **PASS**
- Mọi call API thông qua `src/service/auth.ts` (bổ sung tham số phân biệt tutor/student) & `src/service/tutor.ts`. → **PASS**
- TypeScript type cho payload/token đặt trong `src/type/tutor.d.ts` & `src/type/auth.d.ts`. → **PASS**
- Không tạo/làm mới file test. → **PASS**
- Toàn bộ copy, thông báo hiển thị tiếng Việt. → **PASS**

## Project Structure

### Documentation (this feature)
```
specs/005-final-register-tutor/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── tutor-auth.yaml
└── tasks.md (sẽ tạo bằng /tasks)
```

### Source Code (repository root)
```
src/
├── app/
│   ├── apply/
│   │   ├── layout.tsx (giữ nguyên)
│   │   └── page.tsx (cập nhật guard & bước mới)
│   ├── apply/register/page.tsx (mới cho form + OTP hoặc ghép trong page chính)
│   └── ...
├── component/
│   ├── forms/
│   │   ├── TutorManualForm.tsx (mới)
│   │   ├── TutorOtpVerify.tsx (mới tái sử dụng OTP input)
│   │   └── TutorReviewStep.tsx (điều chỉnh nhỏ nếu cần)
│   ├── ui/
│   │   └── OtpInput.tsx (mới, tái sử dụng từ register)
├── hook/
│   ├── useTutorRegistration.ts (mới cho state bước 1 & OTP)
│   └── useTutorApplication.ts (cập nhật guard)
├── service/
│   ├── service/auth.ts (mở rộng để hỗ trợ tutor)
│   ├── tutor.ts (bổ sung hàm lấy trạng thái nộp CV nếu cần)
│   └── auth.ts (không đổi trừ khi chia sẻ type)
├── type/
│   ├── tutor.d.ts (mở rộng)
│   └── auth.d.ts (mở rộng payload/token nhưng vẫn dùng chung MailType `REGISTER`)
├── lib/
│   └── tutor-application.ts (cập nhật helper sync manual step sang CV)
├── util/
│   └── error.ts (đảm bảo map lỗi OTP)
└── styles/
    └── globals.css (không cần chỉnh)

providers.tsx giữ nguyên.
```

**Structure Decision**: Bước form/OTP sử dụng `src/app/apply` vì gắn liền trải nghiệm gia sư. Component và hook dùng cho nhiều màn hình được đặt trong `src/component/forms` và `src/hook`. Service API nằm trong `src/service` để tuân thủ nguyên tắc tách I/O. Redux chỉ cập nhật slice `auth` hiện hữu, tránh tạo store mới.

## Phase 0: Outline & Research
- Đã hoàn thành `research.md` với 6 quyết định trọng tâm:
  1. Chọn `react-hook-form` + `zod` cho form gia sư.
  2. Trích xuất component OTP dùng chung với trang đăng ký học viên.
  3. Lưu token qua Redux sau `/v1/auth/tutor/token`.
  4. Tin cậy metadata OTP từ backend, frontend chỉ hiển thị.
  5. Điều hướng nội bộ sang `/apply` sau verify, không tạo route mới.
  6. Hiển thị số lần OTP còn lại và trạng thái khóa.
- Không còn NEEDS CLARIFICATION.

## Phase 1: Design & Contracts
- **data-model.md** mô tả `TutorRegistrationPayload`, `TutorOtpSession`, token và state hook mới.
- **contracts/tutor-auth.yaml** bao quát 5 endpoint: đăng ký, gửi/verify OTP, lấy token, refresh token.
- **quickstart.md** liệt kê kịch bản kiểm thử thủ công từ form → OTP → nộp CV → refresh token.
- **Agent context**: cập nhật bằng `.specify/scripts/bash/update-agent-context.sh codex` (đã chạy sau khi chốt thiết kế).
- Sau khi hoàn thiện Phase 1, Constitution Check duy trì **PASS** (không vi phạm nguyên tắc thư mục, test ban hay ngôn ngữ).

## Phase 2: Task Planning Approach
- `/tasks` sẽ dựa trên spec + data-model để tạo danh sách công việc:
  - Tạo component form + hook validation.
  - Thiết kế lại page `/apply` với bước mới & guard.
  - Cập nhật service/tệp type.
  - Tạo component OTP tái sử dụng.
  - Kịch bản thủ công theo quickstart.
- Ưu tiên thứ tự: type & service → hook → component UI → tích hợp page → manual QA → cập nhật tài liệu. Tận dụng đánh dấu [P] cho các công việc độc lập (ví dụ tạo component OTP và cập nhật service).
- Không sinh task automated test.

## Phase 3+: Future Implementation
- Phase 3: Chạy `/tasks` tạo `tasks.md` rồi chia sẻ cho đội.
- Phase 4: Thực thi code theo tasks, đảm bảo không tạo file test.
- Phase 5: Thực hiện Quickstart, xác minh OTP/giới hạn, confirm toast tiếng Việt.

## Complexity Tracking
_Chưa có vi phạm cần ghi nhận._

## Progress Tracking

**Phase Status**:
- [x] Phase 0: Research complete (/plan command)
- [x] Phase 1: Design complete (/plan command)
- [x] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS
- [x] All NEEDS CLARIFICATION resolved
- [ ] Complexity deviations documented

---
*Based on Constitution v1.2.1 - See `/memory/constitution.md`*
