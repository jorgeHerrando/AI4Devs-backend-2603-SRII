# Code structure

File-level map of the `backend/` package. Paths are relative to `backend/`.

## Source tree

```
src/
├── index.ts
├── routes/
│   └── candidateRoutes.ts
├── presentation/
│   └── controllers/
│       └── candidateController.ts
├── application/
│   ├── validator.ts
│   └── services/
│       ├── candidateService.ts
│       └── fileUploadService.ts
└── domain/
    └── models/
        ├── Candidate.ts
        ├── Education.ts
        ├── WorkExperience.ts
        ├── Resume.ts
        ├── Application.ts
        ├── Company.ts
        ├── Employee.ts
        ├── Position.ts
        ├── Interview.ts
        ├── InterviewFlow.ts
        ├── InterviewStep.ts
        └── InterviewType.ts
```

## Entry point: `src/index.ts`

| Responsibility | Detail |
|----------------|--------|
| Express app | Exports `app` (usable for tests if added later) |
| Prisma | `new PrismaClient()` + middleware `req.prisma = prisma` |
| Routes | `app.use('/candidates', candidateRoutes)` |
| Upload | `app.post('/upload', uploadFile)` |
| CORS | Origin `http://localhost:3000`, `credentials: true` |
| Errors | 4-arg middleware → 500 `'Something broke!'` |

## Routes: `src/routes/candidateRoutes.ts`

| Export | Behavior |
|--------|----------|
| `Router` default | Mounted at `/candidates` |

| Method | Path | Handler |
|--------|------|---------|
| `POST` | `/` | **Inline** `async` handler → `addCandidate(req.body)` from **service** (not controller) |
| `GET` | `/:id` | `getCandidateById` from controller |

Error mapping for POST: `Error` → 400 with `{ message }`; other → 500.

## Presentation: `src/presentation/controllers/candidateController.ts`

| Export | Used by | Role |
|--------|---------|------|
| `addCandidateController` | **Nothing** (dead code path) | Would return 201 + `{ message, data }` |
| `getCandidateById` | `candidateRoutes.ts` | Parse `id`, 400/404/500, `res.json(candidate)` |
| `addCandidate` (re-export) | Re-exported from service | Confusing cross-layer export |

## Application layer

### `application/validator.ts`

Exported: `validateCandidateData(data: any)`.

| Function | Validates |
|----------|-----------|
| `validateName` | 2–100 chars, letters (incl. Spanish accents) |
| `validateEmail` | Email regex |
| `validatePhone` | Optional; Spanish mobile `(6\|7\|9)\d{8}` |
| `validateAddress` | Max 100 chars |
| `validateEducation` | institution, title, dates `YYYY-MM-DD` |
| `validateExperience` | company, position, description ≤200, dates |
| `validateCV` | object with `filePath`, `fileType` strings |

If `data.id` is present, validation is **skipped** (edit path placeholder).

### `application/services/candidateService.ts`

| Export | Description |
|--------|-------------|
| `addCandidate(candidateData: any)` | Validate → `Candidate.save()` → loop `educations`, `workExperiences`, optional `cv` → map Prisma `P2002` to email conflict message |
| `findCandidateById(id: number)` | Delegates to `Candidate.findOne(id)` |

**Payload field names (API):** `educations`, `workExperiences`, `cv` (see service).  
**Candidate constructor defaults:** `education`, `workExperience`, `resumes` (internal arrays)—service uses API names when creating children.

### `application/services/fileUploadService.ts`

| Export | Description |
|--------|-------------|
| `uploadFile` | Multer single `file`; PDF/DOCX; 10MB; disk `../uploads/`; responds `{ filePath, fileType }` |

## Domain models (`src/domain/models/`)

Shared pattern across entities:

```typescript
const prisma = new PrismaClient();

export class Entity {
  constructor(data: any) { /* assign fields */ }
  async save() { /* prisma.create or update */ }
  static async findOne(id: number): Promise<Entity | null> { /* prisma.findUnique */ }
}
```

### Active Record details by class

| Class | File | `save()` | `findOne()` | Notes |
|-------|------|----------|-------------|-------|
| `Candidate` | `Candidate.ts` | create/update with optional nested `create` for children | Yes, rich `include` for GET | Own `PrismaClient`; maps Prisma connection errors to Spanish messages |
| `Education` | `Education.ts` | create/update | No | Comment typo: says "experiencia laboral" on update branch |
| `WorkExperience` | `WorkExperience.ts` | create/update | No | |
| `Resume` | `Resume.ts` | `create()` only via `save()` | No | Update explicitly rejected; `console.log` in `create()` |
| `Application` | `Application.ts` | create/update | Yes | |
| `Company` | `Company.ts` | create/update | Yes | |
| `Employee` | `Employee.ts` | create/update | Yes | |
| `Position` | `Position.ts` | create/update | Yes | Defaults `status: 'Draft'`, `isVisible: false` |
| `Interview` | `Interview.ts` | create/update | Yes | |
| `InterviewFlow` | `InterviewFlow.ts` | create/update | Yes | |
| `InterviewStep` | `InterviewStep.ts` | create/update | Yes | |
| `InterviewType` | `InterviewType.ts` | create/update | Yes | |

`Candidate.save()` can persist nested `educations`, `workExperiences`, `resumes`, `applications` in one Prisma call, but **`candidateService.addCandidate` does not use that** for children—it saves the parent first, then inserts children in separate calls.

## Prisma (`prisma/`)

| File | Role |
|------|------|
| `schema.prisma` | Models, relations, `DATABASE_URL`, generator `binaryTargets` includes `debian-openssl-3.0.x` |
| `migrations/*` | Historical SQL migrations |
| `seed.ts` | Idempotent skip if company `LTI` exists; full demo graph |

## Root-level backend files

| File | Role |
|------|------|
| `api-spec.yaml` | OpenAPI contract for candidates (documentation only today) |
| `package.json` | Scripts and dependencies |
| `tsconfig.json` | `strict: true`, `outDir: dist`, `include: src/**/*.ts` |
| `jest.config.js` | Jest + ts-jest preset |
| `.eslintrc.js` / `.prettierrc` | Lint/format config |

## Naming conventions (observed)

| Area | Convention |
|------|------------|
| Folders | lowercase, singular role names (`domain`, `application`, `presentation`) |
| Files | camelCase for services/controllers/routes; PascalCase class name = file name for models |
| Classes | PascalCase entity names matching Prisma models |
| Functions | camelCase (`addCandidate`, `validateCandidateData`) |
| Routes | plural resource `candidateRoutes`, mount `/candidates` |
| DB / Prisma | PascalCase models, camelCase fields; plural relation names (`educations`, `workExperiences`) |

## Type usage

- Widespread `any` in constructors, `save()` data objects, and service signatures.
- No shared `types/` or DTO interfaces.
- `strict` TypeScript is enabled but domain boundaries are not typed.

## Dependency graph (candidate feature only)

```
candidateRoutes.ts
  ├─► candidateService.ts (POST)
  └─► candidateController.ts (GET)
        └─► candidateService.ts
              ├─► validator.ts
              └─► domain/models: Candidate, Education, WorkExperience, Resume
                    └─► @prisma/client (per-file instance)
```

## Gaps vs documented structure

| Documented (root README) | Actual |
|--------------------------|--------|
| `src/infrastructure/` | Missing — Prisma in domain models |
| `src/tests/` | Missing — no test files |
| Controllers own all HTTP logic | POST bypasses controller |
| Repository pattern | Not used — Active Record on models |

See [IMPROVEMENTS.md](./IMPROVEMENTS.md) for remediation ideas.
