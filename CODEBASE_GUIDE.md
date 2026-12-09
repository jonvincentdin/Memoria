# Memoria — Codebase Navigation Guide

A fast-lookup map of the entire repository so any team member can jump to any file in **under 3 seconds** using **Cmd+P** (macOS) or **Ctrl+P** (Windows) during the CSIT340 presentation & Q&A.

---

## 1. Big Picture: How Everything Connects

```text
Browser (http://localhost:5173)
  │
  ▼
React UI Page (frontend/src/pages/*.jsx)
  │  uses React Hooks (useState, useEffect, useAsyncData, useAuth, useTheme, useParams)
  ▼
Frontend API Module (frontend/src/api/*.api.js)
  │  calls apiGet / apiPost / apiPut / apiPatch / apiDelete in src/api/client.js
  │  attaches JSESSIONID cookie + X-CSRF-TOKEN header (for POST/PUT/PATCH/DELETE)
  ▼
Vite Dev Proxy (frontend/vite.config.js)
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

| What's on Screen | Open This Frontend File | API Function Called | Backend Controller |
| --- | --- | --- | --- |
| **Landing Page (`/`)** | `frontend/src/pages/LandingPage.jsx` | `useAuth()`, `useTheme()` | `AuthController.java` |
| **Guest Sandbox (`/guest`)** | `frontend/src/pages/GuestPage.jsx` | `extractGuestFile()` in `guest.api.js` | `GuestController.java` |
| **Sign In / Recovery (`/login`, `/forgot-password`, `/reset-password`, `/verify-email`)** | `LoginPage.jsx`, `ForgotPasswordPage.jsx`, `ResetPasswordPage.jsx`, `VerifyEmailPage.jsx` | `loginUser()` / `account.api.js` | `AuthController.java` & `AccountRecoveryController.java` |
| **Create Account (`/register`) & Setup (`/onboarding`)** | `RegisterPage.jsx`, `OnboardingPage.jsx` | `registerUser()`, `updateSettings()` | `AuthController.java` & `WorkbenchController.java` |
| **Top Nav Bar, Cmd+K Search & Mobile Sheet** | `AppLayout.jsx`, `CommandSearchModal.jsx`, `SubNav.jsx` | `logoutUser()`, `listNotifications()` | `SecurityConfig.java` & `NotificationController.java` |
| **Route Protection (Auth Guard)** | `frontend/src/components/layout/ProtectedRoute.jsx` | `getCurrentUser()` via `AuthContext` | `AuthController.java` (`GET /api/auth/me`) |
| **Home Dashboard (`/dashboard`)** | `frontend/src/pages/DashboardPage.jsx` | `listNotes`, `listReviewers`, `listQuizzes`, `listAttempts`, `getFlashcardProgress`, `importNoteFile` | All 5 core feature controllers |
| **Library, Favorites, Archive & Search (`/library`, `/favorites`, `/archive`, `/search`)** | `LibraryPage.jsx`, `FavoritesPage.jsx`, `ArchivePage.jsx`, `SearchPage.jsx` | `notes.api.js`, `reviewers.api.js`, `quizzes.api.js`, `workbench.api.js` | `NoteController`, `ReviewerController`, `QuizController`, `WorkbenchController` |
| **Notes & Note Reader/Editor (`/notes`, `/notes/:id`)** | `NotesPage.jsx`, `NoteDetailPage.jsx`, `MarkdownEditor.jsx`, `ReadingToolsBar.jsx` | `notes.api.js`, `revisions.api.js`, `sharing.api.js`, `ai.api.js` | `NoteController`, `ResourceRevisionController`, `SharingController`, `AiController` |
| **Reviewers (`/reviewers`, `/reviewers/:id`)** | `ReviewersPage.jsx`, `ReviewerDetailPage.jsx` | `reviewers.api.js`, `revisions.api.js`, `sharing.api.js`, `ai.api.js` | `ReviewerController`, `ResourceRevisionController`, `SharingController`, `AiController` |
| **Quizzes, Builder & Taking (`/quizzes`, `/quizzes/:id/take`, `/attempts/:id`)** | `QuizzesPage.jsx`, `QuizTakePage.jsx`, `AttemptDetailPage.jsx` | `quizzes.api.js` (`startQuizAttempt`, `saveQuizAttemptDraft`, `submitQuizAttempt`) | `QuizController.java` & `QuizAttemptController.java` |
| **Study Hub, Flashcards, Queue & Progress (`/study`, `/flashcards`, `/study/review`, `/progress`)** | `StudyHubPage.jsx`, `FlashcardsPage.jsx`, `StudyReviewPage.jsx`, `ProgressPage.jsx`, `PomodoroTimer.jsx` | `flashcards.api.js`, `quizzes.api.js`, `workbench.api.js` | `FlashcardController`, `QuizAttemptController`, `WorkbenchController` |
| **Books, Notebooks, Shared & Public Links (`/books`, `/notebooks`, `/shared`, `/s/:token`, `/c/:slug`)** | `BooksPage.jsx`, `NotebooksPage.jsx`, `BookDetailPage.jsx`, `SharedPage.jsx`, `PublicSharePage.jsx`, `PublicBookPage.jsx` | `sharing.api.js`, `workbench.api.js` | `SharingController.java` & `WorkbenchController.java` |
| **Shared Workspaces (`/workspaces`, `/workspaces/:id`)** | `WorkspacesPage.jsx`, `WorkspaceDetailPage.jsx` | `workspaces.api.js` (ETag 304 polling + 409 lock) | `WorkspaceController.java` |
| **Settings & Notifications (`/settings`, `/notifications`)** | `SettingsPage.jsx`, `NotificationsPage.jsx` | `account.api.js`, `ai.api.js`, `workbench.api.js`, `notifications.api.js` | `AccountController`, `AiController`, `WorkbenchController`, `NotificationController` |
| **Walkthrough & Legal (`/walkthrough`, `/privacy-policy`, `/terms-of-service`)** | `WalkthroughPage.jsx`, `PrivacyPolicyPage.jsx`, `TermsOfServicePage.jsx` | Static guides & public routes | — |

---

## 3. Complete Frontend Map (`frontend/src/`)

### Entry & Routing
- `src/main.jsx` — Mounts React 18 into `#root` and wraps `<App />` in `<BrowserRouter>`.
- `src/App.jsx` — Central React Router table (`<AuthProvider>`, `<ThemeProvider>`, `<ToastProvider>`, `<Routes>`).
- `src/index.css` — Tailwind directives, Light warm-paper (`:root`) & Dark forest-charcoal (`.dark`) CSS custom properties, `.reduce-motion`, and slide/modal/flip CSS animations.

### State Management & Custom Hooks
- `src/context/AuthContext.jsx` — Global login state (`user`, `loading`, `login`, `register`, `logout`, `refreshUser`).
- `src/context/ThemeContext.jsx` — Appearance (`LIGHT`, `DARK`, `SYSTEM`), reduce-motion, compact-layout, tableView, and default quiz settings persisted in `localStorage` + `/api/workbench/userSettings`.
- `src/context/ToastContext.jsx` — Portal-mounted toast notification viewport (`useToast()`).
- `src/hooks/useAsyncData.js` — Reusable data-fetching hook managing `data`, `loading`, `error`, `reload()`, and `AbortController` cleanup.
- `src/hooks/useDebounce.js` — Delays search input updates so filtering stays smooth.
- `src/hooks/useWorkbenchMeta.js` — Favorites (`isFavorite`, `toggleFavorite`) and tags (`getTags`, `setResourceTags`, `createTag`) backed by `/api/workbench/resourceMeta` and `/api/workbench/tag`.

### REST API Layer (`src/api/`)
- `src/api/client.js` — `apiRequest()` wrapper handling `credentials: 'include'`, CSRF tokens (`GET /api/auth/csrf`), `ApiError` (with `.status` and `.data`), `apiGet`, `apiPost`, `apiPut`, `apiPatch`, `apiDelete`, and `401` session expiry events.
- `src/api/auth.api.js` — `/api/auth/me`, `/login`, `/register`, `/logout`.
- `src/api/account.api.js` — `/api/account` (`PATCH`, `DELETE`) and `/api/auth/{email-status,forgot-password,reset-password,verify-email,resend-verification}`.
- `src/api/ai.api.js` — `/api/ai/status`, `/api/ai/connections`, `/api/ai/general`.
- `src/api/notes.api.js` — `/api/notes`, `/api/notes/{id}`, `/archive`, `/restore`, `/import`.
- `src/api/reviewers.api.js` — `/api/reviewers`, `/api/reviewers/{id}`.
- `src/api/quizzes.api.js` — `/api/quizzes`, `/api/quizzes/{id}`, `/attempts/start`, `/attempts/{attemptId}`, `/attempts`, `/api/attempts/{id}`.
- `src/api/flashcards.api.js` — `/api/flashcards`, `/reviews`, `/progress`, `/{id}/review`.
- `src/api/revisions.api.js` — `/api/revisions` (list & restore snapshots).
- `src/api/notifications.api.js` — `/api/notifications` (list & mark read).
- `src/api/sharing.api.js` — `/api/share/*`, `/api/users/search`, `/api/public/*`.
- `src/api/workspaces.api.js` — `/api/workspaces/*` (ETag 304 polling & optimistic-lock saves).
- `src/api/workbench.api.js` — `/api/workbench/{kind}`.
- `src/api/guest.api.js` — `/api/guest/extract`.

### Reusable UI & Feature Components (`src/components/`)
- `ui/` — `Brand.jsx`, `Button.jsx`, `Card.jsx`, `Input.jsx`, `Badge.jsx`, `Modal.jsx`, `MarkdownViewer.jsx` (`EDIT-02`), `EmptyState.jsx`, `ErrorBanner.jsx`.
- `layout/` — `AppLayout.jsx`, `ProtectedRoute.jsx`, `SubNav.jsx`, `CommandSearchModal.jsx`.
- `editor/MarkdownEditor.jsx` — Zero-dependency Markdown + Memoria directive toolbar & split live preview (`EDIT-01`).
- `reading/ReadingToolsBar.jsx` — Table of Contents, Web Speech API Read Aloud TTS, Table Scroll/Cards toggle, and Fullscreen Focus Reader (`EDIT-03`).
- `ai/` — `AiSourceSelect.jsx`, `AiNoteModal.jsx`, `AiRepromptModal.jsx`.
- `library/` — `FavoriteButton.jsx`, `TagManager.jsx`, `RevisionHistoryModal.jsx`.
- `sharing/ShareDialog.jsx` — Direct email invite (`VIEW`/`EDIT`) + public `/s/:token` link management.
- `study/PomodoroTimer.jsx` — Focus/Break timer logging completed sessions to `workbench/studySession`.

---

## 4. Backend Map (`backend/src/main/java/com/csit321g1/lukydizy/memoria/`)

Every feature follows Spring Boot's layered controller/service/repository/entity pattern with session + CSRF security and `CurrentUser.id()` ownership checks:
- `auth/` — `AuthController`, `AccountRecoveryController`
- `users/` — `AccountController`, `UserController`
- `notes/`, `reviewers/`, `quizzes/`, `attempts/`, `flashcards/`
- `ai/`, `revisions/`, `notifications/`, `sharing/`, `workspaces/`, `workbench/`, `guest/`
