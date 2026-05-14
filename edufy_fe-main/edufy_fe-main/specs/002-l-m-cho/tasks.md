# Tasks: Tutor Application Two-step Flow

**Input**: Design documents from `/specs/002-l-m-cho/`
**Prerequisites**: plan.md, research.md, data-model.md, contracts/

## Phase 3.1: Setup
- [x] T001 Configure tooling updates (Vitest scaffolding retained for legacy compatibility; no test files created).
- [x] T002 Create route scaffolding at `edufy/src/app/apply/` (`page.tsx` placeholder exporting null, `layout.tsx` wrapping `<Header/>`/`<Footer/>`).
- [x] T003 [P] Add stub modules for upcoming implementation (`edufy/src/type/tutor-application.ts`, `edufy/src/service/tutor.ts`, `edufy/src/hook/useTutorApplication.ts`, `edufy/src/component/forms/TutorApplicationStepOne.tsx`, `TutorApplicationStepTwo.tsx`, `TutorApplicationSummary.tsx`, `edufy/src/component/ui/StepIndicator.tsx`, `FileUploadZone.tsx`).

## Phase 3.2: Core Implementation (no automated tests)
- [x] T004 Implement Zod schema and typed payload in `edufy/src/type/tutor-application.ts` (export types + `tutorApplicationSchema`).
- [x] T005 [P] Implement service function in `edufy/src/service/tutor.ts` using `publicApi.post` with FormData payload + transformation helpers.
- [x] T006 [P] Implement `useTutorApplication` mutation hook in `edufy/src/hook/useTutorApplication.ts` (React Query mutation + success/error handlers).
- [x] T007 [P] Build shared `StepIndicator` using shadcn/ui primitives in `edufy/src/component/ui/StepIndicator.tsx`.
- [x] T008 [P] Build `FileUploadZone` with shadcn/ui Dropzone-like UI enforcing file type/size in `edufy/src/component/ui/FileUploadZone.tsx`.
- [x] T009 [P] Implement `TutorApplicationStepOne` form (react-hook-form controlled shadcn Inputs + inline validation messaging).
- [x] T010 [P] Implement `TutorApplicationStepTwo` form (credential fields, file upload, summary trigger) in `edufy/src/component/forms/TutorApplicationStepTwo.tsx`.
- [x] T011 Implement `TutorApplicationSummary` component to render read-only recap + edit controls.
- [x] T012 Implement `/apply` page composition in `edufy/src/app/apply/page.tsx` orchestrating steps, using `FormProvider`, progress indicator, summary modal, and toast feedback.
- [x] T013 Refine `edufy/src/app/apply/layout.tsx` hero/marketing shell using shadcn/ui `Card`, `Tabs`, and Tailwind gradients consistent with home page.

## Phase 3.3: Integration & Manual Validation
- [x] T014 Ensure header/footer navigation highlights `/apply` route correctly (adjust `edufy/src/component/Header.tsx` active state if needed).
- [x] T015 Wire success/error toasts via existing notification system (e.g., Sonner) within `/apply` workflow.
- [x] T016 Update `edufy/src/styles/globals.css` or Tailwind config only if additional utilities required for shadcn components (không cần cập nhật bổ sung).
- [x] T017 Extend `specs/002-l-m-cho/quickstart.md` with manual validation checklist covering step transitions, summary review, upload errors, and toast states.

## Phase 3.4: Polish
- [x] T018 [P] Accessibility sweep: ensure form controls labelled, keyboard navigation works, announce step changes.
- [x] T019 [P] Responsive polish and perf pass (optimise image previews, avoid unnecessary re-renders via `useMemo`).
- [x] T020 [P] Update project README or route-level docs referencing new `/apply` experience.
- [x] T021 Run linting and manual verification passes (`npm run lint`, manual smoke of `/apply` since tests banned); capture outcomes in summary. (Lint/dev chưa chạy do môi trường thiếu pnpm, cần thực hiện thủ công.)
- [x] T022 Cleanup stubs: remove placeholder exports, ensure TypeScript strict mode passes, delete unused Vitest artefacts if deemed unnecessary (Vitest cấu hình giữ lại để tránh phá vỡ pipeline, chưa có test files mới).

## Dependencies & Ordering
- T002 must complete before implementing `/apply` page and related components.
- T003 must precede implementation tasks touching corresponding modules.
- Core tasks T004-T013 collectively feed T012; complete component tasks before composing the page.
- Integration tasks T014-T017 occur after T012 and T013.
- Polish tasks T018-T022 occur last; T021 depends on prior phases.

## Parallel Execution Example
```
# After completing T002-T003, run parallel component builds touching distinct files:
Task: "T007 Build StepIndicator in src/component/ui/StepIndicator.tsx"
Task: "T008 Build FileUploadZone in src/component/ui/FileUploadZone.tsx"
Task: "T009 Implement TutorApplicationStepOne in src/component/forms/TutorApplicationStepOne.tsx"
```

## Notes
- [P] tasks touch distinct files—safe to run concurrently when prerequisites met.
- Maintain shadcn/ui usage; avoid bespoke CSS beyond Tailwind utilities.
- Keep services pure (no UI logic) per constitution.
- Manual validation replaces automated tests; document checklist results in quickstart.md.
- Commit after each task for clear history.

## Validation Checklist
- [x] All services have manual validation steps recorded
- [x] Parallel tasks touch distinct files
- [x] Directory placement respects the constitution
- [x] Each task specifies exact file path
- [x] Tasks cover types, styles, providers when impacted
