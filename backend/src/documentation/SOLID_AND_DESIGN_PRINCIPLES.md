# SOLID and design principles

Assessment of **this codebase** against common OOP and architecture principles. Each section separates **observed facts** from **recommendations**.

---

## Design patterns in use

### 1. Layered architecture (partial)

**Observed:** Folders `presentation`, `application`, `domain`, plus `routes` mirror a layered style.

**Observed:** Dependencies generally point inward for the candidate flow: routes → service → models.

**Observed:** Layers are not enforced by interfaces or dependency injection; imports are concrete.

### 2. Active Record

**Observed:** Classes in `domain/models/` combine data and persistence (`save()`, static `findOne()` calling Prisma). This matches the **Active Record** pattern, not Domain-Driven Design aggregates with separate repositories.

Example from `Candidate.ts`:

```typescript
async save() {
  // builds candidateData, prisma.candidate.create / update
}
static async findOne(id: number): Promise<Candidate | null> {
  const data = await prisma.candidate.findUnique({ ... include ... });
}
```

### 3. Service layer (application services)

**Observed:** `candidateService.ts` coordinates validation, entity construction, and multiple saves for one use case (`addCandidate`).

**Observed:** `fileUploadService.ts` doubles as Express handler + Multer configuration (transport + infrastructure in one module).

### 4. Validator module

**Observed:** Pure functions in `validator.ts` with no I/O—a positive separation for input rules.

### 5. Router module pattern

**Observed:** Express `Router` in `candidateRoutes.ts` keeps path definitions out of `index.ts`.

### Patterns **not** present

| Pattern | Status |
|---------|--------|
| Repository | Not used; Prisma inside domain models |
| DTO / mapper | Not used; `any` payloads |
| Factory / builder | Not used |
| Unit of Work / transactions | Not used for multi-entity create |
| Dependency injection container | Not used |
| CQRS / eventing | Not used |

---

## SOLID principles

### S — Single Responsibility Principle

| Component | Observation |
|-----------|-------------|
| `validator.ts` | **Strong:** Only validation rules. |
| `candidateService.ts` | **Moderate:** Orchestrates one use case; acceptable for a small service. |
| `Candidate.ts` | **Weak:** Entity shape, nested create mapping, Prisma errors, and query composition in one class. |
| `fileUploadService.ts` | **Weak:** Storage config, file filtering, and HTTP response in one export. |
| `index.ts` | **Weak:** Bootstrap, CORS, Prisma middleware, routes, upload, logging, errors, listen. |

**Recommendation:** Split file upload into config + handler; slim `index.ts` with `app.ts` / `server.ts` if the app grows.

---

### O — Open/Closed Principle

**Observed:** Adding a new entity means copying the `domain/models` template and new routes/services—no extension points (interfaces, plugins).

**Observed:** Validation is a single function with hard-coded rules—new candidate fields require editing `validator.ts` directly (acceptable at this size).

**Recommendation:** For many entities, introduce shared validation utilities or schema-based validation (Zod/class-validator) without changing unrelated modules.

---

### L — Liskov Substitution Principle

**Observed:** No inheritance hierarchy or interfaces for substitutable implementations.

**N/A** in practice today; nothing to violate, but also no abstraction to swap persistence or storage.

---

### I — Interface Segregation Principle

**Observed:** No TypeScript interfaces for repositories, services, or validators.

**Observed:** Consumers depend on entire concrete modules.

**Recommendation:** Only introduce interfaces where you need multiple implementations (e.g. `FileStorage` for S3 vs disk); avoid empty interfaces for every class.

---

### D — Dependency Inversion Principle

**Observed:** High-level `candidateService` depends on low-level concrete `Candidate`, `Education`, etc., which depend on `PrismaClient`.

**Observed:** **Multiple** `new PrismaClient()` instances:

- `src/index.ts` (for `req.prisma`)
- Each file in `domain/models/*.ts`

**Observed:** `req.prisma` is injected at HTTP layer but **unused** by domain code.

**Recommendation:** Single shared Prisma module; depend on that from services or repositories, not per-class clients. Optionally pass `PrismaClient` (or transaction client) into `save()` for testability.

---

## Other principles

### DRY (Don't Repeat Yourself)

**Observed:** Repeated boilerplate across ~10 domain model files (`constructor`, `save`, `findOne`).

**Observed:** Duplicate candidate-creation paths: `Candidate.save()` supports nested creates, but `candidateService` saves children manually in loops.

**Recommendation:** Either use nested Prisma creates in one transaction or extract a shared base/helper—not both paths.

### Separation of concerns (layer purity)

| Leak | Example |
|------|---------|
| Domain knows Prisma | All `domain/models` import `@prisma/client` |
| Controller re-exports service | `export { addCandidate }` from `candidateController.ts` |
| Route bypasses controller | POST in `candidateRoutes.ts` calls service directly |
| Dead controller | `addCandidateController` unused |

### Fail-fast and errors

**Observed:** Validator throws `Error` with short messages; service wraps as `throw new Error(error)` (can stringify poorly).

**Observed:** Prisma `P2002` handled in service for duplicate email.

**Observed:** Global handler returns generic 500 text; no structured error type.

### Security-related practices

**Observed (good):** File type whitelist (PDF/DOCX), size limit 10MB.

**Observed (gaps):** No authentication/authorization middleware; no rate limiting; upload path relative `../uploads/` outside `backend/`.

---

## Best practices already in the repo

Facts worth preserving when extending the code:

1. **TypeScript `strict` mode** in `tsconfig.json`.
2. **Prisma schema as single DB contract** with migrations under `prisma/migrations/`.
3. **Dedicated validation module** before persistence for candidates.
4. **Seed script** with idempotent guard (`LTI` company check).
5. **OpenAPI spec** (`api-spec.yaml`) describing candidate API (keep in sync with `validator.ts`).
6. **CORS** explicitly configured for the local frontend origin.
7. **ESLint + Prettier** configuration present for consistent style.
8. **Rich read model** for `GET /candidates/:id` via Prisma `include` (applications, interviews, position title).
9. **Environment-based DB URL** via Prisma `env("DATABASE_URL")`.

---

## Principle summary table

| Principle | Grade (this repo) | Main reason |
|-----------|-------------------|-------------|
| Single Responsibility | Mixed | Good validator; heavy models and `index.ts` |
| Open/Closed | Low | Copy-paste extension, no abstractions |
| Liskov | N/A | No substitutable hierarchies |
| Interface Segregation | Low | No interfaces |
| Dependency Inversion | Low | Concrete Prisma everywhere; many clients |

This is typical for a **small course / bootstrap API** evolving toward cleaner architecture. The folder layout suggests intent to grow into stricter layering; the implementation has not fully caught up.

For actionable refactors, see [IMPROVEMENTS.md](./IMPROVEMENTS.md).
