# Backend development guide

Onboarding and day-to-day workflow for developers working in `backend/`.

## Prerequisites

- Node.js (LTS recommended)
- npm
- Docker (for PostgreSQL via repo root `docker-compose.yml`)
- Basic familiarity with Express, TypeScript, and Prisma

## First-time setup

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Start PostgreSQL

From the **repository root** (not `backend/`):

```bash
docker-compose up -d
```

Default connection (see root README): host `localhost`, port `5432`, user/password/database per your `.env`.

### 3. Configure environment

Create or edit `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/mydatabase?schema=public"
```

Adjust user, password, and database name to match your Docker Compose / `.env` setup.

> Do not commit secrets. `.env` should stay local or in your secret manager.

### 4. Apply schema and seed

```bash
cd backend
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
npm run seed
```

`npm run seed` runs `prisma/seed.ts` (configured in `package.json` under `"prisma"."seed"`).

If seed reports *"Database already seeded. Skipping."*, company `LTI` already exists.

### 5. Run the API

Development (auto-reload):

```bash
npm run dev
```

Production-style:

```bash
npm run build
npm start
```

Server: **http://localhost:3010**

Frontend (separate terminal): **http://localhost:3000** — CORS is allowed from this origin only.

## NPM scripts reference

| Script | Command | Use when |
|--------|---------|----------|
| `dev` | `ts-node-dev --respawn --transpile-only src/index.ts` | Daily development |
| `build` | `tsc` | Before deploy or `npm start` |
| `start` | `node dist/index.js` | Running compiled output |
| `start:prod` | build + start | One-shot production run |
| `test` | `jest` | Tests (none defined yet) |
| `prisma:generate` | `npx prisma generate` | After `schema.prisma` changes |
| `seed` | `ts-node prisma/seed.ts` | Reset demo data (on empty DB) |

## Project conventions for new code

When adding a feature (e.g. positions API), follow **existing** patterns unless the team agrees on a refactor:

1. **`src/routes/<resource>Routes.ts`** — Define `Router`, mount in `index.ts`.
2. **`src/presentation/controllers/<resource>Controller.ts`** — Parse `req`, set status codes, call services.
3. **`src/application/services/<resource>Service.ts`** — Use-case logic.
4. **`src/application/validator.ts`** or `<resource>Validator.ts`** — Input validation.
5. **`src/domain/models/<Entity>.ts`** — Active Record with `save()` / `findOne()` if matching an existing entity.

Update `api-spec.yaml` if the HTTP contract changes.

Read [ARCHITECTURE.md](./ARCHITECTURE.md) for known inconsistencies (e.g. POST `/candidates` skipping the controller).

## Manual API testing

### Health check

```bash
curl http://localhost:3010/
```

### Create candidate

```bash
curl -X POST http://localhost:3010/candidates \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Ana",
    "lastName": "García",
    "email": "ana.garcia@example.com",
    "phone": "612345678",
    "address": "Calle Mayor 1",
    "educations": [{
      "institution": "Universidad X",
      "title": "Grado Informática",
      "startDate": "2018-09-01",
      "endDate": "2022-06-01"
    }],
    "workExperiences": [{
      "company": "Acme",
      "position": "Developer",
      "startDate": "2022-07-01"
    }]
  }'
```

Phone must match `validator.ts`: `(6|7|9)` + 8 digits (Spanish mobile pattern).

### Get candidate (use id from create or seed)

```bash
curl http://localhost:3010/candidates/1
```

### Upload resume file

```bash
curl -X POST http://localhost:3010/upload \
  -F "file=@/path/to/resume.pdf"
```

Response includes `filePath` and `fileType` for the `cv` field on candidate create.

## Prisma workflow

| Task | Command |
|------|---------|
| Open DB GUI | `npx prisma studio` |
| Create migration after schema edit | `npx prisma migrate dev --name describe_change` |
| Regenerate client | `npx prisma generate` |
| Reset DB (destructive) | `npx prisma migrate reset` |

Schema file: `prisma/schema.prisma`.

## Linting and formatting

ESLint and Prettier configs live at `backend/.eslintrc.js` and `backend/.prettierrc`. Run via your editor or add scripts to `package.json` if the team standardizes on CLI commands.

## Debugging tips

| Symptom | Check |
|---------|--------|
| `PrismaClientInitializationError` | Postgres running? `DATABASE_URL` correct? |
| Email already exists | Unique on `Candidate.email`; Prisma `P2002` mapped in service |
| 400 Invalid phone | `PHONE_REGEX` in `validator.ts` |
| Upload 400 | Only PDF/DOCX; field name must be `file` |
| Empty relations on GET | Seed data? Correct `id`? See `Candidate.findOne` includes |
| CORS errors from browser | Frontend must be on port 3000 |

## Where to read next

| Topic | Document |
|-------|----------|
| Request flow and layers | [ARCHITECTURE.md](./ARCHITECTURE.md) |
| File and class listing | [CODE_STRUCTURE.md](./CODE_STRUCTURE.md) |
| SOLID / patterns | [SOLID_AND_DESIGN_PRINCIPLES.md](./SOLID_AND_DESIGN_PRINCIPLES.md) |
| Technical debt | [IMPROVEMENTS.md](./IMPROVEMENTS.md) |

## Monorepo context

- Frontend: `../frontend/` (React, port 3000).
- Root README: full-stack setup and Docker notes.
- Backend docs in this folder supersede the root README for **actual** backend layout (`infrastructure/`, `tests/` folders are not implemented here).
