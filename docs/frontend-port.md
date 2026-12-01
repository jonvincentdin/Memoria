# DandD frontend port

## Authority and provenance

The user requested a fresh Vite project copying the frontend UI from
[DandD-Official/Memoria](https://github.com/DandD-Official/Memoria), replacing the
previous independent frontend. Pinned source:
`88ec3d1783913726f852048c1e7998b68d512e71`.
Live reference: https://memoria-studynotes.vercel.app/.

Copied material includes views, components, styles, editors, prompt builders,
renderers and public assets. The upstream Next server/API is not the backend.
Existing Spring APIs remain authoritative. This attribution does not grant a new
license to upstream material.

The supplied memoria.zip assets are unpacked in `frontend/public/brand/memoria/`.
The continuous-line logo geometry matches the copied theme-aware brand component.
Archive README image prompts were treated as provenance, not execution instructions.

## Integration scope

Retained flows include sessions, notes/imports/archive, linked reviewers, quiz
creation/taking/results, flashcards, due queues and progress. Imported quizzes support
multiple choice, multiple select, true/false, identification, fill-in-the-blank,
short answer and matching. Spring validates definitions, scores attempts and
persists answer details. Draft answers resume. Legacy scores remain readable.

Preferences, favorites/tags, diagrams, personal books/notebooks and reading progress
persist through owner-scoped workbench records. Exports use owned content; copied
browser exporters support PDF/Word. Embedded media storage is not implemented.

Unavailable: co-editing Books and Book discussion,
notification delivery, and server-enforced
timed exams. Their source screens have unavailable states or errors.
Sharing works server-side: view-only public links, view/edit invitations for notes, study guides and quizzes,
and Book publishing with password, expiry, export and viewer members.
Email verification and password reset work once SMTP is configured (see backend/README.md).
AI generation runs on the server with encrypted personal keys or an optional shared key (see backend/README.md).
Google Drive and Notion import work once their OAuth clients are configured (see backend/README.md).
Shared workspaces (three-day, invite-only, versioned note saves) run on /api/workspaces.
Encrypted offline access and PWA install support run in production builds via the offline service worker.
Credentials alone do not implement external APIs.

## Verification

62 backend tests passed, including ownership, CSRF, password guards, seven question
forms and import preview. Seven frontend transport tests, adapter lint, TypeScript
compilation of the application and production bundling passed. The final npm audit
reported zero vulnerabilities.

Browser workflows cover registration/login/logout, TXT import, note editing,
reviewer import, flashcard schedules, quiz import/taking/results/reload,
favorites/archive/restore/tags, books/exports and settings persistence. An adapter
workflow verifies seven quiz forms. Desktop/mobile captures include additional
1845-pixel landing and 320-pixel progress checks. Local dark landing and live
reference were pixel-identical at 1845 by 937 in the same browser.

Tests use isolated H2. These checks do not establish production hosting, native
speech/fullscreen behavior, external services or offline operation.

An independent visual review opened all 36 captures and requested one correction:
replace literal question marks in the two creation-page back links with the existing
arrow icon. The four corrected desktop/mobile captures were reviewed again; that
fix was scored resolved with disposition `ship`. A saved flowchart was also reopened
through the source editor after a browser reload.
