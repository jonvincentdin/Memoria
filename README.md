# Memoria

A learning journal with a React/TypeScript Vite frontend, Java Spring Boot API and
PostgreSQL database. The frontend copies
[DandD-Official/Memoria](https://github.com/DandD-Official/Memoria), including the
landing page at https://memoria-studynotes.vercel.app/ and the supplied Memoria brand.

## Connected features

- Registration, login, logout, protected routes and account settings.
- Notes, file imports, editing, archive/restore, favorites and tags.
- Reviewers, linked notes and imported study guides.
- Seven quiz question forms, grading, saved drafts and answer reviews.
- Flashcards, spaced repetition, due queues and progress.
- Personal books/notebooks, reading progress, diagrams and data exports.

The copied UI also contains services beyond the retained API, including cloud
integrations, public collaboration, AI providers and offline sync. These services
are unavailable. See [scope and provenance](docs/frontend-port.md).

## Run

Use Node.js 24 LTS, Java 17+ and PostgreSQL configured with [SETUP.md](SETUP.md).
Start each app in its own terminal:

```powershell
# backend/
.\mvnw.cmd spring-boot:run

# frontend/
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` and `/actuator` to port 8080.
The canonical VS Code Java entry remains
`backend/src/main/java/com/csit321g1/lukydizy/memoria/MemoriaApplication.java`.

## Verify

```powershell
# backend/
.\mvnw.cmd test

# frontend/
npm test
npm run lint
npm run build
```

Backend tests use in-memory H2. See [backend setup](backend/README.md),
[frontend setup](frontend/README.md) and [architecture](docs/architecture.md).

[Task board](https://trello.com/b/SdkcppLc/memoria-lukydizy) |
[Source UI](https://github.com/DandD-Official/Memoria) |
[Resources](RESOURCES.md) | [Contribution guide](CONTRIBUTING.md)

Earlier course-project and rebuild documents describe historical milestones.
