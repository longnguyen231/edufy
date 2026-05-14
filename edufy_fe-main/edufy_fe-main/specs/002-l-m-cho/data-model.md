# Data Model – Tutor Application Intake

## Entities

### TutorApplication
- **Fields**
  - `id` (string, UUID) – assigned by backend upon persistence (not provided by form)
  - `code` (string, max 100 chars) – credential or certificate code, required
  - `certName` (string, max 100 chars) – name of certification, required
  - `validFrom` (ISO 8601 date string) – certificate start validity, required
  - `validTo` (ISO 8601 date string) – certificate end validity, required; must be ≥ `validFrom`
  - `firstName` (string) – required, trimmed, max 100 chars
  - `lastName` (string) – required, trimmed, max 100 chars
  - `dateOfBirth` (ISO 8601 date string) – required, applicant must be ≥ 18 years old at submission time
  - `phoneNumber` (string) – required, E.164 or local Vietnam format, normalised
  - `address` (string) – required, max 255 chars
  - `gender` (enum: `male`, `female`, `other`, `prefer_not_to_say`) – required
  - `proofAssets` (array<ProofAsset>, min 1, max 10) – required collection of uploaded files
  - `submittedAt` (ISO 8601 date string) – server generated timestamp
  - `status` (enum: `pending_review`, `accepted`, `rejected`) – default `pending_review`

- **Relationships**
  - Aggregates multiple `ProofAsset` records (1..10)

### ProofAsset
- **Fields**
  - `id` (string, UUID) – assigned by backend
  - `fileName` (string) – original filename, stored for reviewer context
  - `mimeType` (enum: `image/jpeg`, `image/png`, `application/pdf`) – validated client-side
  - `sizeBytes` (number) – must be ≤ 10 * 1024 * 1024
  - `storageUrl` (string) – backend generated location; not available client-side at submission
  - `uploadedAt` (ISO 8601 date string) – timestamp set by backend

- **Constraints**
  - Files exceeding size/type limits are rejected client-side before submission.

## Derived/Validation Rules
- `validTo` must not precede `validFrom`.
- Applicant age calculated from `dateOfBirth` must be ≥ 18.
- Phone number string must contain only digits and `+`, with 8–15 digits total after sanitisation.
- Proof asset list length must be within [1, 10].
- Duplicate filenames are allowed but should be displayed distinctly; backend deduplication TBD.

## State Transitions (Server-side Lifecycle)
1. `pending_review` (default upon submission)
2. `accepted` (set by reviewer after evaluation)
3. `rejected` (set by reviewer if requirements not met)

Transition rules occur after backend processing; frontend only creates `pending_review` submissions.
