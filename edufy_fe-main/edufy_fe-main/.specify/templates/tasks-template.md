# Tasks: [FEATURE NAME]

**Input**: Design documents from `/specs/[###-feature-name]/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/

## Execution Flow (main)
```
1. Load plan.md from feature directory
   → If not found: ERROR "No implementation plan found"
2. Load optional design documents:
   → data-model.md: Extract entities → type/interface tasks
   → contracts/: Each file → service implementation + manual validation task
   → research.md: Extract decisions → setup/support tasks
3. Generate tasks by category:
   → Setup: route directories, providers, configuration
   → Core: UI components, hooks, services
   → Integration: wiring, manual validation checklists
   → Polish: accessibility, performance, documentation
4. Apply task rules:
   → Different files = mark [P] for parallel
   → Same file = sequential (no [P])
   → Automated tests are prohibited; do not create test tasks
5. Number tasks sequentially (T001, T002...)
6. Generate dependency graph
7. Create parallel execution examples
8. Validate task completeness:
   → Each new service has a manual validation task or quickstart step
   → Each entity has a corresponding type/interface update
   → Each route/component includes a manual verification checklist entry
9. Return: SUCCESS (tasks ready for execution)
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
- Routes live in `src/app/<segment>/page.tsx`
- Shared components live in `src/component/`
- Custom hooks live in `src/hook/`
- Context providers live in `src/context/`
- Global state lives in `src/redux/`
- Services live in `src/service/`
- Shared types live in `src/type/`
- Utilities live in `src/util/` or `src/lib/` per complexity
- Providers compose in `providers.tsx`

## Phase 3.1: Setup
- [ ] T001 Confirm or create target route directory under `src/app/[feature]`
- [ ] T002 Update shared constants or enums in `src/common` if required
- [ ] T003 [P] Extend `providers.tsx` only if new global provider is justified

## Phase 3.2: Core Implementation (no automated tests allowed)
- [ ] T004 [P] Implement shared component in `src/component/[component]/index.tsx`
- [ ] T005 Implement route UI in `src/app/[feature]/page.tsx`
- [ ] T006 [P] Implement supporting hook in `src/hook/[hook].ts`
- [ ] T007 Implement service function in `src/service/[service].ts`
- [ ] T008 Update shared types in `src/type/[types].ts`
- [ ] T009 Apply global styles or tokens in `src/styles/[file].(css|ts)` if needed

## Phase 3.3: Integration & Manual Validation
- [ ] T010 Connect hook/component to service and state management
- [ ] T011 Update routing metadata (`layout.tsx`, `metadata.ts`) if required
- [ ] T012 Draft manual validation checklist in `specs/[###-feature-name]/quickstart.md`
- [ ] T013 Record known limitations or follow-up actions in `research.md`

## Phase 3.4: Polish
- [ ] T014 [P] Accessibility and interaction checks (ARIA, focus states)
- [ ] T015 Performance validation (bundle impact, memoization)
- [ ] T016 [P] Update documentation or Storybook entry
- [ ] T017 Confirm manual validation completed and documented
- [ ] T018 Cleanup: remove dead code, ensure lint passes

## Dependencies
- Setup (T001-T003) before core implementation
- Services/types before integration wiring
- Integration before polish tasks

## Parallel Example
```
# After setup tasks, run parallel core items touching different files:
Task: "Implement shared component in src/component/[component]/index.tsx"
Task: "Implement supporting hook in src/hook/[hook].ts"
Task: "Apply global styles or tokens in src/styles/[file].css"
```

## Notes
- [P] tasks = different files, no dependencies
- Automated tests remain forbidden; rely on manual validation checklists
- Commit after each task
- Avoid vague tasks or same-file conflicts
- Kiểm tra lại mọi nội dung chữ viết mới để bảo đảm 100% tiếng Việt trước khi hoàn tất task

## Task Generation Rules
*Applied during main() execution*

1. **From Contracts**:
   - Each contract file → service implementation task + manual validation step
   
2. **From Data Model**:
   - Each entity → type/interface update task [P]
   - Relationships → integration wiring adjustments
   
3. **From User Stories**:
   - Each story → route/page or component task with manual validation checklist

4. **Ordering**:
   - Setup → Core Implementation → Integration → Polish
   - Dependencies block parallel execution when touching same file

## Validation Checklist
*GATE: Checked by main() before returning*

- [ ] All services have matching manual validation tasks and consumers
- [ ] No automated test files are referenced
- [ ] Parallel tasks touch distinct files
- [ ] Directory placement respects the constitution
- [ ] Each task specifies exact file path
- [ ] Tasks cover types, styles, providers when impacted
