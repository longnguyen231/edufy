# Implementation Plan: [FEATURE]

**Branch**: `[###-feature-name]` | **Date**: [DATE] | **Spec**: [link]
**Input**: Feature specification from `/specs/[###-feature-name]/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from file system structure or context (Next.js App Router frontend by default)
   → Set Structure Decision based on constitution-governed directories
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `.specify/templates/agent-file-template.md` output for Codex CLI). Automated tests are forbidden by constitution; skip generating them.
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary
[Extract from feature spec: primary requirement + technical approach from research]

## Technical Context
**Language/Version**: [e.g., TypeScript 5.x, Next.js 14, React 18 or NEEDS CLARIFICATION]  
**Primary Dependencies**: [e.g., Redux Toolkit, Tailwind CSS, Axios or NEEDS CLARIFICATION]  
**Storage**: [if applicable, e.g., Supabase, Firebase, local storage or N/A]  
**Testing**: Automated tests are PROHIBITED per constitution unless governance grants a waiver  
**Target Platform**: [e.g., Web (Next.js), Web (SSR) or NEEDS CLARIFICATION]
**Project Type**: [single/web/mobile - determines source structure]  
**Performance Goals**: [domain-specific, e.g., <200ms Time to First Byte, Core Web Vitals targets or NEEDS CLARIFICATION]  
**Constraints**: [domain-specific, e.g., authenticated routes only, accessibility AA, offline tolerance or NEEDS CLARIFICATION]  
**Scale/Scope**: [domain-specific, e.g., dashboard module, 5 screens, 3 API endpoints or NEEDS CLARIFICATION]

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- Confirm files stay within governed directories (`src/app`, `src/component`, `src/service`, etc.).
- Verify planned state management aligns with `src/redux`, `src/context`, and `src/hook` responsibilities.
- Ensure API calls route through `src/service` and utilities respect `src/lib` vs `src/util` boundaries.
- Validate type definitions and styling adjustments follow `src/type` and `src/styles` rules.
- Confirm no automated test artefacts are introduced (per Test Artifact Ban principle).
- Đảm bảo toàn bộ nội dung hiển thị với người dùng (copy, tài liệu, thông báo) đều được trình bày bằng tiếng Việt chuẩn.

## Project Structure

### Documentation (this feature)
```
specs/[###-feature]/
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
├── app/         # Next.js App Router tree (routes, layouts, templates)
├── component/   # Reusable UI components shared across routes
├── common/      # Constants, config, enums, static data
├── context/     # Lightweight React contexts and providers
├── hook/        # Custom UI hooks (no Redux duplication)
├── lib/         # Reusable business logic utilities
├── redux/       # Redux store, slices, actions for global state
├── service/     # API service clients (axios/fetch wrappers)
├── type/        # Shared TypeScript types and interfaces
├── util/        # Lightweight generic helper functions
└── styles/      # Global styling, Tailwind extensions

providers.tsx    # Root-level provider composition (Redux, theme, etc.)
```

**Structure Decision**: [Document which directories the feature touches and why it complies with the constitution]

## Phase 0: Outline & Research
1. **Extract unknowns from Technical Context** above:
   - For each NEEDS CLARIFICATION → research task
   - For each dependency → best practices task
   - For each integration → patterns task

2. **Generate and dispatch research agents**:
   ```
   For each unknown in Technical Context:
     Task: "Research {unknown} for {feature context}"
   For each technology choice:
     Task: "Find best practices for {tech} in {domain}"
   ```

3. **Consolidate findings** in `research.md` using format:
   - Decision: [what was chosen]
   - Rationale: [why chosen]
   - Alternatives considered: [what else evaluated]

**Output**: research.md with all NEEDS CLARIFICATION resolved

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

1. **Extract entities from feature spec** → `data-model.md`:
   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable

2. **Generate API contracts** from functional requirements:
   - For each user action → endpoint
   - Use standard REST/GraphQL patterns
   - Output OpenAPI/GraphQL schema to `/contracts/`

3. **Update agent file incrementally** (O(1) operation):
   - Run `.specify/scripts/bash/update-agent-context.sh codex`
     **IMPORTANT**: Execute it exactly as specified above. Do not add or remove any arguments.
   - If exists: Add only NEW tech from current plan
   - Preserve manual additions between markers
   - Update recent changes (keep last 3)
   - Keep under 150 lines for token efficiency
   - Output to repository root

**Output**: data-model.md, /contracts/*, quickstart.md, agent-specific file (no automated tests produced)

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Load `.specify/templates/tasks-template.md` as base
- Generate tasks from Phase 1 design docs (contracts, data model, quickstart)
- Each contract → service implementation + manual validation checklist task
- Each entity → model creation task [P] 
- Each user story → manual validation checklist entry
- Implementation tasks to satisfy functional requirements without automated tests

**Ordering Strategy**:
- Respect constitutional ban on automated tests; no test tasks generated
- Dependency order: Models before services before UI
- Mark [P] for parallel execution (independent files)

**Estimated Output**: 15-20 numbered, ordered tasks in tasks.md (test tasks removed per constitution)

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (execute quickstart.md, manual verification, performance validation without automated tests)

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| [e.g., New shared component in route folder] | [current need] | [why `src/component` insufficient] |
| [e.g., Service logic in hook] | [specific problem] | [why `src/service` placement not viable] |


## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [ ] Phase 0: Research complete (/plan command)
- [ ] Phase 1: Design complete (/plan command)
- [ ] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [ ] Initial Constitution Check: PASS
- [ ] Post-Design Constitution Check: PASS
- [ ] All NEEDS CLARIFICATION resolved
- [ ] Complexity deviations documented

---
*Based on Constitution v1.1.0 - See `/memory/constitution.md`*
