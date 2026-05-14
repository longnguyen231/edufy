# Tasks: Đổi mới trang đăng ký tiếng Việt

**Input**: Design documents from `/specs/003-thi-t-k/`
**Prerequisites**: plan.md, research.md, data-model.md, contracts/

## Execution Flow (main)
```
1. Load plan.md, research.md, data-model.md, quickstart.md, and contracts/register.yaml
2. Generate setup + core + integration + polish tasks respecting constitution (no automated tests)
3. Tag parallel-safe tasks with [P]; keep sequential tasks untagged when touching same file
4. Ensure every service task has a matching manual validation item
5. Produce dependency notes and parallel execution guidance
```

## Phase 3.1: Setup
- [x] T001 [P] Thiết lập hàm validate thuần (regex email/mật khẩu, kiểm tra tuổi, chuẩn hóa số điện thoại) trực tiếp trong trang `src/app/register/page.tsx`, bỏ hoàn toàn `yup`.

## Phase 3.2: Core Implementation (no automated tests allowed)
- [x] T002 Update shared auth types in `src/type/auth.d.ts` to add `RegisterPayload`, `RegisterResponse`, and error shapes matching contracts/register.yaml.
- [x] T003 Implement `registerUser` service in `src/service/auth.ts` using `publicApi.post`, normalizing payload and returning typed response/errors.
- [x] T004 Embed `react-hook-form` custom resolver + React Query `useMutation(registerUser)` trực tiếp trong `src/app/register/page.tsx`, đồng thời expose submit handlers và xử lý lỗi máy chủ tiếng Việt.
- [x] T005 Refactor UI in `src/app/register/page.tsx` để hiển thị các trường tiếng Việt (Email, Mật khẩu, Xác nhận mật khẩu, Họ, Tên, Số điện thoại, Ngày sinh), show inline errors sau blur hoặc khi submit, handle loading/success/failure states, và integrate background-friendly container styling.
- [x] T006 Update `src/app/register/layout.tsx` to wrap children with background image `public/images/bright-study-background.jpg`, apply overlay for contrast, and ensure mobile responsiveness without affecting other routes.

## Phase 3.3: Integration & Manual Validation
- [x] T007 Wire mutation success/error UI cues in `src/app/register/page.tsx` (e.g., toast/banner, CTA) to align with quickstart expectations and document copy in-line comments if needed.
- [x] T008 Reconcile quickstart instructions in `specs/003-thi-t-k/quickstart.md` with final UX (adjust wording only if behavior differs after implementation).
- [ ] T009 Execute manual validation checklist from quickstart.md, capturing outcomes in project notes (no automated tests).

## Phase 3.4: Polish
- [x] T010 Confirm background + form meet accessibility (contrast, focus states) and tweak Tailwind classes in `src/app/register/page.tsx` or `globals.css` if necessary.
- [ ] T011 Run `npm run lint` and resolve any formatting/lint issues introduced by changes.
- [x] T012 Final cleanup: remove dead code/imports, ensure new modules exported where required, and verify documentation (plan/research/quickstart) stays consistent.

## Dependencies
- T001 → prerequisite for T004 & T005 (schema consumed by hook/page).
- T002 → prerequisite for T003 (service payload typing) and T004 (hook typings).
- T003 → prerequisite for T004 & T005 (mutation uses service).
- T004 must finish before T005 (page consumes hook API).
- T005 before T007 & T010 (success/error UI relies on refactored page).
- T008 runs after T005-T007 to align docs with final UX.
- T009 depends on code completion (T001–T007) and quickstart updates (T008).
- T011 runs after all code-touching tasks; T012 is final sweep.

## Parallel Execution Example
```
# After completing T001–T003:
$ task run --id T004
$ task run --id T006
# T004 and T006 touch different files once dependencies are satisfied.
```

## Notes
- [P] tasks touch files independent from other in-flight work once dependencies are met.
- Manual validation (T009) replaces any automated testing per constitution v1.1.0.
- Commit early and often (ideally after each task) to maintain clear history.
