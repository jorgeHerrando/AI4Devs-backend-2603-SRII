# Improvements and technical debt

Prioritized observations from the current `backend/` codebase. Sections are labeled **Observed** (facts) or **Recommendation** (suggested change).

---

## High priority

### 1. Multiple PrismaClient instances

**Observed:** `new PrismaClient()` in `src/index.ts` and in every `src/domain/models/*.ts` file (~12 instances).

**Risk:** Connection pool exhaustion, harder testing, inconsistent lifecycle.

**Recommendation:** Add `src/infrastructure/prisma.ts` (or `src/lib/prisma.ts`) exporting a singleton; import it everywhere. Remove unused `req.prisma` middleware or wire domain code to use it.

---

### 2. No database transaction for candidate creation

**Observed:** `addCandidate` saves `Candidate`, then `Education`, `WorkExperience`, and `Resume` in separate calls (`candidateService.ts`).

**Risk:** Partial records if a later step fails (orphan candidate without education/CV).

**Recommendation:** Wrap in `prisma.$transaction([...])` or use `Candidate.save()` nested `create` in a single call (the model already supports nested creates but the service does not use them).

---

### 3. Inconsistent HTTP layer for candidates

**Observed:**

- `POST /candidates` — handler inline in `candidateRoutes.ts`, calls service directly.
- `GET /candidates/:id` — uses `getCandidateById` controller.
- `addCandidateController` exists but is unused.
- `candidateController.ts` re-exports `addCandidate` from the service.

**Risk:** Divergent response shapes (`res.send` vs `res.json`), duplicate error handling, confusion for new developers.

**Recommendation:** Route both methods through controllers; delete or use `addCandidateController`; unify 201 body format.

---

### 4. Documentation vs code layout

**Observed:** Root [README.md](../README.md) lists `backend/src/infrastructure/` and `backend/src/tests/`; neither exists.

**Recommendation:** Update root README to match [CODE_STRUCTURE.md](./CODE_STRUCTURE.md), or implement the missing folders when refactoring.

---

## Medium priority

### 5. Domain layer coupled to Prisma

**Observed:** `domain/models` import `@prisma/client` and perform I/O.

**Risk:** “Domain” cannot be tested or reused without a database; violates common clean/hexagonal boundaries.

**Recommendation (incremental):**

1. Introduce `infrastructure/repositories/*` with Prisma calls.
2. Keep thin domain types or move Active Record to `infrastructure/models`.
3. Inject repositories into application services.

Full DDD is optional; even a single `candidateRepository.ts` improves clarity.

---

### 6. Widespread `any` types

**Observed:** Constructors, services, and validators use `any`.

**Risk:** Regressions at compile time, drift from `api-spec.yaml`.

**Recommendation:** Define `CreateCandidateDto`, `EducationDto`, etc., or validate with Zod and infer types.

---

### 7. OpenAPI / Swagger not integrated

**Observed:** `api-spec.yaml` exists; `swagger-jsdoc` and `swagger-ui-express` in `package.json`; no mount in `index.ts`.

**Observed:** Phone validation differs between OpenAPI and `validator.ts`.

**Recommendation:** Mount Swagger UI at `/api-docs` from `api-spec.yaml`, or generate spec from code; align validation rules.

---

### 8. No automated tests

**Observed:** `jest.config.js` and `npm test` exist; zero `*.test.ts` files.

**Recommendation:** Start with `validator.ts` unit tests and supertest integration tests for `POST/GET /candidates` against a test DB or Prisma mock.

---

### 9. Request logging middleware order

**Observed:** In `index.ts`, logging middleware is registered **after** `app.use('/candidates', ...)` and `/upload`.

**Risk:** Less useful request logs for main API traffic.

**Recommendation:** Move logging (and consider `morgan`) before route registration.

---

### 10. Global error handler quality

**Observed:** Returns plain text `Something broke!` for all errors; routes handle their own 400/404.

**Recommendation:** Standard JSON error envelope `{ error, code?, details? }`; map known Prisma errors centrally.

---

## Lower priority

### 11. Duplicate persistence strategies on Candidate

**Observed:** `Candidate.save()` can nested-create children; `candidateService` creates children separately.

**Recommendation:** Pick one approach and document it in [ARCHITECTURE.md](./ARCHITECTURE.md).

---

### 12. Property naming mismatch

**Observed:** API uses `educations`, `workExperiences`; `Candidate` constructor defaults `education`, `workExperience` (different keys).

**Risk:** Confusion when constructing `Candidate` from Prisma results vs API payloads.

**Recommendation:** Normalize names in constructor mapping (`data.educations ?? data.education`).

---

### 13. Resume model debug logging

**Observed:** `Resume.create()` contains `console.log(this)`.

**Recommendation:** Remove or use structured logger behind log level.

---

### 14. File upload path

**Observed:** Multer `destination: '../uploads/'` relative to CWD, outside `backend/`.

**Risk:** Path varies depending on how the process is started; not ideal for containers.

**Recommendation:** Use `path.join(__dirname, ...)` or env var `UPLOAD_DIR`; ensure directory exists.

---

### 15. Security hardening (not started)

**Observed:** No auth, rate limits, or request size limits beyond Multer.

**Recommendation:** Add when exposing beyond local dev: API keys/JWT, helmet, stricter CORS per environment.

---

### 16. Unused domain surface

**Observed:** Models for `Company`, `Position`, `Application`, `Interview`, etc., have no HTTP API.

**Recommendation:** Either expose routes incrementally or move unused models to a `planned/` doc until needed—reduces maintenance noise.

---

### 17. Education.ts comment typo

**Observed:** Update branch comment says "experiencia laboral" instead of education.

**Recommendation:** Fix comment when touching the file.

---

### 18. Export `app` without supertest usage

**Observed:** `index.ts` exports `app` but calls `app.listen` at import time.

**Recommendation:** Split `createApp()` from `listen()` to enable integration tests without binding a port.

---

## Suggested refactor roadmap

```mermaid
flowchart LR
    A[1 Singleton Prisma] --> B[2 Transactions on create]
    B --> C[3 Unify routes + controllers]
    C --> D[4 DTOs + validator tests]
    D --> E[5 Repositories optional]
    E --> F[6 Swagger + split listen]
```

| Phase | Effort | Outcome |
|-------|--------|---------|
| 1 | Small | Stable DB connections |
| 2 | Small | Data integrity on create |
| 3 | Small | Predictable HTTP layer |
| 4 | Medium | Type safety + tests |
| 5 | Large | Testable domain boundaries |
| 6 | Medium | Better DX and deployability |

---

## What not to change without need

**Observed strengths** (see [SOLID_AND_DESIGN_PRINCIPLES.md](./SOLID_AND_DESIGN_PRINCIPLES.md)):

- Prisma schema + migrations workflow
- Dedicated `validator.ts`
- Seed idempotency
- Rich `Candidate.findOne` for dashboard-style GET

Refactors should preserve these unless replacing them with equivalent or better mechanisms.
