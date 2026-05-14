# Implementation Plan: Đổi mới trang đăng ký tiếng Việt

**Branch**: `[003-thi-t-k]` | **Date**: 2025-10-06 | **Spec**: `/mnt/c/Users/d/Documents/edufy_fe/specs/003-thi-t-k/spec.md`
**Input**: Feature specification from `/specs/003-thi-t-k/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from file system structure or context (Next.js App Router frontend)
   → Set Structure Decision based on constitution-governed directories
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (Codex CLI). Automated tests are forbidden by constitution; skip generating them.
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

## Summary
- Tái thiết kế trang đăng ký với toàn bộ nội dung tiếng Việt, giữ bảng màu hiện tại và bổ sung nền `bright-study-background.jpg`.
- Bổ sung trường "Xác nhận mật khẩu" và đảm bảo cả 7 trường (Email, Mật khẩu, Xác nhận mật khẩu, Họ, Tên, Số điện thoại, Ngày sinh) đều được validate theo yêu cầu đặc thù (mật khẩu mạnh, số điện thoại Việt Nam +84, độ tuổi lớp 1–12).
- Sử dụng `react-hook-form` với rules thuần (không dùng `yup`) kết hợp `useMutation` của React Query để gọi dịch vụ đăng ký qua `src/service` và xử lý lỗi tiếng Việt.
- Cung cấp trải nghiệm lỗi/đang xử lý/thành công tiếng Việt, đảm bảo khả năng đọc trên nền ảnh và trên thiết bị di động.

## Technical Context
**Language/Version**: TypeScript 5.x, Next.js 14.2, React 18  
**Primary Dependencies**: `react-hook-form`, `@tanstack/react-query`, `axios`, `tailwindcss`  
**Storage**: N/A (ủy thác cho API tạo tài khoản phía backend)  
**Testing**: Automated tests are PROHIBITED per constitution unless governance grants a waiver  
**Target Platform**: Web (Next.js App Router, CSR + SSR)  
**Project Type**: Web frontend  
**Performance Goals**: Giữ render form dưới 100ms client-side, không thêm yêu cầu mạng khi tải trang (chỉ gửi khi submit)  
**Constraints**: Phải dùng tiếng Việt cho nhãn/thông báo, giữ màu sắc hiện tại, dùng ảnh nền `public/images/bright-study-background.jpg`, tuân thủ phân tách thư mục constitution  
**Scale/Scope**: Một màn hình đăng ký + một dịch vụ API công khai `POST /v1/auth/register`

## Constitution Check
- Cập nhật giới hạn trong `src/app/register/page.tsx` (client component) cho phù hợp với App Router Integrity; không thêm component dùng lại tại đây.
- Validation schema và helper chỉ dùng cho route sẽ được đặt trong `src/app/register` để tránh rò rỉ sang shared module; mọi logic gọi API nằm trong `src/service/auth.ts` tuân thủ Service and Utility Isolation.
- Logic biểu mẫu sẽ gói trong cùng route (`src/app/register/page.tsx`) để tránh rò rỉ ra shared module và dễ kiểm soát.
- `useMutation` sẽ sử dụng `@tanstack/react-query` vốn đã cấu hình ở nhà cung cấp toàn cục; không tạo provider mới trái với Typed Styling Consistency hay providers.tsx rule.
- Tuyệt đối không thêm hay chỉnh sửa file kiểm thử; xác thực thủ công bằng quickstart.

## Project Structure

### Documentation (this feature)
```
specs/003-thi-t-k/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
src/
├── app/register/  # Route-specific components, schema, styling adjustments
├── component/ui/   # (No changes expected)
├── service/        # auth service for register endpoint
├── lib/            # (Optional) shared utilities if later reused
├── styles/         # (No changes expected; background via Tailwind classes)
...
```

**Structure Decision**: Chỉ chỉnh sửa `src/app/register/page.tsx` và tạo file phụ trong cùng thư mục để giữ phạm vi route; thêm `src/service/auth.ts` (hoặc mở rộng nếu tệp đã tồn tại) cho lời gọi API, sử dụng alias đường dẫn `@/src/...` theo chuẩn hiện hữu.

## Phase 0: Outline & Research
1. Xác định các quy tắc kiểm tra thủ công (regex email, mật khẩu, chuẩn hóa số điện thoại +84, khoảng tuổi 6–18) để cấu hình trực tiếp với `react-hook-form`.
2. Xác định chuẩn số điện thoại Việt Nam có lựa chọn mã +84 → dùng regex `/^(\+84|0)([3|5|7|8|9]\d{8})$/` và normalize khi gửi API.
3. Ràng buộc tuổi lớp 1–12 (~6–18 tuổi) → tạo helper chuyển ngày sinh sang tuổi và validate trong rules.
4. Đánh giá style overlay ảnh nền → sử dụng Tailwind `bg-[url('/images/bright-study-background.jpg')]` với lớp phủ gradient để bảo đảm độ tương phản.

**Output**: `research.md` tổng hợp quyết định + lý do.

## Phase 1: Design & Contracts
1. **Entity & Validation**: tài liệu hóa `RegistrationForm` trong `data-model.md` (các trường, kiểu, ràng buộc). Bao gồm logic chuẩn hóa số điện thoại và chuyển ngày sinh.
2. **API Contract**: định nghĩa `POST /v1/auth/register` (request, response, lỗi) trong `contracts/register.yaml` với tình huống thành công + lỗi.
3. **Quickstart**: mô tả các bước thủ công xác minh UI (truy cập trang, điền dữ liệu hợp lệ/không hợp lệ, kiểm tra thông báo tiếng Việt, kiểm tra background).
4. **Agent Context**: chạy `.specify/scripts/bash/update-agent-context.sh codex` để ghi nhận cập nhật (validation thuần, không thêm phụ thuộc mới).

**Output**: `data-model.md`, `contracts/register.yaml`, `quickstart.md`, cập nhật agent context.

## Phase 2: Task Planning Approach
- `/tasks` sẽ chuyển các mục trong data-model và contract thành chuỗi nhiệm vụ: cập nhật UI, bổ sung validate thủ công, bổ sung service, tinh chỉnh style nền.
- Thứ tự ưu tiên: (1) Chuẩn bị validation thủ công + service, (2) Điều chỉnh UI & form logic, (3) Xử lý thông báo trạng thái, (4) Tối ưu nền và truy cập, (5) Manual QA theo quickstart.
- Nhiệm vụ độc lập (ví dụ viết schema và cập nhật service) sẽ đánh dấu `[P]` để có thể chạy song song.
- Không tạo nhiệm vụ kiểm thử tự động; quickstart sẽ phục vụ check thủ công.

## Phase 3+: Future Implementation
- Phase 3: `/tasks` sinh tasks.md và phân chia trách nhiệm.
- Phase 4: Thực thi code theo tasks, tuân thủ phân tách file.
- Phase 5: Thực hiện quickstart và kiểm tra thủ công thông báo lỗi, trạng thái mạng kém.

## Complexity Tracking
| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | - | - |

## Progress Tracking
**Phase Status**:
- [x] Phase 0: Research complete (/plan command)
- [x] Phase 1: Design complete (/plan command)
- [ ] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS
- [x] All NEEDS CLARIFICATION resolved
- [ ] Complexity deviations documented

---
*Based on Constitution v1.1.0 - See `/memory/constitution.md`*
