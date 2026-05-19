# User Story 1 — Get candidates for a position

**Context:** LTI Talent Tracking System backend (Express + Prisma + PostgreSQL). Aligned with `backend/README.md`, `ARCHITECTURE.md`, `SOLID_AND_DESIGN_PRINCIPLES.md`, `CODE_STRUCTURE.md`, `DEVELOPMENT_GUIDE.md`, and `IMPROVEMENTS.md`.

**Legend**

| Label | Meaning |
|--------|---------|
| **Confirmed** | Supported by schema, seed data, or existing API patterns |
| **Assumption** | Reasonable product/tech choice not defined in repo; must be validated |
| **Open question** | Requires PM/engineering decision before implementation |

---

## Original requirement (confirmed scope)

**Endpoint:** `GET /positions/:id/candidates`

Returns all candidates **in process** for a given position — i.e. all rows in `Application` where `positionId` matches the path parameter.

**Minimum fields (from stakeholder):**

| Display need | Source (confirmed) |
|--------------|-------------------|
| Candidate full name | `Candidate.firstName` + `Candidate.lastName` |
| Current interview step | `Application.currentInterviewStep` → FK to `InterviewStep.id` |
| Average score | Derived from `Interview.score` linked to the application |

---

## Product goal

**Confirmed intent:** Enable a Kanban board per job opening so recruiters and hiring managers see who is in the pipeline for that position and at which interview stage.

**Assumption:** “In process” means every existing `Application` for the position, regardless of `Position.status` or `isVisible`, unless product later excludes closed/archived positions.

---

## User value

- Single API call to populate all Kanban columns for one position.
- Recruiters scan stage and average interview score without opening each candidate profile.
- Reduces manual joins across `Application`, `Candidate`, and `Interview` in the UI.

---

## Main user persona

| Persona | Role | Need |
|---------|------|------|
| **Recruiter / TA specialist** | Day-to-day pipeline management | See all applicants for a role grouped by stage |
| **Hiring manager** (secondary) | Review progress | Quick view of volume and scores per stage |

**Open question:** Will interviewers (`Employee`) use this endpoint, or only internal TA users?

---

## Functional requirements

### Confirmed

1. **FR-1.1** Expose `GET /positions/:id/candidates` on the backend (port `3010`, CORS from `http://localhost:3000` per `src/index.ts`).
2. **FR-1.2** `:id` is the `Position.id` (integer).
3. **FR-1.3** Return one list item per `Application` with `positionId = :id` (not one row per candidate globally).
4. **FR-1.4** Each item includes candidate full name from `Candidate`.
5. **FR-1.5** Each item includes current stage from `Application.currentInterviewStep`.
6. **FR-1.6** Each item includes average score computed from interviews associated with **that application** (see business rules).

### Recommended (not in original; align with Kanban)

7. **FR-1.7 (Assumption)** Include `applicationId`, `candidateId`, and human-readable step metadata (`InterviewStep.name`, `orderIndex`) so the frontend does not need a second call per card.
8. **FR-1.8 (Assumption)** Use **camelCase** JSON property names to match existing `GET /candidates/:id` Prisma-shaped responses.

### Out of scope (unless added later)

- Authentication / authorization (none in codebase today).
- Pagination, filtering, search.
- Creating or mutating applications.
- Returning full candidate profile (education, CV, etc.) — use existing `GET /candidates/:id`.

---

## Acceptance criteria (Given / When / Then)

### Happy path

**AC-1.1 — Applications with interviews**

- **Given** position `P` exists and has applications with candidates and interviews (seed: position “Software Engineer”, `application1`, `application3`, `application4`).
- **When** the client calls `GET /positions/P/candidates`.
- **Then** the response status is `200`.
- **And** the body is a JSON array with one object per application for `P`.
- **And** each object includes full name, `currentInterviewStep` (or equivalent), and `averageScore` per agreed formula.

**AC-1.2 — Average score**

- **Given** `application1` has interviews with scores `5` (and only those with scores count — see business rules).
- **When** `GET /positions/{position1.id}/candidates` is called.
- **Then** the item for `application1` shows `averageScore` consistent with the defined calculation (e.g. `5` if one scored interview).

**AC-1.3 — Step from application, not interview**

- **Given** `application4` has `currentInterviewStep = interviewStep1` (“Initial Screening”) in seed.
- **When** the list is fetched for that position.
- **Then** that application’s current stage reflects `Application.currentInterviewStep`, not the latest `Interview.interviewStepId`.

### Empty state

**AC-1.4 — No applicants**

- **Given** position `P` exists and has zero `Application` rows.
- **When** `GET /positions/P/candidates` is called.
- **Then** status is `200`.
- **And** the body is `[]` (empty array), not `404`.

### Errors

**AC-1.5 — Invalid position id**

- **Given** `:id` is not a positive integer (e.g. `abc`, `0`).
- **When** the request is processed.
- **Then** status is `400` with a JSON error object (align with `getCandidateById`: `{ "error": "Invalid ID format" }`).

**AC-1.6 — Unknown position**

- **Given** no `Position` with `id = :id`.
- **When** the request is processed.
- **Then** status is `404` with `{ "error": "Position not found" }` (wording may match team convention).

**AC-1.7 — Server failure**

- **Given** the database is unavailable.
- **When** the request is processed.
- **Then** status is `500` with `{ "error": "Internal Server Error" }` (consistent with `getCandidateById`).

### Data edge cases

**AC-1.8 — Interviews without score**

- **Given** an application has interviews but all `score` values are `null`.
- **When** the list is fetched.
- **Then** `averageScore` is `null` (or omitted — see open questions), not `0`, unless product defines otherwise.

**AC-1.9 — Same candidate, multiple applications (different positions)**

- **Given** candidate John has applications on two positions (seed: `application1` and `application2`).
- **When** `GET /positions/{position1.id}/candidates` is called.
- **Then** only applications for `position1` appear (not `application2`).

**AC-1.10 (Open question) — Same candidate twice on same position**

- **Given** duplicate `Application` rows for same `(positionId, candidateId)` if allowed by DB.
- **When** the list is fetched.
- **Then** behavior is defined (both returned vs. error vs. dedupe).

---

## Expected request parameters

| Parameter | Location | Type | Required | Notes |
|-----------|----------|------|----------|-------|
| `id` | Path (`:id`) | Integer | Yes | `Position.id` |

**Confirmed:** No query parameters in original story.

**Assumption (optional later):** `?includeEmptyStages=true` to return stage column metadata — not required for MVP.

---

## Expected response contract

**Assumption:** Flat array (frontend groups into Kanban columns). Alternative: pre-grouped by `currentInterviewStep` — open question.

### Confirmed minimum (per application)

| Field | Type | Source |
|-------|------|--------|
| Full name | string | `firstName` + `lastName` |
| Current step id | number | `Application.currentInterviewStep` |
| Average score | number \| null | Aggregated from `Interview.score` |

### Recommended response shape (for implementation)

```json
HTTP 200 OK

[
  {
    "applicationId": 1,
    "candidateId": 1,
    "fullName": "John Doe",
    "currentInterviewStep": {
      "id": 2,
      "name": "Technical Interview",
      "orderIndex": 2
    },
    "averageScore": 5,
    "applicationDate": "2024-05-28T12:00:00.000Z"
  }
]
```

| Field | Required | Notes |
|-------|----------|-------|
| `applicationId` | Assumption | Stable key for drag-and-drop updates (US-2) |
| `candidateId` | Assumption | Links to `GET /candidates/:id` |
| `fullName` | Confirmed | Single string: `` `${firstName} ${lastName}`.trim() `` |
| `currentInterviewStep.id` | Confirmed | Same as DB `currentInterviewStep` |
| `currentInterviewStep.name` | Assumption | From `InterviewStep` join |
| `currentInterviewStep.orderIndex` | Assumption | Kanban column ordering |
| `averageScore` | Confirmed | See business rules |
| `applicationDate` | Assumption | Useful for sorting cards |

### Error bodies (align with existing candidate GET)

| Status | Body example |
|--------|----------------|
| 400 | `{ "error": "Invalid ID format" }` |
| 404 | `{ "error": "Position not found" }` |
| 500 | `{ "error": "Internal Server Error" }` |

---

## Empty-state behavior

| Scenario | HTTP | Body | UI guidance |
|----------|------|------|-------------|
| Position exists, no applications | `200` | `[]` | Show empty Kanban: “No candidates in process for this position.” |
| Position does not exist | `404` | Error object | Show position error, not empty board |
| Invalid id | `400` | Error object | Do not call board render |

**Assumption:** Empty Kanban **columns** (stages with zero candidates) are built client-side from `InterviewStep` list for the position’s `interviewFlowId`, unless a follow-up endpoint returns stage definitions.

---

## Error cases (summary)

| Condition | Status | Message (suggested) |
|-----------|--------|---------------------|
| Non-numeric or non-positive `:id` | 400 | `Invalid ID format` |
| Position not found | 404 | `Position not found` |
| DB / unhandled exception | 500 | `Internal Server Error` |

No `401`/`403` until auth exists.

---

## Sorting / grouping recommendations (Kanban UI)

**Grouping (confirmed need):** Primary group key = `currentInterviewStep.id` (column = stage).

**Column order (assumption):** Sort columns by `InterviewStep.orderIndex` ascending for the position’s `interviewFlowId` (`Position.interviewFlowId` in schema).

**Card order within column (assumption):**

1. `averageScore` descending (nulls last).
2. `applicationDate` ascending (FIFO).
3. `fullName` ascending (tie-break).

**Note (confirmed data quirk):** Seed gives two steps with `orderIndex: 2` (“Technical Interview” and “Manager Interview”). Backend should not collapse columns; product may fix seed or accept duplicate order indices.

---

## Business rules

### Confirmed

- **BR-1.1** Result set = `Application` where `application.positionId = :id`.
- **BR-1.2** Current stage = `Application.currentInterviewStep` (FK to `InterviewStep`), not inferred from latest `Interview`.
- **BR-1.3** Interviews belong to an application via `Interview.applicationId`.
- **BR-1.4** `Interview.score` is optional (`Int?` in Prisma).

### Assumptions (must confirm)

- **BR-1.5** Average score scope: only interviews where `applicationId` matches the application **and** `score IS NOT NULL`.
- **BR-1.6** “Completed interviews” = interviews with non-null `score` (schema has no `status` / `completedAt`). *Alternative:* `result IS NOT NULL` or `result = 'Passed'` — conflicts with partial data in seed.
- **BR-1.7** Average formula: arithmetic mean, rounded to **one decimal** (or integer if product prefers whole numbers).
- **BR-1.8** If no qualifying interviews, `averageScore` is `null` (not `0`).
- **BR-1.9** Include all applications for the position; no filter on `Position.status` (`Draft`, `Open`, etc.).

---

## Technical notes (existing architecture)

**Confirmed — follow established patterns:**

| Layer | Suggested artifacts |
|-------|---------------------|
| Route | `src/routes/positionRoutes.ts` → mount `app.use('/positions', positionRoutes)` in `index.ts` |
| Controller | `src/presentation/controllers/positionController.ts` |
| Service | `src/application/services/positionService.ts` (or `applicationService.ts`) |
| Persistence | Prisma via new static/query methods on `Application` / `Position`, or inline Prisma in service (matches Active Record style today) |
| Validation | Path param parsing in controller (mirror `getCandidateById`) |

**Confirmed — no existing endpoint:** `Position`, `Application` domain classes exist (`Application.save`, `Application.findOne`) but no list-by-position query; **new query required**.

**Recommended (from IMPROVEMENTS.md, not blocking):**

- Use a shared Prisma singleton instead of another `new PrismaClient()` in a new model file.
- Route handler should call **controller → service**, not inline logic in routes (unlike current `POST /candidates`).
- Extend `api-spec.yaml` when contract is finalized.

**Reference query (conceptual):**

```
Application.findMany({
  where: { positionId },
  include: {
    candidate: { select: { id, firstName, lastName } },
    interviewStep: { select: { id, name, orderIndex } },
    interviews: { select: { score } }
  }
})
```

Aggregate `averageScore` in the **application service** layer, not in the controller.

---

## Data model considerations

```mermaid
erDiagram
    Position ||--o{ Application : receives
    Candidate ||--o{ Application : submits
    Application }o--|| InterviewStep : currentInterviewStep
    Application ||--o{ Interview : has
```

| Entity | Relevant fields |
|--------|-----------------|
| `Position` | `id`, `interviewFlowId`, `title`, `status` |
| `Application` | `id`, `positionId`, `candidateId`, `currentInterviewStep`, `applicationDate` |
| `Candidate` | `firstName`, `lastName` |
| `InterviewStep` | `id`, `name`, `orderIndex`, `interviewFlowId` |
| `Interview` | `applicationId`, `score`, `interviewStepId`, `result` |

**Confirmed:** One candidate can have multiple applications (different positions) — seed: John Doe on two positions.

**Open question:** Unique constraint on `(positionId, candidateId)` — not in current schema.

---

## Testing scenarios

| # | Scenario | Expected |
|---|----------|----------|
| T1 | Seed position 1 (`Software Engineer`) | ≥3 applications; names and stages match seed |
| T2 | Position with no applications | `200`, `[]` |
| T3 | `GET /positions/99999/candidates` | `404` |
| T4 | `GET /positions/foo/candidates` | `400` |
| T5 | Application with interviews scores 4 and 5 | `averageScore` = 4.5 (if BR-1.7 one decimal) |
| T6 | Application with interviews, all `score: null` | `averageScore: null` |
| T7 | Interviews on another application same candidate | Scores do not affect this application’s average |
| T8 | Jest unit test for pure average function | No DB required |
| T9 | Integration test with seeded DB | Optional; Jest configured, no tests exist yet |

---

## Open questions

1. Does “completed interviews” mean `score != null`, `result != null`, or both?
2. Should `averageScore` be `null` or `0` when there are no scored interviews?
3. Flat array vs. pre-grouped `{ stages: [{ step, candidates }] }`?
4. Return only applications, or also **all** `InterviewStep` definitions for empty columns?
5. Filter by `Position.status` / `isVisible`?
6. Allow duplicate applications per candidate per position?
7. Rounding rules for `averageScore`?
8. Include extra card fields (`email`, `phone`, `notes`, last interview date)?

---

## Cross-story dependencies

| Dependency | Detail |
|------------|--------|
| US-2 | US-1 should return `applicationId` (recommended) so US-2 updates the correct row |
| Shared validation | Interview step must belong to position’s `interviewFlowId` in both read and write |
| Documentation | Update `api-spec.yaml` after contracts are approved |

---

## Summary for engineering

| Item | Value |
|------|--------|
| Endpoint | `GET /positions/:id/candidates` |
| Status in repo | **Not implemented** |
| Primary persistence | Read `Application` + joins |
