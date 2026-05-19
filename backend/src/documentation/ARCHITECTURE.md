# Backend architecture

This document describes **how this repository is actually structured**, not an ideal target state. Recommendations are listed only in [IMPROVEMENTS.md](./IMPROVEMENTS.md).

## Architectural style

| Aspect | What exists in this repo |
|--------|---------------------------|
| Overall | **Monolithic Express API** with a **partial layered layout** |
| Persistence | **Prisma ORM** + PostgreSQL; schema in `prisma/schema.prisma` |
| Domain modeling | **Active Record–style classes** in `src/domain/models/` (`save()`, static `findOne()`) |
| Application logic | Thin **services** in `src/application/services/` + **validators** |
| HTTP | **Routes** + **controllers** (used inconsistently for candidates) |
| Cross-cutting | Middleware in `src/index.ts` (JSON, CORS, Prisma on `req`, error handler) |

There is **no** dedicated `infrastructure/` layer, **no** repository interfaces, and **no** DTO/type layer separate from `any` payloads.

## Layer diagram

```mermaid
flowchart TB
    subgraph HTTP["HTTP / Express"]
        IDX[index.ts]
        RT[routes/candidateRoutes.ts]
        CTL[presentation/controllers/candidateController.ts]
        UP[fileUploadService upload handler]
    end

    subgraph APP["Application"]
        CS[candidateService.ts]
        VAL[validator.ts]
        FUS[fileUploadService.ts]
    end

    subgraph DOM["Domain models Active Record"]
        C[Candidate]
        E[Education]
        W[WorkExperience]
        R[Resume]
        OTH[Company Position Application Interview ...]
    end

    subgraph DATA["Data"]
        PR[(PostgreSQL)]
        PC[Prisma Client]
    end

    IDX --> RT
    IDX --> UP
    RT --> CS
    RT --> CTL
    CTL --> CS
    UP --> FUS
    CS --> VAL
    CS --> C
    CS --> E
    CS --> W
    CS --> R
    C --> PC
    E --> PC
    W --> PC
    R --> PC
    OTH --> PC
    PC --> PR
```

## Request flows

### POST `/candidates` (create)

```mermaid
sequenceDiagram
    participant Client
    participant Routes as candidateRoutes.ts
    participant Svc as candidateService.addCandidate
    participant Val as validator.ts
    participant Cand as Candidate
    participant Prisma

    Client->>Routes: JSON body
    Routes->>Svc: req.body
    Svc->>Val: validateCandidateData
    Val-->>Svc: ok or throw
    Svc->>Cand: new Candidate + save()
    Cand->>Prisma: candidate.create
    loop educations / workExperiences / cv
        Svc->>Prisma: Education / WorkExperience / Resume.create
    end
    Svc-->>Routes: savedCandidate
    Routes-->>Client: 201 + body
```

**Observed behavior:** The route handler lives **inline** in `candidateRoutes.ts` and calls `addCandidate` from the application service directly. The controller function `addCandidateController` in `candidateController.ts` is **not** used for this route.

### GET `/candidates/:id`

```mermaid
sequenceDiagram
    participant Client
    participant CTL as getCandidateById
    participant Svc as findCandidateById
    participant Cand as Candidate.findOne
    participant Prisma

    Client->>CTL: :id
    CTL->>Svc: parsed id
    Svc->>Cand: findOne(id)
    Cand->>Prisma: findUnique + include relations
    Cand-->>CTL: Candidate | null
    CTL-->>Client: 200 JSON or 404
```

`Candidate.findOne` loads `educations`, `workExperiences`, `resumes`, and `applications` (with nested `position`, `interviews`, `interviewStep`).

### POST `/upload`

Handled entirely in `fileUploadService.ts` via Multer (disk storage under `../uploads/`). Independent of candidate creation; the client typically sends returned `filePath` / `fileType` in the candidate `cv` object.

## Dependency direction

Intended flow (mostly followed for the candidate feature):

```
routes / controllers  →  application (services, validator)  →  domain models  →  Prisma  →  PostgreSQL
```

**Violations / leaks observed:**

1. **Domain → infrastructure:** Every file under `domain/models/` imports `@prisma/client` and instantiates `PrismaClient` locally.
2. **Presentation ↔ application:** `candidateController.ts` re-exports `addCandidate` from the service (`export { addCandidate }`), blurring layer boundaries.
3. **Unused abstraction:** `index.ts` attaches `req.prisma`, but domain models do not use `req.prisma`; they use module-level clients instead.

## Separation of concerns

| Concern | Where it lives | Notes |
|---------|----------------|-------|
| HTTP status codes / JSON shape | Routes + `candidateController.ts` | POST uses `res.send`; GET uses `res.json` |
| Input validation | `application/validator.ts` | Regex + length checks aligned with DB |
| Use-case orchestration | `application/services/candidateService.ts` | Multi-step create without DB transaction |
| Persistence & queries | `domain/models/*.ts` | `save()`, `findOne()`, nested creates on `Candidate` |
| Schema / migrations | `prisma/` | Single source of truth for tables |
| File storage | Multer in `fileUploadService.ts` | Filesystem, not DB BLOB |

## Data model (persistence)

Prisma models in `prisma/schema.prisma` (all implemented as TS classes under `domain/models/`):

```mermaid
erDiagram
    Candidate ||--o{ Education : has
    Candidate ||--o{ WorkExperience : has
    Candidate ||--o{ Resume : has
    Candidate ||--o{ Application : has
    Company ||--o{ Employee : employs
    Company ||--o{ Position : offers
    InterviewFlow ||--o{ InterviewStep : contains
    InterviewType ||--o{ InterviewStep : types
    Position ||--o{ Application : receives
    InterviewStep ||--o{ Application : current_step
    Application ||--o{ Interview : has
    Employee ||--o{ Interview : conducts
    InterviewStep ||--o{ Interview : step
```

**Seed data:** `prisma/seed.ts` creates LTI company, two positions, three candidates, interview flows/steps/types, employees, applications, and interviews—useful for frontend development against realistic relations.

## Configuration and bootstrap

`src/index.ts` responsibilities:

1. Load `dotenv`
2. Create a **singleton** `PrismaClient` (only used for `req.prisma` middleware)
3. `express.json()`, CORS to frontend origin, mount `/candidates`, register `/upload`
4. Global error middleware (500, plain text)
5. Listen on port **3010**

**Middleware order note:** Request logging middleware is registered **after** route mounts, so it does not run for traffic handled by those routes in the usual Express pipeline order.

## API contract vs implementation

- **Documented:** `api-spec.yaml` (OpenAPI 3) for candidate creation.
- **Runtime:** No Swagger UI route; packages `swagger-jsdoc` and `swagger-ui-express` are dependencies but unused in `index.ts`.
- **Validation drift:** OpenAPI phone pattern differs from `validator.ts` (`PHONE_REGEX` expects Spanish mobile format `(6|7|9)\d{8}`).

## What is not architected yet

The following exist as **domain classes + Prisma models** but have **no HTTP module**:

- `Company`, `Employee`, `Position`
- `InterviewFlow`, `InterviewType`, `InterviewStep`
- `Application`, `Interview`

Extending the API should follow the same folders (`routes` → `application` → `domain/models`) unless the team refactors toward repositories first (see IMPROVEMENTS).

## Testing

`jest.config.js` uses `ts-jest` and `node` environment. **No `*.test.ts` or `*.spec.ts` files** are present under `backend/`.

## Comparison to root README

The monorepo [README.md](../README.md) describes `infrastructure/` and `tests/` under `backend/src/`. In the current tree:

- Persistence is **not** isolated under `infrastructure/`; it is embedded in `domain/models/`.
- Tests are **not** implemented despite the Jest script.

Treat this document and [CODE_STRUCTURE.md](./CODE_STRUCTURE.md) as authoritative for the backend layout.
