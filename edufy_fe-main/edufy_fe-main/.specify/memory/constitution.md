<!--
Sync Impact Report
Version change: 1.2.0 → 1.2.1
Modified principles: Vietnamese Language Requirement (expanded scope)
Added sections: None
Removed sections: None
Templates requiring updates:
- ✅ .specify/templates/spec-template.md (nhắc viết spec bằng tiếng Việt)
- ✅ .specify/templates/plan-template.md (add Vietnamese language compliance check)
- ✅ .specify/templates/tasks-template.md (reinforce Vietnamese copy requirement in reminders)
- ✅ AGENTS.md (refresh active principles summary)
Follow-up TODOs: None
-->
# Edufy Frontend Constitution

## Core Principles

### App Router Integrity
`src/app` MUST define the entire Next.js App Router tree. Each folder represents a route and may only hold `page.tsx`, `layout.tsx`, `template.tsx`, and other server components needed to render that route. Shared or client-only components MUST NOT live here so that routing logic stays declarative and predictable.

### Reusable UI Modules
`src/component` holds reusable UI blocks. Components that appear in multiple routes MUST be implemented here as client components, while page-specific UI MUST remain colocated with its route folder. This separation keeps bundle size manageable and avoids accidental cross-page coupling.

### State Management Discipline
Global state that requires predictability and tooling (time travel, devtools) MUST reside in `src/redux`. Lightweight cross-component sharing MAY use context providers in `src/context`, defined separately from UI. Custom hooks in `src/hook` encapsulate view logic and MUST remain UI-focused without duplicating Redux responsibilities. This hierarchy ensures we pick the lightest-weight mechanism that still satisfies the need.

### Service and Utility Isolation
All API interactions MUST be defined as pure service functions in `src/service`, never inline within components. Complex domain helpers or reusable algorithms belong in `src/lib`, while tiny, framework-agnostic helpers live in `src/util`. Keeping IO, business logic, and generic helpers distinct makes testing and reuse reliable.

### Typed Styling Consistency
Shared TypeScript interfaces MUST be centralized in `src/type` to prevent duplication. Global styling concerns (Tailwind configuration, design tokens, reset styles) stay in `src/styles`, whereas component-level styling is colocated with the component. The `providers.tsx` entry point MUST only compose application-wide providers (Redux, theme, query client) so the layout tree gains consistent capabilities.

### Test Artifact Ban
No contributor MAY add or modify automated test files of any kind. Filenames matching patterns such as `*.test.*`, `*.spec.*`, `__tests__/`, Playwright/Cypress suites, or Vitest/Jest configs are prohibited. Code reviews MUST block submissions introducing new or updated test artefacts; regression validation is manual or delegated to future governance changes.

### Vietnamese Language Requirement
Mọi sản phẩm đầu ra hướng tới người dùng—including UI copy, tài liệu, đặc tả (spec), thông báo commit và chú thích mã—PHẢI được viết hoàn toàn bằng tiếng Việt có dấu rõ ràng. Không được sử dụng tiếng Anh hoặc pha trộn ngôn ngữ, trừ trường hợp trích dẫn nguyên văn tài liệu bên thứ ba; khi đó cần ghi chú nguồn và cân nhắc bản dịch kèm theo. Từ thời điểm này, mọi tài liệu trong thư mục `specs/` phải được biên soạn, cập nhật và review bằng tiếng Việt. Bất kỳ ngoại lệ nào đều phải được hội đồng phê duyệt trước và kèm kế hoạch chuyển đổi lại sang tiếng Việt.

## Directory Responsibilities

- `src/app`: Defines the App Router; per-route folders with server components, layouts, and templates only.
- `src/component`: Houses reusable UI components shared across routes.
- `src/common`: Stores constants, configuration objects, enums, and other static data with no logic.
- `src/hook`: Contains UI-facing custom hooks to encapsulate view logic.
- `src/redux`: Declares Redux store, slices, and actions for global state.
- `src/service`: Implements API clients and other remote integrations, returning data or promises.
- `src/lib`: Provides reusable business logic utilities and pure helper functions with meaningful complexity.
- `src/util`: Offers lightweight, generic helper functions (string formatting, ID generation, etc.).
- `src/type`: Defines shared TypeScript types and interfaces.
- `src/styles`: Maintains global styles, Tailwind extensions, and design tokens.
- `src/context`: Hosts React contexts/providers for simple shared state that does not need Redux.
- `providers.tsx`: Composes application-wide providers only; no feature logic or components belong here.

## Delivery Workflow

- Feature work MUST respect the directory responsibilities above; new files inherit the rules of their directory.
- When introducing shared logic, developers MUST justify whether it belongs in `src/lib` versus `src/util`; err toward `src/lib` only when business meaning or complexity warrants it.
- New providers MUST first be evaluated for Redux suitability; choose context only when state is lightweight and localized.
- Service modules MUST be consumed through hooks or controllers rather than directly in components to preserve testability.
- Test artefact ban MUST be enforced during implementation and review; new or modified test files constitute a violation requiring rollback.
- During reviews, teammates MUST verify that page-specific components remain colocated with their route folder.
- Code reviews MUST verify rằng mọi nội dung chữ viết mới hoặc cập nhật đều giữ nguyên tiếng Việt đầy đủ dấu và ngữ điệu phù hợp.
- Khi cập nhật hoặc phê duyệt tài liệu trong `specs/`, reviewer phải xác nhận toàn bộ nội dung đều bằng tiếng Việt và phản ánh đúng nguyên tắc ngôn ngữ.

## Governance

- This constitution supersedes conflicting historical conventions. Amendments require consensus from the frontend maintainers and documentation of rationale, affected directories, and migration plans.
- Version numbers follow Semantic Versioning: increment MAJOR for breaking structural principles, MINOR for added principles or new governed directories, and PATCH for clarifications.
- The latest constitution version MUST be referenced in `.specify/templates/plan-template.md` and `.specify/templates/tasks-template.md`. Any change here triggers template updates or explicit confirmation that none are needed; templates MUST honor the test artifact ban unless governance formally rescinds it.
- Compliance checks (planning, review, CI automation) MUST validate that new files adhere to directory responsibilities and that services/hooks do not violate separation of concerns.
- The constitution MUST be reviewed at least once per release cycle; document the review outcome and any adopted amendments.

**Version**: 1.2.1 | **Ratified**: 2025-09-30 | **Last Amended**: 2025-10-07
