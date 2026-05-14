# Implementation Plan: Tutor Application Two-step Flow

**Branch**: `002-l-m-cho` | **Date**: 2025-10-02 | **Spec**: `/specs/002-l-m-cho/spec.md`
**Input**: Feature specification from `/specs/002-l-m-cho/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → Completed
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Completed (no unresolved items)
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → No violations detected; recorded
5. Execute Phase 0 → research.md
   → Completed (see /specs/002-l-m-cho/research.md)
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file
   → Completed (see outputs listed)
7. Re-evaluate Constitution Check section
   → Re-confirmed compliance
8. Plan Phase 2 → Describe task generation approach (documented below)
9. STOP - Ready for /tasks command
```

## Summary
Build a visually aligned "Trở thành gia sư" experience at `/apply` featuring a two-step React Hook Form wizard rendered with shadcn/ui components: Step 1 collects personal details, Step 2 captures certification data and up to 10 supporting files, followed by a summary confirmation and submission through a React Query mutation targeting the tutor-application endpoint.

## Technical Context
**Language/Version**: TypeScript 5.x, Next.js 14.2, React 18  
**Primary Dependencies**: react-hook-form, @hookform/resolvers, zod, @tanstack/react-query, axios, date-fns, Tailwind CSS, shadcn/ui primitives  
**Storage**: N/A (client submits to backend API)  
**Testing**: Jest-style runtime (contract test placeholder), future UI tests via React Testing Library  
**Target Platform**: Web (Next.js App Router)  
**Project Type**: Single web frontend  
**Performance Goals**: Form interactions render within 100 ms; mutation feedback within 1 s post-response  
**Constraints**: Maintain home-page visual language using shadcn/ui components (avoid raw CSS), obey 10-file/10 MB upload limits, ensure mobile responsive layout AA accessible  
**Scale/Scope**: 1 new route (`/apply`), multi-step form with summary, single POST endpoint integration

## Constitution Check
- Route implementation confined to `src/app/apply` with page/layout using server/client components as needed.
- Reusable form atoms (inputs, step indicator, file uploader UI) placed in `src/component` and composed from shadcn/ui primitives to promote reuse and avoid bloating route folder.
- API call encapsulated in `src/service/tutor.ts`, invoked through a dedicated hook in `src/hook` if cross-component reuse emerges.
- Shared validation schema typed in `src/type` (e.g., `tutor-application.ts`) and reused across UI/service layers.
- Styling leverages existing Tailwind setup; no global stylesheet changes needed beyond potential utility extensions in `src/styles` if required.

**Status**: PASS – plan aligns with constitution directives.

## Project Structure

### Documentation (this feature)
```
specs/002-l-m-cho/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── submit-tutor-application.openapi.json
└── contracts/tests/
    └── submit-tutor-application.contract.test.ts
```

### Source Code (repository root)
```
src/
├── app/
│   └── apply/
│       ├── page.tsx
│       └── layout.tsx (if custom presentation is required)
├── component/
│   ├── forms/
│   │   ├── TutorApplicationStepOne.tsx
│   │   ├── TutorApplicationStepTwo.tsx
│   │   └── TutorApplicationSummary.tsx
│   └── ui/
│       ├── StepIndicator.tsx (wraps shadcn/ui components)
│       └── FileUploadZone.tsx (wraps shadcn/ui components)
├── hook/
│   └── useTutorApplication.ts (wraps useMutation + helper logic)
├── service/
│   └── tutor.ts (submitTutorApplication)
├── type/
│   └── tutor-application.ts (form payload + schema types)
└── styles/
    └── apply.css (only if Tailwind layer additions become necessary)

providers.tsx
```

**Structure Decision**: New route files reside under `src/app/apply`. Shared form pieces and UI atoms go into `src/component` subfolders and compose shadcn/ui primitives to respect reuse rules while avoiding raw CSS. Network logic remains in `src/service/tutor.ts`; hook wrapper under `src/hook` keeps component code concise while aligning with state management discipline.

## Phase 0: Outline & Research
- Completed research captured in `research.md`, resolving:
  - Multi-step form orchestration strategy with React Hook Form
  - Validation schema approach with Zod
  - File upload handling without new dependencies
  - Mutation wiring via React Query service layer
  - Date formatting strategy using date-fns

## Phase 1: Design & Contracts
- `data-model.md` documents `TutorApplication` and `ProofAsset` entities with validation rules.
- `contracts/submit-tutor-application.openapi.json` defines the POST `/v1/tutor-applications` contract supporting multipart and JSON payloads.
- `contracts/tests/submit-tutor-application.contract.test.ts` intentionally fails until backend implementation validates the contract.
- `quickstart.md` outlines developer steps to run installs, execute the failing contract test, and manually verify the form flow.
- `.specify/scripts/bash/update-agent-context.sh codex` executed to refresh agent context (see repository root output).

## Phase 2: Task Planning Approach
**Task Generation Strategy**:
- Map each contract to a failing contract test (already present) then create implementation tasks to satisfy it.
- Create tasks for building shared components (`StepIndicator`, `FileUploadZone`) before integrating into the route page.
- Derive integration test scenarios from Acceptance Scenarios (Step 1 validation, Step 2 submission, error handling) for future UI tests.
- Sequence tasks: schema/types → hook/service wiring → UI components → page assembly → visual polish → test updates.

**Ordering Strategy**:
1. Establish domain types & validation schema (parallel friendly with service stub work).
2. Implement API service + mutation hook.
3. Build UI atoms (inputs, step indicator, uploader) then integrate into Step components.
4. Compose `/apply` page and summary step, wire navigation & validations.
5. Add toast feedback, responsive/layout refinements, and connect navigation from header/footer.
6. Align tests (contract + eventual UI tests) and ensure quickstart instructions remain valid.

**Estimated Output**: `/tasks` will expand to ~20-25 actionable items covering tests, types, services, and UI implementation in TDD-friendly order.

## Phase 3+: Future Implementation
No change – execution deferred to task and implementation phases.

## Complexity Tracking
| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| _None_ |  |  |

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
- [x] Complexity deviations documented

---
*Based on Constitution v1.0.0 - See `/memory/constitution.md`*
