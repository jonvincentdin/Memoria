# Memoria project handoff

Prepared: 2026-12-01. Repository baseline: `6da4fa4` after the history cleanup; its file tree matches the originally inspected baseline.
Board: [Memoria - Lukydizy](https://trello.com/b/SdkcppLc/memoria-lukydizy).

## What to do when you read this file

This file supports the following prompt from the developer continuing the project:

> Read through handoff.md.
>
> Then open my trello account to check for new tasks assigned to me. If there are any, go through each new spec one by one and consult with me for any clarifications before starting development.

Treat **"me" as the person giving you that prompt**, using their connected Trello account. Do not assume they are the repository author, the person who prepared this handoff, or a particular team member.

The first response to that prompt is a task-discovery and specification-review session. Read the project and Trello; identify the person's tasks; discuss the specs. Do not interpret the prompt as permission to immediately implement every matching card.

## 1. Establish the current context

1. Read this entire file and any applicable `AGENTS.md` instructions.
2. Inspect the current branch, recent commits, and `git status`. Preserve unrelated work.
3. Read [README.md](README.md), [docs/frontend-port.md](docs/frontend-port.md), and [docs/architecture.md](docs/architecture.md). Use the source map below for task-specific inspection.
4. Discover the Trello tools actually available in the current session. Prefer the connected Trello integration for reading the board.
5. Identify the authenticated Trello member using the current-user/profile operation (currently `trelloReadMember` with `action: "get_me"`). Confirm their display name and username in your response.
6. Open the board linked above and check its current members. If the connected identity is not the intended developer, ask which account/person to use before filtering assignments. Never substitute another person's account silently.

Do not install tools, start application servers, change code, or change Trello cards just to perform this initial review. If the integration cannot read the board, describe the exact access/tool failure and request the missing connection. A failed connector lookup does not establish that the user lacks board-admin rights. Do not request passwords or API tokens in chat.

## 2. Find the person's work correctly

Read all open lists and cards on the Memoria board, following pagination. Include unfinished work even if the user calls it "new."

**Both the assignee and reviewer are actual card members. A member avatar alone does not tell you who implements the card.** Read the description's `Assignee` and `Reviewer` fields and match their usernames to the authenticated member. If those fields disagree with membership or are missing, flag the ambiguity and ask; do not silently reassign people.

| Card condition | How to handle it |
| --- | --- |
| User is the Assignee; card is in To Do | Candidate development task to review with the user. |
| User is the Assignee; card is In Progress | Existing partial work to inspect and discuss resuming. Check for an active branch/PR or another ongoing change. |
| User is the Assignee; card is For Review or Testing | Work awaiting review/testing. Inspect feedback before proposing further implementation. |
| User is the Reviewer | Separate review responsibility; do not present it as their implementation assignment. |
| Card is Done | Existing implemented baseline. Do not recreate it as a new assignment. Surface a concrete contradiction separately if found. |
| Card is closed/archived or in the Archived list | Historical work. Exclude from the active queue. |
| Card is in Backlog | Planned work, not automatically ready to start. Ask before treating it as an active assignment. |

"New" needs a comparison point. If the conversation already has a previous task scan or the user supplies a date, compare against that evidence. Otherwise call matches **currently assigned, unfinished tasks** or **newly discovered tasks**; do not claim they were assigned recently. Modification time alone does not prove assignment time. Read card activity when assignment timing matters.

Present a short discovery table:

| Card and link | Current list | My role | Existing implementation / remaining scope | Dependencies or blockers |
| --- | --- | --- | --- | --- |

Keep implementation tasks and review-only responsibilities distinguishable. If there is no new work, say so and mention any existing In Progress or review work separately. Do not invent a task or start unrelated development.

## 3. Review each spec one by one

Order candidates by dependency readiness, relevant existing In Progress work, and any explicit priority or deadline. Board position and point estimates are not a substitute for a priority decision. Ask which task should come first if the order is unclear. Do not invent deadlines where the card says "Needs project schedule."

For **one card at a time**:

1. Open its complete description, all checklist items, comments, and linked specs. Follow pagination and truncation indicators. Read relevant attachments if they define requirements and the tools support them.
2. Read its ID, goal, assignee, reviewer, acceptance criteria, current baseline, dependencies, estimate, deadline, and any linked GitHub issue or PR. A title is not a complete spec.
3. Open dependency cards. Confirm the interfaces needed by this card, including shared data contracts. Done status is useful context, but inspect relevant code rather than assuming every prerequisite works.
4. Inspect the existing implementation without changing it. Separate a visible page, reachable user flow, working API, persistence, and tested behavior. A copied screen is not evidence that its service is implemented.
5. Explain what already exists, what this card would change, and how you would verify each acceptance criterion. Keep the proposed change within this card.
6. Ask concise questions about actual gaps: unclear behavior, missing provider decisions, permissions, data contracts, dependencies, conflicting specs, or acceptance criteria that cannot be verified as written. Suggest reasonable options when helpful.
7. Wait for the user's answers before settling an affected decision or starting development. Continue only independent read-only inspection while waiting. Do not silently treat elapsed time as an answer.
8. Record agreed decisions in the conversation. Post comments or alter the Trello spec only when the user has requested/authorized that write.
9. Continue with the next spec after this one has been discussed. If a spec is clear, say "No clarification needed" rather than inventing questions.

Use this compact format for the card being discussed:

```text
CARD-ID — Title (link)
Role: Assignee / Reviewer
Current list:
Already implemented:
Remaining acceptance criteria:
Dependencies and integration points:
Proposed verification:
Clarifications: [specific questions, or "No clarification needed"]
```

Finish the initial discovery/review session by identifying the proposed first task and any unresolved questions. **Wait for an instruction to start development on a selected task.** The quoted opening prompt requests review before development. Once the user explicitly tells you to start a clearly scoped task and its blocking questions are resolved, proceed without repeatedly asking for permission for routine work.

For example, QUIZ-03 depends on QUIZ-02: mode settings must carry the existing seven question forms through creation, taking, and grading. Completing a mode screen alone does not satisfy server-enforced timed attempts.

## 4. Project direction and existing implementation

Continue the current Memoria implementation. The intended product retains the copied DandD Memoria design with an independent Spring backend.

| Concern | Current project |
| --- | --- |
| Frontend | React + TypeScript + Vite in `frontend/` |
| Backend | Java 17+ / Spring Boot in `backend/` |
| Persistent database | PostgreSQL; tests use isolated H2 |
| UI provenance | DandD-Official/Memoria, pinned upstream source `88ec3d1783913726f852048c1e7998b68d512e71`; details in `docs/frontend-port.md` |
| Integration | Same-origin Spring API calls, session cookies, CSRF protection, and contract adapters |
| Development ports | Frontend 5173; backend 8080 |

History anchors for understanding the checkout, not reset targets:

- `d3c3482`: old Memoria design after flattening the application directories.
- `e4297d7`: direct DandD UI import with Spring integration, including the internal reorganization and retained study behavior.
- `6da4fa4`: removes note-body import length limits while retaining upload/validation rules.

Some existing Trello descriptions still cite the earlier baseline `9aaeb2a`. The history cleanup changed commit identities, not its final file tree; use the current checkout and live acceptance criteria.

The old-feature-only rollback direction was superseded. Keep the current copied UI and implemented feature scope, including books and notebooks. Do not reset to the pre-port commit, remove the design, or rebuild completed features based on earlier documentation.

The live card defines requested scope; the checked-out source establishes actual implementation. When they disagree, show the evidence and clarify the discrepancy before making a change. Historical documents do not authorize removing current behavior. Use the current user instruction to resolve scope decisions.

### Source map

| Location | What to inspect |
| --- | --- |
| `frontend/src/App.tsx` | Routes, protected pages, and application shell |
| `frontend/src/pages/`, `frontend/src/components/` | Copied views and reusable controls, readers, editors |
| `frontend/src/compat/` | Navigation and authentication compatibility |
| `frontend/src/integration/contracts.ts` | Copied UI contracts mapped to Spring endpoints |
| `frontend/src/integration/spring.ts` | Session cookies, fresh CSRF tokens, transport, and read caching |
| `frontend/src/lib/db/index.ts` | Browser read models; its Prisma-shaped API is not a real Prisma database |
| `frontend/public/brand/memoria/` | Existing brand assets |
| `backend/src/main/java/com/csit321g1/lukydizy/memoria/` | Feature packages: auth, users, notes, reviewers, quizzes, attempts, flashcards, workbench, shared |
| `backend/src/test/`, `frontend/tests/` | Existing automated checks |

Spring owns authorization and persistence. Preserve owner checks, session/CSRF behavior, and server grading. Do not connect browser code directly to PostgreSQL or adopt the upstream Next/Prisma backend. Personal workbench records do not implement public collaboration. Provider credentials by themselves do not implement missing services.

## 5. Board snapshot to help orient the next session

**Snapshot checked on 2026-12-01; refresh the live board every session.**
There were 47 current feature cards: 34 Done, 5 In Progress, 8 To Do, and zero in Backlog, For Review, or Testing. All 47 had both assignee and reviewer attached as actual members. The visible Archived list contained 28 historical cards and is excluded.

These counts are context, not a task assignment to the person reading this file. Status does not replace card-specific runtime verification. This handoff preparation inspected source/docs and the live board; it did not rerun all application tests or browser workflows.

### Existing feature groups marked Done

| Card IDs | Implemented baseline to reuse |
| --- | --- |
| SITE-01 | Landing page |
| AUTH-01, ACC-01 | Accounts, sessions, account management |
| DESK-01, NAV-01 | Dashboard/Desk and navigation preferences |
| NOTE-01, NOTE-02, NOTE-03 | Notes, file imports, note processing |
| REV-01, REV-02 | Reviewers/study guides and styles |
| EDIT-01, EDIT-02, EDIT-03 | Markdown editing, rich rendering, reading tools |
| DIA-01, DIA-02 | Diagram editor and management |
| LIB-01, LIB-02, LIB-03, LIB-04, LIB-05 | Knowledge Library, search, favorites, tags, archive/resource management |
| QUIZ-01, QUIZ-02, QUIZ-04, QUIZ-05 | Quiz creation/import, seven question forms, player, saved results |
| STUDY-01, STUDY-02, STUDY-03, PROG-01 | Flashcards, spaced repetition, sessions, progress |
| BOOK-01, BOOK-02, BOOK-03 | Books, notebooks, reader and reading progress |
| EXP-01 | Document exports |
| PREF-01, PREF-02 | Appearance/accessibility and study/editing preferences |

### Unfinished cards at the snapshot

Read the full live card before deciding scope or ownership.

| Card | List | Known remaining work |
| --- | --- | --- |
| [QUIZ-03 — Quiz and exam modes](https://trello.com/c/L3FRzehZ) | In Progress | Mode UI/configuration exists; server-enforced exam timing is missing. |
| [STUDY-04 — Focus timer](https://trello.com/c/2cSzyBgx) | In Progress | Pomodoro component exists but is not mounted in the application. |
| [GUEST-01 — Guest mode](https://trello.com/c/EhXGFJOe) | In Progress | Partial manual practice; guest extraction/prompt services are not connected. |
| [GUIDE-01 — Onboarding and walkthroughs](https://trello.com/c/hKlSYOPo) | In Progress | Walkthroughs exist; onboarding is bypassed, and guidance needs consistency with working services. |
| [LEGAL-01 — Legal pages](https://trello.com/c/42GDc0l9) | In Progress | Static pages exist; content-consistency review is unfinished. |
| [AUTH-02 — Password recovery and email verification](https://trello.com/c/DPANY015) | To Do | Screens exist; email workflows are missing. |
| [AI-01 — AI connections](https://trello.com/c/AjAqmoEE) | To Do | Settings UI exists; provider connections/generation are unavailable. |
| [CONN-01 — Cloud integrations](https://trello.com/c/FnqaA1dw) | To Do | Existing Google Drive/Notion controls need working authorization and imports. |
| [SHARE-01 — Resource and book sharing](https://trello.com/c/HVN5sron) | To Do | Partial UI; public links, invitations, permissions, and related backend behavior are unavailable. |
| [WS-01 — Shared workspaces](https://trello.com/c/sKdKFPPp) | To Do | Collaboration UI exists; workspace/collaboration backend is missing. |
| [NOTIF-01 — Notifications](https://trello.com/c/FGWLz4e1) | To Do | Notification UI exists; delivery is missing. |
| [HIST-01 — Revision history](https://trello.com/c/jyw8DwOZ) | To Do | History UI exists; saved revision snapshots are missing. |
| [OFF-01 — Offline / PWA](https://trello.com/c/0eK4oVtl) | To Do | Copied worker is disabled; offline preparation/sync is unavailable. |

Useful inspection points for partial work:

- `frontend/src/components/study/pomodoro-timer.tsx`: exported timer component. Verify where it is actually mounted before claiming it is accessible.
- `frontend/src/lib/db/index.ts`: user read model currently supplies `onboardingCompletedAt: new Date()`.
- `frontend/src/pages/onboarding/page.tsx`: redirects when onboarding is completed. Inspect this together with the read model for GUIDE-01.
- `docs/frontend-port.md`: integration boundaries and unavailable services. Screen presence is not proof of working email, AI, OAuth, collaboration, timed exams, notifications, revision history, or offline sync.

## 6. Development workflow after the user says to start

Work on one agreed card at a time. Follow [CONTRIBUTING.md](CONTRIBUTING.md) for issue/branch/PR conventions and peer review. Check for an existing implementation branch or PR before creating a duplicate. Update the local branch without discarding changes or rewriting history. Limit changes to the agreed scope and directly required integration.

Moving cards, posting updates, creating issues/PRs, committing, pushing, merging, and deploying are distinct actions: follow the user's requested workflow and the authorization in the current session. The initial discovery prompt alone does not request these writes. Do not self-approve as the assigned reviewer.

Keep dependencies connected. A card such as QUIZ-03 must work with QUIZ-02's question types and the existing player/grader; a sharing change must respect existing ownership and related workspace/notification interfaces. Do not independently change another owner's contract without discussion.

### Run locally when needed for the agreed work

Read [SETUP.md](SETUP.md), [backend/README.md](backend/README.md), and [frontend/README.md](frontend/README.md). Use Node.js 24 LTS, Java 17+, and your own configured development PostgreSQL database. Do not rely on another developer's machine paths or credentials.

From the repository root, start apps in separate terminals:

```powershell
# Backend terminal
cd backend
.\mvnw.cmd spring-boot:run
```

```powershell
# Frontend terminal
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173. Check http://localhost:8080/actuator/health.
Vite proxies `/api` and `/actuator` to Spring. Run frontend commands inside `frontend/`; there is no root frontend dev script. Do not leave a background server occupying the port after the work is done without telling the user.

VS Code alternative: open `backend/src/main/java/com/csit321g1/lukydizy/memoria/MemoriaApplication.java` and use the Java extension's Run button. If the Java project import is broken, follow the backend README rather than recreating `backend/memoria/`.

### Verify the actual change

Use relevant existing tests and add meaningful coverage for new behavior where appropriate. Commands from the respective app directories:

```powershell
# backend/
.\mvnw.cmd test
```

```powershell
# frontend/
npm.cmd test
npm.cmd run lint
npm.cmd run build
```

Backend tests use isolated H2. Frontend lint currently covers integration/adapters and App.tsx; the build also performs TypeScript checking. Passing these commands does not prove that all copied UI, external services, mobile interactions, or offline behavior work. Verify the affected user flow, persistence after reload, errors, and access boundaries as relevant.

Report what changed, checks actually run, evidence, and remaining limitations. Follow the card's reviewer and the board workflow:
`To Do -> In Progress -> For Review -> Testing -> Done`.
Move to Done only with the required peer review and completion evidence; never treat a component existing in source or a checklist being checked as sufficient proof.

## 7. Reading order when documents disagree

1. Current user instructions and decisions agreed during the card review.
2. The current live card, linked specs, comments, and acceptance criteria for the selected task.
3. Checked-out source and reproducible behavior for what actually exists.
4. `README.md`, `docs/frontend-port.md`, `docs/architecture.md`, and app READMEs for current integration.
5. Historical course/rebuild documents for background only.

In particular, `docs/rebuild-progress.md` is marked historical, and older product/design/reference guides can describe earlier milestones. Do not let an old instruction to replace or remove the frontend override the retained DandD design. Explain unresolved conflicts to the user before development.
