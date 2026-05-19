# Backend user stories — Kanban hiring flow

Enriched product specifications for backend endpoints that support the recruitment Kanban UI.

| ID | Story | Endpoint | File |
|----|-------|----------|------|
| US-01 | Get candidates for a position | `GET /positions/:id/candidates` | [US-01-get-candidates-for-position.md](./US-01-get-candidates-for-position.md) |
| US-02 | Update candidate interview stage | `PUT /candidates/:id/stage` | [US-02-update-candidate-interview-stage.md](./US-02-update-candidate-interview-stage.md) |

## Status

| US-01 | Implemented |
| US-02 | Implemented |

Both Kanban endpoints are wired. Domain models and Prisma schema back the application/position flows.

## How to read these documents

- **Confirmed** — Backed by `prisma/schema.prisma`, seed data, or existing API behavior.
- **Assumption** — Proposed for implementation; validate with product before coding.
- **Open question** — Requires a decision; do not guess in implementation.

## Related documentation

- [../README.md](../README.md) — Backend overview
- [../ARCHITECTURE.md](../ARCHITECTURE.md) — Layers and request flow
- [../DEVELOPMENT_GUIDE.md](../DEVELOPMENT_GUIDE.md) — Local setup and testing

## Suggested implementation order

1. **US-01** — Read path; establishes list contract and `applicationId` for the UI.
2. **US-02** — Write path; depends on US-01 response shape for Kanban drag-and-drop.
