# User Story 2 — Update candidate interview stage

**Context:** LTI Talent Tracking System backend (Express + Prisma + PostgreSQL). Aligned with `backend/README.md`, `ARCHITECTURE.md`, `SOLID_AND_DESIGN_PRINCIPLES.md`, `CODE_STRUCTURE.md`, `DEVELOPMENT_GUIDE.md`, and `IMPROVEMENTS.md`.

**Related:** [US-01 — Get candidates for a position](./US-01-get-candidates-for-position.md)

**Legend**

| Label | Meaning |
|--------|---------|
| **Confirmed** | Supported by schema, seed data, or existing API patterns |
| **Assumption** | Reasonable product/tech choice not defined in repo; must be validated |
| **Open question** | Requires PM/engineering decision before implementation |

---

## Original requirement (confirmed scope)

**Endpoint:** `PUT /candidates/:id/stage`

Updates the interview stage for a candidate — i.e. modifies `Application.currentInterviewStep` (Prisma field `currentInterviewStep`, FK to `InterviewStep.id`).

**Kanban context:** Supports drag-and-drop of a card from one column to another.

---

## Product goal

Allow recruiters to move a candidate to another stage in the hiring pipeline for a **specific position** without editing the database manually, keeping the Kanban board in sync with `Application` state.

---

## User value

- Drag-and-drop in the UI maps to a single, idempotent-style update API.
- Pipeline state remains authoritative in `Application.currentInterviewStep` for reporting and list endpoints (US-1).

---

## Main user persona

| Persona | Role | Need |
|---------|------|------|
| **Recruiter / TA specialist** | Move candidates between interview stages | Fast stage updates from Kanban |
| **Hiring manager** (secondary) | Correct misplaced candidates | Fix stage without re-entering data |

---

## Functional requirements

### Confirmed

1. **FR-2.1** Expose `PUT /candidates/:id/stage` where `:id` is `Candidate.id`.
2. **FR-2.2** Persist new stage on `Application.currentInterviewStep`.
3. **FR-2.3** Target stage must reference a valid `InterviewStep.id` in the database.

### Confirmed gap (data model)

4. **FR-2.4** Stage is stored on **`Application`**, not on `Candidate`. A candidate may have **multiple** applications (seed: same candidate, two positions). **Therefore the request must identify which application to update** — not inferrable from `candidateId` alone.

### Assumptions (recommended request body)

5. **FR-2.5 (Assumption)** Require `positionId` **or** `applicationId` in the body. Prefer `applicationId` when the UI already has it from US-1 (avoids ambiguity).
6. **FR-2.6 (Assumption)** Require `currentInterviewStep` (new step id) in the body — name aligns with DB field; alias `interviewStepId` acceptable if documented.
7. **FR-2.7 (Assumption)** New step must belong to the same `interviewFlowId` as the position linked to the application (`Position.interviewFlowId`).

### Out of scope

- Creating `Interview` records automatically on stage change.
- Updating `Interview.result` or retroactive scores.
- AuthN/AuthZ.

---

## Acceptance criteria (Given / When / Then)

### Happy path

**AC-2.1 — Move to valid stage**

- **Given** candidate `C` has `application` `A` for position `P` with `currentInterviewStep = step1`.
- **And** `step2` belongs to `P.interviewFlowId`.
- **When** `PUT /candidates/C/stage` with body `{ "applicationId": A, "currentInterviewStep": step2 }` (or `positionId` + step).
- **Then** status is `200` (or `204` — see open questions).
- **And** `Application.currentInterviewStep` is updated to `step2`.
- **And** subsequent `GET /positions/P/candidates` shows the new stage.

**AC-2.2 — Idempotent retry**

- **Given** application already at `step2`.
- **When** the same update is sent again.
- **Then** `200` with unchanged data (or `204`), no error.

### Validation errors

**AC-2.3 — Invalid candidate id**

- **When** `:id` is `abc`.
- **Then** `400` `{ "error": "Invalid ID format" }`.

**AC-2.4 — Candidate not found**

- **When** `:id` does not exist.
- **Then** `404` `{ "error": "Candidate not found" }`.

**AC-2.5 — Missing application context**

- **When** body omits both `applicationId` and `positionId`.
- **Then** `400` `{ "error": "applicationId or positionId is required" }`.

**AC-2.6 — Application not found**

- **When** `applicationId` invalid or does not belong to candidate `:id`.
- **Then** `404` `{ "error": "Application not found" }`.

**AC-2.7 — Invalid target step**

- **When** `currentInterviewStep` is not a valid `InterviewStep.id`.
- **Then** `404` `{ "error": "Interview step not found" }`.

**AC-2.8 — Step not in position flow**

- **Given** step belongs to a different `interviewFlowId` than the position’s flow.
- **When** update is attempted.
- **Then** `422` `{ "error": "Interview step does not belong to this position's hiring flow" }` (or `400` if team avoids 422).

**AC-2.9 — Missing new stage in body**

- **When** `currentInterviewStep` is missing or null.
- **Then** `400` `{ "error": "currentInterviewStep is required" }`.

### Business rule errors (if strict transitions adopted)

**AC-2.10 (Assumption — strict mode)**

- **Given** only forward moves by `orderIndex` are allowed.
- **When** user drags card backwards.
- **Then** `422` with clear message.

**AC-2.11 (Assumption — free mode, default)**

- **When** user drags to any step in the same flow.
- **Then** update succeeds regardless of `orderIndex` direction.

### Server errors

**AC-2.12**

- **Given** DB failure on update.
- **Then** `500` `{ "error": "Internal Server Error" }`.

---

## Expected request parameters

| Parameter | Location | Type | Required | Notes |
|-----------|----------|------|----------|-------|
| `id` | Path | Integer | Yes | `Candidate.id` |

---

## Expected request body

### Option A — Preferred if US-1 returns `applicationId` (assumption)

```json
{
  "applicationId": 4,
  "currentInterviewStep": 2
}
```

### Option B — If UI only knows position + candidate (assumption)

```json
{
  "positionId": 1,
  "currentInterviewStep": 2
}
```

| Field | Type | Required | Validation |
|-------|------|----------|------------|
| `applicationId` | number | One of A/B | Must exist; `application.candidateId === :id` |
| `positionId` | number | One of A/B | Must exist; exactly one application for `(candidateId, positionId)` or defined error if multiple |
| `currentInterviewStep` | number | Yes | Valid `InterviewStep.id`; in position’s flow |

**Open question:** Support optional `notes` update on `Application.notes` in the same call?

---

## Expected response contract

**Assumption:** `200 OK` with updated application summary (helps UI optimistic rollback).

```json
HTTP 200 OK

{
  "applicationId": 4,
  "candidateId": 3,
  "positionId": 1,
  "currentInterviewStep": {
    "id": 2,
    "name": "Technical Interview",
    "orderIndex": 2
  },
  "message": "Stage updated successfully"
}
```

**Alternative (open question):** `204 No Content` with empty body.

### Error bodies (align with existing candidate GET)

| Status | Body example |
|--------|----------------|
| 400 | `{ "error": "Invalid ID format" }` |
| 404 | `{ "error": "Candidate not found" }` |
| 422 | `{ "error": "Interview step does not belong to this position's hiring flow" }` |
| 500 | `{ "error": "Internal Server Error" }` |

---

## Error cases (summary)

| Condition | Status | Suggested `error` message |
|-----------|--------|---------------------------|
| Invalid `:id` | 400 | `Invalid ID format` |
| Missing body fields | 400 | Specific field message |
| Candidate not found | 404 | `Candidate not found` |
| Application not found / mismatch | 404 | `Application not found` |
| Interview step not found | 404 | `Interview step not found` |
| Step wrong flow | 422 | `Interview step does not belong to this position's hiring flow` |
| Disallowed transition (if strict) | 422 | `Stage transition not allowed` |
| DB error | 500 | `Internal Server Error` |

---

## Validation rules

| Rule | Layer | Confirmed / assumption |
|------|--------|-------------------------|
| Path `id` positive integer | Controller | Confirmed pattern |
| `currentInterviewStep` required, integer | Validator (new `stageValidator.ts` or extend `validator.ts`) | Assumption |
| Application belongs to candidate | Service | Confirmed necessity |
| Step exists | Service / Prisma | Confirmed |
| Step.interviewFlowId === Position.interviewFlowId | Service | Assumed BR |
| No extra fields rejected vs. ignored | Team choice | Open question |

Reuse validation style from `application/validator.ts` (throw `Error` with message → map to 400 in controller).

---

## Business rules — stage transitions

### Confirmed

- **BR-2.1** Only `Application.currentInterviewStep` is updated; `Interview` rows are unchanged.
- **BR-2.2** `InterviewStep` is scoped to an `InterviewFlow`; `Position.interviewFlowId` links the position to that flow.

### Assumptions (pick one mode for MVP)

| Mode | Rule | Kanban UX |
|------|------|-----------|
| **Free (recommended for MVP)** | Any step in the position’s flow is allowed | Full drag-and-drop freedom |
| **Forward-only** | New `orderIndex` must be > current | Blocks backward drag unless admin override |
| **Adjacent-only** | New `orderIndex` ∈ {current-1, current+1} | Column-by-column moves only |

**Confirmed gap:** No transition table or workflow engine in schema — rules are **application-level**, not DB-enforced.

**Seed note:** Duplicate `orderIndex` values may make “forward-only” ambiguous; fix seed or use step `id` ordering, not `orderIndex` alone.

---

## Kanban drag-and-drop considerations

| Topic | Guidance |
|-------|----------|
| **Card identity** | Use `applicationId` from US-1, not only `candidateId`, when calling PUT |
| **Optimistic UI** | On drop, call PUT; on `4xx`, revert card to source column and show `error` message |
| **Column mapping** | Target column id = `InterviewStep.id` = request `currentInterviewStep` |
| **Cross-position drag** | Invalid — same board is per `positionId`; do not call this endpoint |
| **Concurrent updates** | Last write wins (no versioning in schema); **open question** for ETag/`updatedAt` |
| **Loading** | Disable drag while request in flight |
| **Empty column drop** | Allowed if BR-2 free mode; step must still exist in flow |

---

## Technical notes (existing architecture)

| Layer | Suggested artifacts |
|-------|---------------------|
| Route | `src/routes/candidateRoutes.ts` — add `router.put('/:id/stage', updateCandidateStage)` |
| Controller | `candidateController.ts` — `updateCandidateStage` |
| Service | `candidateService.ts` or `applicationService.ts` — `updateApplicationStage(...)` |
| Domain | `Application.save()` already updates `currentInterviewStep`; load via `Application.findOne`, mutate, `save()` **or** Prisma `update` in service |

**Confirmed pattern to mirror:** `getCandidateById` — parse id in controller, orchestrate in service, map errors to 400/404/500.

**Avoid:** Re-exporting service functions from controller (existing smell in `candidateController.ts`).

**Transaction:** Single-row update — transaction optional; no multi-entity requirement unless also writing `Interview`.

**Improvements alignment:** Prefer controller → service; add validator module; add Jest tests for transition rules.

**Prisma update (conceptual):**

```
application.update({
  where: { id: applicationId },
  data: { currentInterviewStep: newStepId }
})
```

Validate ownership before update.

**Route ordering:** Register `PUT /:id/stage` so it does not conflict with other `/:id` handlers on the candidate router.

---

## Data model considerations

```mermaid
erDiagram
    Position ||--o{ Application : receives
    Candidate ||--o{ Application : submits
    Application }o--|| InterviewStep : currentInterviewStep
    Application ||--o{ Interview : has
```

| Table | Field updated |
|-------|----------------|
| `Application` | `currentInterviewStep` → `InterviewStep.id` |

**Not updated:** `Interview`, `Candidate`, `Position`.

**Relationship check:**

```
Application.positionId → Position.interviewFlowId
InterviewStep.interviewFlowId must equal Position.interviewFlowId
```

---

## Testing scenarios

| # | Scenario | Expected |
|---|----------|----------|
| T1 | Move `application4` from step1 → step2 (seed) | `200`; GET list shows new step |
| T2 | Invalid `currentInterviewStep` id | `404` |
| T3 | Step from `interviewFlow2` on `position1` (flow1) | `422` |
| T4 | Wrong `applicationId` for candidate | `404` |
| T5 | Missing `applicationId`/`positionId` | `400` |
| T6 | Candidate id `abc` | `400` |
| T7 | Unknown candidate | `404` |
| T8 | Idempotent repeat update | `200`, stable state |
| T9 | Unit tests for flow-validation pure function | No DB |
| T10 | Strict transition mode (if adopted) | Backward move → `422` |

---

## Open questions

1. **Path vs. resource:** Keep `PUT /candidates/:id/stage` or use `PUT /applications/:applicationId/stage` (more RESTful)?
2. **Body:** `applicationId` vs. `positionId` vs. both required?
3. **Response:** `200` + body vs. `204`?
4. **Transition policy:** Free, forward-only, or adjacent-only?
5. Update `Application.notes` on stage change?
6. Audit log / history table for stage changes?
7. Auto-create placeholder `Interview` when entering a stage?
8. Conflict handling if two recruiters move the same card?
9. Should PUT accept `currentInterviewStep` by **name** for human-friendly APIs?
10. Align error JSON with `message` (POST candidates) vs. `error` (GET candidate) — standardize?

---

## Cross-story dependencies

| Dependency | Detail |
|------------|--------|
| US-1 → US-2 | US-1 should return `applicationId` (recommended) so US-2 updates the correct row |
| Shared validation | Interview step must belong to position’s `interviewFlowId` in both read and write |
| Mount order | Register routes in `index.ts`; define `/:id/stage` before conflicting generic handlers if needed |
| Documentation | Update `api-spec.yaml` after contracts are approved |
| Auth | None today; both stories exposed on same CORS origin |

---

## Summary for engineering

| Item | Value |
|------|--------|
| Endpoint | `PUT /candidates/:id/stage` |
| Status in repo | **Not implemented** |
| Primary persistence | Update `Application.currentInterviewStep` |
