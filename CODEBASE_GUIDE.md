# Memoria — Codebase Navigation Guide

A fast-lookup map of the entire repository so any team member can jump to any file in **under 3 seconds** using **Cmd+P** (macOS) or **Ctrl+P** (Windows) during the CSIT340 presentation & Q&A.

---

## 1. Big Picture: How Everything Connects

```text
Browser (http://localhost:5173)
  │
  ▼
React UI Page (frontend/src/pages/*.tsx)
  │  uses React Hooks (useState, useEffect, useAsyncData, useAuth, useParams)
  ▼
Frontend API Module (frontend/src/api/*.api.ts)
  │  calls apiGet / apiPost / apiPut / apiDelete in src/api/client.ts
  │  attaches JSESSIONID cookie + X-CSRF-TOKEN header (for POST/PUT/DELETE)
  ▼
Vite Dev Proxy (frontend/vite.config.ts)
  │  forwards /api/*  ──▶  http://localhost:8080/api/*
  ▼
Spring Security (backend/.../shared/security/SecurityConfig.java)
  │  verifies HTTP session cookie + CSRF token
  ▼
REST Controller (backend/.../<feature>/*Controller.java)
  │  validates request DTO (@Valid)
  ▼
Service Layer (backend/.../<feature>/*Service.java)
  │  runs business logic & ownership checks (CurrentUser.id())
  ▼
JPA Repository (backend/.../<feature>/*Repository.java)
  │  executes SQL queries against PostgreSQL (localhost:5432/memoria)
  ▼
Returns DTO JSON ──▶ React setData(...) ──▶ UI re-renders automatically
```

---

## 2. "Evaluator Points at the Screen → Open THIS File"

Use this table whenever the evaluator asks **"Where is the code for that?"**:

| What's on Screen | Open This Frontend File | API Function Called | Backend Controller |
| --- | --- | --- | --- |
| **Landing Page (`/`)** | `frontend/src/pages/LandingPage.tsx` | `useAuth()` | `AuthController.java` |
| **Sign In (`/login`)** | `frontend/src/pages/LoginPage.tsx` | `loginUser()` in `auth.api.ts` | `AuthController.login()` (`POST /api/auth/login`) |
| **Create Account (`/register`)** | `frontend/src/pages/RegisterPage.tsx` | `registerUser()` in `auth.api.ts` | `AuthController.register()` (`POST /api/auth/register`) |
| **Top Nav Bar & Mobile Tab Bar** | `frontend/src/components/layout/AppLayout.tsx` | `logoutUser()` in `auth.api.ts` | `SecurityConfig.java` (`POST /api/auth/logout`) |
| **Route Protection (Auth Guard)** | `frontend/src/components/layout/ProtectedRoute.tsx` | `getCurrentUser()` via `AuthContext` | `AuthController.currentUser()` (`GET /api/auth/me`) |
| **Home Dashboard (`/dashboard`)** | `frontend/src/pages/DashboardPage.tsx` | `listNotes`, `listReviewers`, `listQuizzes`, `listAttempts`, `getFlashcardProgress`, `importNoteFile` | All 5 feature controllers in parallel |
| **Notes List, Search & Import (`/notes`)** | `frontend/src/pages/NotesPage.tsx` | `listNotes`, `createNote`, `importNoteFile`, `archiveNote`, `deleteNote` | `NoteController.java` (`/api/notes/*`) |
| **Note Reader & Editor (`/notes/:id`)** | `frontend/src/pages/NoteDetailPage.tsx` | `getNote`, `updateNote`, `deleteNote` | `NoteController.java` (`/api/notes/{id}`) |
| **Reviewers List (`/reviewers`)** | `frontend/src/pages/ReviewersPage.tsx` | `listReviewers`, `createReviewer`, `deleteReviewer` | `ReviewerController.java` (`/api/reviewers/*`) |
| **Reviewer Study Guide (`/reviewers/:id`)** | `frontend/src/pages/ReviewerDetailPage.tsx` | `getReviewer`, `updateReviewer`, `deleteReviewer` | `ReviewerController.java` (`/api/reviewers/{id}`) |
| **Quizzes List & Builder (`/quizzes`)** | `frontend/src/pages/QuizzesPage.tsx` | `listQuizzes`, `createQuiz`, `listAttempts`, `deleteQuiz` | `QuizController.java` & `QuizAttemptController.java` |
| **Taking a Quiz (`/quizzes/:id/take`)** | `frontend/src/pages/QuizTakePage.tsx` | `getQuiz`, `submitQuizAttempt` | `QuizController.get()` & `QuizController.submit()` |
| **Past Attempt Review (`/attempts/:id`)** | `frontend/src/pages/AttemptDetailPage.tsx` | `getAttempt`, `getQuiz` | `QuizAttemptController.get()` & `QuizController.get()` |
| **Flashcards & 3D Flip Mode (`/flashcards`)** | `frontend/src/pages/FlashcardsPage.tsx` | `listFlashcards`, `getFlashcardProgress`, `createFlashcard`, `reviewFlashcard` | `FlashcardController.java` (`/api/flashcards/*`) |

---

## 3. Complete Frontend Map (`frontend/src/`)

### Entry & Routing
- `src/main.tsx` — Mounts React 18 into `#root` and wraps `<App />` in `<BrowserRouter>`.
- `src/App.tsx` — Central React Router table (`<Routes>`, `<Route>`, `<ProtectedRoute>`, `<AppLayout>`).
- `src/index.css` — Tailwind directives, warm paper/forest base theme, and slide/modal/flip CSS animations.

### State Management & Custom Hooks
- `src/context/AuthContext.tsx` — Global login state (`user`, `loading`, `login`, `register`, `logout`) using `createContext` + `useContext`.
- `src/hooks/useAsyncData.ts` — Reusable data-fetching hook managing `data`, `loading`, `error`, `reload()`, and `AbortController` cleanup.
- `src/hooks/useDebounce.ts` — Delays search input updates by 200ms so filtering stays smooth.

### REST API Layer & Types
- `src/types/api.ts` — TypeScript interfaces mirroring every Spring Boot DTO 1-to-1.
- `src/api/client.ts` — Single `apiRequest()` wrapper around `fetch()`: handles `credentials: 'include'`, automatic `GET /api/auth/csrf` token fetch, JSON parsing, `ApiError`, and 401 session expiry.
- `src/api/auth.api.ts` — `/api/auth/me`, `/login`, `/register`, `/logout`.
- `src/api/notes.api.ts` — `/api/notes`, `/api/notes/{id}`, `/archive`, `/restore`, `/import`.
- `src/api/reviewers.api.ts` — `/api/reviewers`, `/api/reviewers/{id}`.
- `src/api/quizzes.api.ts` — `/api/quizzes`, `/api/quizzes/{id}`, `/attempts`, `/api/attempts/{id}`.
- `src/api/flashcards.api.ts` — `/api/flashcards`, `/progress`, `/{id}/review`.

### Reusable UI Kit (`src/components/ui/`)
- `Brand.tsx` — Original Memoria continuous-line SVG logo + `memoria.` serif wordmark.
- `Button.tsx` — Rounded pill buttons (`primary`, `secondary`, `ghost`, `danger`) with hover/press motion.
- `Card.tsx` — Elevated `#FFFFF9` rounded-3xl cards with optional interactive hover lift.
- `Input.tsx` — Styled `Input` and `TextArea` form controls.
- `Badge.tsx` — Soft semantic status pills (`neutral`, `blue`, `green`, `orange`, `red`).
- `Modal.tsx` — Frosted-backdrop dialog with Escape-key dismissal (`useEffect`).
- `MarkdownViewer.tsx` — Zero-dependency renderer for Markdown + Memoria directives (`:::definition`, `:::card`, `:::columns`, `:::details`, `:::note`, `:::warning`).
- `EmptyState.tsx` / `ErrorBanner.tsx` — Consistent empty-list and API-error displays.

---

## 4. Backend Map (`backend/src/main/java/com/csit321g1/lukydizy/memoria/`)

Every feature follows the exact same **5-file Spring Boot layered pattern**:

1. **`*Controller.java`** — HTTP routes (`@GetMapping`, `@PostMapping`, `@PutMapping`, `@DeleteMapping`).
2. **`*Dto.java`** — Java `record` classes defining the exact JSON request/response payloads.
3. **`*Service.java`** — Business logic, validation, and user ownership enforcement (`CurrentUser.id()`).
4. **`*Repository.java`** — Spring Data JPA interface executing SQL against PostgreSQL.
5. **`*Entity.java`** — `@Entity` class mapped to a PostgreSQL table (`users`, `notes`, `reviewers`, `quizzes`, `quiz_attempts`, `flashcards`, `flashcard_reviews`).

Core folders to know:
- `auth/` — `AuthController.java` (login, register, CSRF, current session)
- `shared/security/` — `SecurityConfig.java` (CORS, CSRF, session cookies, route auth rules) & `CurrentUser.java`
- `shared/error/` — `ApiExceptionHandler.java` (turns Java exceptions into `{ "error": "..." }` JSON)
- `notes/` — `NoteController`, `NoteService`, `NoteRepository`, `NoteEntity`, `NoteDto`, `NoteFileExtractor`
- `reviewers/` — `ReviewerController`, `ReviewerService`, `ReviewerRepository`, `ReviewerEntity`, `ReviewerDto`
- `quizzes/` — `QuizController`, `QuizService`, `QuizRepository`, `QuizEntity`, `QuizDto`, `StructuredQuizGrader`
- `attempts/` — `QuizAttemptController`, `QuizAttemptService`, `QuizAttemptRepository`, `QuizAttemptEntity`, `QuizAttemptDto`
- `flashcards/` — `FlashcardController`, `FlashcardService`, `FlashcardRepository`, `FlashcardEntity`, `SpacedRepetitionScheduler`

---

## 5. Step-by-Step Traces (For Live Q&A)

### Trace A: What happens when the Home Dashboard loads?
1. User visits `/dashboard` → `ProtectedRoute.tsx` checks `useAuth()`.
2. `DashboardPage.tsx` mounts → `useAsyncData(fetchDashboardSnapshot, [])` runs inside `useEffect`.
3. `Promise.all(...)` fires 5 parallel `GET` requests through `src/api/client.ts` (`fetch` with `credentials: 'include'`).
4. Vite proxies `/api/*` → Spring Boot `:8080`.
5. Each Controller calls its Service → Repository → PostgreSQL `SELECT` filtered by `CurrentUser.id()`.
6. JSON returns → `useAsyncData` calls `setData(result)` → React re-renders the 4 live stat cards, Recent Notes, and Recent Quiz Scores.

### Trace B: What happens when a student submits a Quiz?
1. Student answers questions in `QuizTakePage.tsx` (`useState` stores `answers` map).
2. Clicking **Submit Quiz** calls `submitQuizAttempt(id, { answers })` in `src/api/quizzes.api.ts`.
3. `apiPost()` in `src/api/client.ts` first fetches `GET /api/auth/csrf`, attaches `X-CSRF-TOKEN`, and sends `POST /api/quizzes/{id}/attempts`.
4. `QuizController.submit()` → `QuizService.submit()` grades each answer using `StructuredQuizGrader.correct(...)` and saves a `QuizAttemptEntity` row in PostgreSQL.
5. Backend returns `AttemptResponse` JSON (`score`, `totalQuestions`, `percentage`) → `setResult(graded)` switches the UI to the score screen.

---

## 6. Safe 10-Second Live Modifications (Q&A Requirement #8)

If the evaluator asks *"Modify something in the code and show the result"*:
- **Change a button label or heading**: Edit `Welcome back` in `frontend/src/pages/DashboardPage.tsx` (Vite HMR updates the browser instantly without reload).
- **Change a badge threshold**: In `DashboardPage.tsx` or `QuizzesPage.tsx`, change `pct >= 75 ? 'green' : ...` to `pct >= 80`.
- **Change search debounce speed**: In `frontend/src/pages/NotesPage.tsx`, change `useDebounce(searchText, 200)` to `500`.
- **Change recent items limit**: In `frontend/src/pages/DashboardPage.tsx`, change `data.notes.slice(0, 4)` to `slice(0, 6)`.
