# Phase 0 Research Summary

## Multi-step form orchestration with React Hook Form
- **Decision**: Use `react-hook-form`'s `FormProvider` with step-specific components that share a single form context while tracking the active step via local state.
- **Rationale**: Maintains a single source of truth for validation and submission while allowing step-level validation gating; avoids duplicating form state across steps.
- **Alternatives Considered**:
  - Separate forms per step with manual data merge → rejected because it complicates validation and requires bespoke data stitching before submission.
  - External wizard libraries → rejected to keep dependencies minimal and ensure styling control.

## Validation approach
- **Decision**: Define a Zod schema for the full payload and integrate it through `@hookform/resolvers/zod` to enforce both personal info and credential validations (including file limits).
- **Rationale**: Zod already exists in the project dependencies, enabling declarative validation and consistent error messages across steps.
- **Alternatives Considered**:
  - Imperative validation inside submit handler → rejected due to higher maintenance cost and inconsistent error messaging.

## File upload handling
- **Decision**: Use a native `<input type="file" multiple>` wrapped in a styled component that supports drag-and-drop affordances without extra libraries; enforce file type and size constraints client-side before accepting files.
- **Rationale**: Keeps bundle size lean, leverages browser capabilities, and allows us to apply the 10-file/10 MB rules directly in the form resolver.
- **Alternatives Considered**:
  - Introducing `react-dropzone` → rejected to avoid a new dependency when native APIs suffice.
  - Uploading immediately to storage → rejected because API contract is not yet defined; queued for future backend integration.

## Mutation and networking strategy
- **Decision**: Invoke the pending backend endpoint through a dedicated `submitTutorApplication` service function and wire the form submission with `useMutation` from React Query.
- **Rationale**: Aligns with existing query client usage, centralises API access, and enables loading/error handling patterns already familiar in the codebase.
- **Alternatives Considered**:
  - Direct axios call inside the component → rejected per constitution (services belong in `src/service`).

## UI theming alignment
- **Decision**: Compose the layout with existing shadcn/ui primitives (Button, Card, Input, Tabs) combined with Tailwind utility patterns from the home page.
- **Rationale**: Delivers consistent styling without raw CSS while leveraging the project's established shadcn component set for quicker assembly.
- **Alternatives Considered**:
  - Authoring bespoke Tailwind/CSS for each element → rejected to honour the "no thuần CSS" request and avoid fragmentation of UI primitives.

## Date handling strategy
- **Decision**: Use `date-fns` for parsing/formatting ISO strings in the form while storing values as ISO8601 strings for API payload consistency.
- **Rationale**: Library already installed, reducing implementation overhead and ensuring consistent formatting.
- **Alternatives Considered**:
  - Manual `Date` object handling → rejected due to locale formatting pitfalls.
