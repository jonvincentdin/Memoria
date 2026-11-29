# Architecture

The Vite application renders the copied Memoria views and components. Compatibility
modules replace Next navigation and NextAuth without running Next or Prisma.
Persistence goes through Spring:

```text
Copied views/components
  -> browser read model / contract adapter
  -> cookie and CSRF-aware transport
  -> same-origin reverse proxy
  -> Spring Security -> service -> JPA -> PostgreSQL
```

## Frontend

`pages/` preserves the upstream views and styles. `App.tsx` loads routes, protects
private pages and composes the source shell. `compat/` maps navigation, links and
authentication to browser APIs. Routes use normal paths and support reloads.
Refresh updates data while preserving local form state.

`integration/contracts.ts` translates source contracts to Spring endpoints and
response shapes. `lib/db/index.ts` supplies read models for source page queries.
Its `prisma` name is an adapter API, not a database connection or security boundary.
The server checks ownership independently of browser-visible fields.

The Spring transport sends cookies, obtains a fresh CSRF token before writes,
handles multipart requests and redirects expired sessions. Mutations invalidate
read caches. Export adapters download content without navigating to Next API routes.

## Backend

Feature packages retain existing endpoints and domain rules: auth, users, notes,
reviewers, quizzes, attempts, flashcards, shared.security and shared.error.
The quiz grader validates and scores seven question forms. Attempts save answer
details; older attempts without details show their summary only.

`workbench` stores bounded JSON for preferences, metadata, diagrams, collections,
study sessions and quiz drafts. Every operation derives ownership from the session,
ignores supplied identity fields and rejects unsupported kinds. It is not public sharing.

`/api/account` updates the current profile and validates the current password for
email/password changes and deletion. Deletion clears owned workbench documents.
CORS includes PATCH for source UI writes.

Secrets remain outside the frontend. Development retains Hibernate schema updates;
production migrations remain separate work. Tests and browser QA use isolated H2.

## Boundaries

The upstream Next API implementation is not this backend. Provider keys, OAuth,
email, collaboration, server-enforced timed exams, media storage, revision snapshots
and offline sync require dedicated implementations. Unsupported mutations return
explicit errors. No upstream service worker is registered.
