# Prompt 1

Act as a senior software systems architect.

Your task is to analyze the `@backend` folder of this repository and create high-quality technical documentation in Markdown files inside the backend folder.

## Scope

- Examine the backend folder structure.
- Identify the architectural style and main design patterns.
- Review how SOLID principles are applied across the codebase.
- Document best practices already used in the repository.
- Highlight inconsistencies, architectural risks, or areas for improvement.
- Explain how the main modules, services, controllers, repositories, domain models, DTOs, middleware, configuration, and infrastructure pieces interact.
- Document dependency direction, separation of concerns, and boundaries between layers.
- Include onboarding guidance for new backend developers.

## Output requirements

- Create or update relevant `.md` files inside the backend folder.
- Use clear headings, diagrams where useful using Mermaid, and concise explanations.
- Prefer practical documentation over generic theory.
- Reference actual folders, files, classes, interfaces, and patterns found in the repository.
- Do not invent architecture that is not present in the codebase.
- Clearly separate observed facts from recommendations.

## Suggested files to create

- `backend/README.md`
- `backend/ARCHITECTURE.md`
- `backend/SOLID_AND_DESIGN_PRINCIPLES.md`
- `backend/CODE_STRUCTURE.md`
- `backend/DEVELOPMENT_GUIDE.md`
- `backend/IMPROVEMENTS.md`

## Before writing the files

1. Inspect the full backend directory tree.
2. Read representative files from each layer/module.
3. Identify naming conventions, dependency flow, and abstractions.
4. Map the current architecture.
5. Then generate the Markdown documentation.

## Important

The documentation must be specific to this repository, not a generic backend architecture guide.

---

# Prompt 2

Act as a senior software product manager.

Your task is to enrich the following two backend user stories, taking into account the Markdown documentation previously created inside the backend folder:

- `backend/README.md`
- `backend/ARCHITECTURE.md`
- `backend/SOLID_AND_DESIGN_PRINCIPLES.md`
- `backend/CODE_STRUCTURE.md`
- `backend/DEVELOPMENT_GUIDE.md`
- `backend/IMPROVEMENTS.md`

## Before enriching the stories

1. Read the backend documentation files.
2. Understand the existing architecture, folder structure, naming conventions, SOLID principles, and implementation patterns.
3. Review the relevant backend code for candidates, positions, applications, interviews, controllers, services, repositories, DTOs, validation, and error handling.
4. Do not invent requirements that contradict the repository.
5. Clearly separate confirmed requirements from assumptions or open questions.

---

## User Story 1 — Get candidates for a position

### Original requirement

`GET /positions/:id/candidates`

This endpoint retrieves all candidates currently in process for a specific position, meaning all applications for a given `positionId`.

It must return the following basic information:

- Candidate full name, from the `candidate` table.
- `current_interview_step`, from the `application` table.
- Candidate average score, calculated from the candidate’s completed interviews. Each interview has a `score`.

### Please enrich this story with

- Product goal.
- User value.
- Main user persona.
- Functional requirements.
- Acceptance criteria using Given / When / Then.
- Expected request parameters.
- Expected response contract.
- Empty-state behavior.
- Error cases.
- Sorting or grouping recommendations for a Kanban UI.
- Business rules.
- Technical notes aligned with the existing backend architecture.
- Data model considerations.
- Testing scenarios.
- Open questions.

---

## User Story 2 — Update candidate interview stage

### Original requirement

`PUT /candidates/:id/stage`

This endpoint updates the stage of the moved candidate. It allows modifying the current interview stage in which a specific candidate is located.

### Please enrich this story with

- Product goal.
- User value.
- Main user persona.
- Functional requirements.
- Acceptance criteria using Given / When / Then.
- Expected request parameters.
- Expected request body.
- Expected response contract.
- Error cases.
- Validation rules.
- Business rules for allowed stage transitions.
- Kanban drag-and-drop behavior considerations.
- Technical notes aligned with the existing backend architecture.
- Data model considerations.
- Testing scenarios.
- Open questions.

## Important product considerations

- These endpoints will support a Kanban-style interface for managing candidates in a hiring process.
- The implementation should respect the backend architecture and documentation already created.
- The enriched stories must be specific enough for backend engineers to implement.
- Avoid vague statements such as “handle errors properly”; specify expected errors.
- Include assumptions only when necessary, and mark them clearly as assumptions.
- Do not write implementation code.
- Do not create files.
- Output the result in clear Markdown.

---

# Prompt 3

Act as senior software engineer

Implement `@backend/US/US-01-get-candidates-for-position.md` following the best practices defined in `@backend/src/documentation`

---

# Prompt 4

Act as senior software engineer

Implement `@backend/US/US-01-get-candidates-for-position.md` following the best practices defined in `@backend/src/documentation`


# Prompt 5

Create curls for the 2 User Stories created in order to try them out
