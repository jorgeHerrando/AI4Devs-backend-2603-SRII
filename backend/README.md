# Backend — LTI Talent Tracking System

Node.js / Express API for the AI4Devs recruitment (“LTI”) project. It persists data in PostgreSQL via Prisma and exposes HTTP endpoints consumed by the React frontend (`http://localhost:3000`).

## Quick facts

| Item | Value |
|------|--------|
| Runtime | Node.js |
| Framework | Express 4 |
| Language | TypeScript (compiled to `dist/`) |
| ORM | Prisma 5 |
| Database | PostgreSQL |
| Default port | `3010` |
| API base paths | `/`, `/candidates`, `/upload` |

## Documentation map

Read these in order when onboarding:

| Document | Purpose |
|----------|---------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Layers, request flow, data model, dependency direction |
| [CODE_STRUCTURE.md](./CODE_STRUCTURE.md) | Folder layout, files, naming, what each module does |
| [SOLID_AND_DESIGN_PRINCIPLES.md](./SOLID_AND_DESIGN_PRINCIPLES.md) | Patterns in use, SOLID assessment |
| [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) | Setup, scripts, env, local workflow |
| [IMPROVEMENTS.md](./IMPROVEMENTS.md) | Risks, inconsistencies, recommended changes |
| [US/](./US/) | Enriched user stories (Kanban endpoints) |
| [CURL_EXAMPLES.md](./CURL_EXAMPLES.md) | curl commands to test Kanban APIs |

## Repository layout (backend)

```
backend/
├── api-spec.yaml          # OpenAPI 3 description (not wired to the running server)
├── prisma/
│   ├── schema.prisma      # Database schema (source of truth for persistence)
│   ├── seed.ts            # Demo data (company, positions, candidates, interviews)
│   └── migrations/        # SQL migrations
├── src/
│   ├── index.ts           # Express app bootstrap, middleware, listen()
│   ├── routes/            # Route modules (mount paths + handlers)
│   ├── presentation/
│   │   └── controllers/   # HTTP-oriented handlers (partially used)
│   ├── application/
│   │   ├── services/      # Use-case orchestration
│   │   └── validator.ts   # Input validation for candidates
│   └── domain/
│       └── models/        # Classes with save() / findOne() + Prisma access
├── package.json
├── tsconfig.json
├── jest.config.js
└── .eslintrc.js / .prettierrc
```

> **Note:** The root [README.md](../README.md) mentions `src/infrastructure/` and `src/tests/`. Those directories are **not present** in this backend tree; persistence lives inside `domain/models/`, and Jest is configured but no test files exist yet.

## Implemented HTTP surface

| Method | Path | Handler location | Purpose |
|--------|------|------------------|---------|
| `GET` | `/` | `src/index.ts` | Health / welcome message |
| `POST` | `/candidates` | `src/routes/candidateRoutes.ts` | Create candidate (+ nested education, experience, CV metadata) |
| `GET` | `/candidates/:id` | `src/presentation/controllers/candidateController.ts` | Get candidate with relations |
| `POST` | `/upload` | `src/application/services/fileUploadService.ts` | Upload PDF/DOCX resume file |
| `GET` | `/positions/:id/candidates` | `src/presentation/controllers/positionController.ts` | List candidates in process for a position (Kanban) |
| `PUT` | `/candidates/:id/stage` | `src/presentation/controllers/candidateController.ts` | Update application interview stage (Kanban) |

Other domain classes (`Company`, `Interview`, etc.) have models but no dedicated HTTP routes yet.

## Architecture style (summary)

The codebase follows a **partial layered architecture** with folder names inspired by DDD/clean architecture (`domain`, `application`, `presentation`), but persistence is implemented as **Active Record** classes in `domain/models/` that call Prisma directly. There is no separate repository or infrastructure package.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for diagrams and interaction detail.

## Scripts

```bash
npm run dev          # ts-node-dev, hot reload on src/index.ts
npm run build        # tsc → dist/
npm start            # node dist/index.js
npm run start:prod   # build + start
npm test             # jest (no tests in repo yet)
npm run prisma:generate
npm run seed         # prisma/seed.ts
```

## Environment

`DATABASE_URL` must be set (typically in `backend/.env`) for Prisma. The app also uses `dotenv` in `src/index.ts`.

CORS is restricted to `http://localhost:3000` in `src/index.ts`.

## Related artifacts

- **OpenAPI:** `api-spec.yaml` documents `POST /candidates` and related schemas; Swagger packages are in `package.json` but not mounted in `index.ts`.
- **Prisma schema:** `prisma/schema.prisma` defines the full recruitment domain (candidates through interviews).

For setup steps (Docker, migrations, seed), use [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md).
