# API curl examples — Kanban endpoints

Manual checks for **US-01** and **US-02**. Base URL: `http://localhost:3010`.

## Prerequisites

```bash
# From repository root
docker-compose up -d

cd backend
npm install
npx prisma generate
npx prisma migrate deploy   # or: npx prisma migrate dev
npm run seed
npm run dev
```

IDs in the examples below assume a **fresh seed** (autoincrement starting at 1). If yours differ, run US-01 first and copy `applicationId` / `candidateId` from the response.

| Resource | Typical id |
|----------|------------|
| Position “Software Engineer” | `1` |
| Position “Data Scientist” | `2` |
| Candidate Carlos García | `3` |
| Application (Carlos → position 1) | `4` |
| Interview steps (flow 1) | `1`, `2`, `3` |

Optional: install `jq` for pretty JSON (`brew install jq`).

---

## US-01 — `GET /positions/:id/candidates`

### Happy path — list pipeline for Software Engineer

```bash
curl -s http://localhost:3010/positions/1/candidates
```

With formatting:

```bash
curl -s http://localhost:3010/positions/1/candidates | jq
```

### Other position (may be empty or fewer applications)

```bash
curl -s http://localhost:3010/positions/2/candidates | jq
```

### Error cases

```bash
# 400 — invalid position id
curl -s http://localhost:3010/positions/abc/candidates

# 404 — position not found
curl -s http://localhost:3010/positions/99999/candidates
```

---

## US-02 — `PUT /candidates/:id/stage`

### Happy path — move Carlos to Technical Interview (step 2)

**Option A — `applicationId` (preferred, from US-01 response):**

```bash
curl -s -X PUT http://localhost:3010/candidates/3/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 4, "currentInterviewStep": 2}'
```

**Option B — `positionId` + candidate id:**

```bash
curl -s -X PUT http://localhost:3010/candidates/3/stage \
  -H "Content-Type: application/json" \
  -d '{"positionId": 1, "currentInterviewStep": 2}'
```

With formatting:

```bash
curl -s -X PUT http://localhost:3010/candidates/3/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 4, "currentInterviewStep": 2}' | jq
```

### Verify after update (US-01)

```bash
curl -s http://localhost:3010/positions/1/candidates | jq
```

Expect `applicationId: 4` with `currentInterviewStep.id: 2`.

### Idempotent retry

```bash
curl -s -X PUT http://localhost:3010/candidates/3/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 4, "currentInterviewStep": 2}' | jq
```

### Error cases

```bash
# 400 — missing applicationId / positionId
curl -s -X PUT http://localhost:3010/candidates/3/stage \
  -H "Content-Type: application/json" \
  -d '{"currentInterviewStep": 2}'

# 400 — missing currentInterviewStep
curl -s -X PUT http://localhost:3010/candidates/3/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 4}'

# 404 — unknown candidate
curl -s -X PUT http://localhost:3010/candidates/99999/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 4, "currentInterviewStep": 2}'

# 404 — application does not belong to candidate
curl -s -X PUT http://localhost:3010/candidates/2/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 4, "currentInterviewStep": 2}'
```

**422 — step not in this position’s hiring flow:** use a step from another flow (e.g. Data Scientist flow) while updating an application on position 1. Adjust step id if your seed differs:

```bash
# Example: application 1 is on position 1 (flow 1); pick a step id that belongs to interviewFlow2 only
curl -s -X PUT http://localhost:3010/candidates/1/stage \
  -H "Content-Type: application/json" \
  -d '{"applicationId": 1, "currentInterviewStep": 99}'
```

---

## Suggested try-out order

1. `GET /positions/1/candidates` — note `applicationId`, `candidateId`, `currentInterviewStep`.
2. `PUT /candidates/:id/stage` — move one card to another step.
3. `GET /positions/1/candidates` again — confirm the stage changed.

---

## Related endpoints (existing, not Kanban US)

```bash
# Health
curl -s http://localhost:3010/

# Single candidate profile
curl -s http://localhost:3010/candidates/1 | jq

# Upload resume (field name must be "file")
curl -s -X POST http://localhost:3010/upload \
  -F "file=@/path/to/resume.pdf"
```

See [US/README.md](./US/README.md) and [README.md](./README.md) for full API documentation.
