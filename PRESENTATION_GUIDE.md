# Memoria — CSIT340 Final Presentation & Q&A Defense Guide

Use this cheat sheet during the **15-minute presentation** (2 min Overview · 7 min Individual Technical · 1 min Summary · 5 min Q&A).

---

## 1. Clean Frontend File Structure (`frontend/src/`)

```text
frontend/src/
├── main.tsx                    # Mounts React 18 + <BrowserRouter>
├── App.tsx                     # Central React Router route table + <AuthProvider>
├── index.css                   # Tailwind CSS + Apple minimalist base styles
├── types/api.ts                # TypeScript interfaces matching Spring Boot DTOs 1-to-1
├── api/
│   ├── client.ts               # Core fetch() wrapper (CSRF token + session cookie + ApiError)
│   ├── auth.api.ts             # /api/auth/* (me, login, register, logout)
│   ├── notes.api.ts            # /api/notes/* (CRUD, archive/restore, file import)
│   ├── reviewers.api.ts        # /api/reviewers/* (CRUD linked to notes)
│   ├── quizzes.api.ts          # /api/quizzes/* & /api/attempts/* (CRUD, take, submit)
│   └── flashcards.api.ts       # /api/flashcards/* (CRUD, SM-2 review, progress)
├── context/
│   └── AuthContext.tsx         # Global auth state (createContext, useContext, useState, useEffect)
├── hooks/
│   ├── useAsyncData.ts         # Reusable REST data-fetching hook (data, loading, error, reload)
│   └── useDebounce.ts          # Debounces search input (useState + useEffect)
├── components/
│   ├── ui/                     # Apple-style UI kit (Button, Card, Input, Badge, Modal, EmptyState, ErrorBanner)
│   └── layout/
│       ├── AppLayout.tsx       # Frosted top nav bar + mobile bottom tab bar + <Outlet />
│       └── ProtectedRoute.tsx  # Route guard redirecting unauthenticated users to /login
└── pages/
    ├── LandingPage.tsx         # Public hero & 4 core pillars (/)
    ├── LoginPage.tsx           # Sign in (/login)
    ├── RegisterPage.tsx        # Create account (/register)
    ├── DashboardPage.tsx       # Live stats & recent activity (/dashboard)
    ├── NotesPage.tsx           # Notes library, search, archive toggle, create/import (/notes)
    ├── NoteDetailPage.tsx      # Single note editor (/notes/:id)
    ├── ReviewersPage.tsx       # Study guides list + create modal (/reviewers)
    ├── ReviewerDetailPage.tsx  # Study guide editor + linked note pills (/reviewers/:id)
    ├── QuizzesPage.tsx         # Quizzes list + quiz builder + attempt history (/quizzes)
    ├── QuizTakePage.tsx        # Interactive quiz taker & graded score (/quizzes/:id/take)
    └── FlashcardsPage.tsx      # Deck overview + 3D flip-card study mode (/flashcards)
```

---

## 2. Direct Answers to the 4 Common Q&A Questions

### Q1: "For that part of the UI, trace where the code is located and what hooks are used."

| UI Screen / Element | Frontend File | React Hooks Used |
| --- | --- | --- |
| **Top Nav Bar & Mobile Tab Bar** | `frontend/src/components/layout/AppLayout.tsx` | `useAuth()` (`useContext`), `useNavigate()` |
| **Route Protection (Auth Guard)** | `frontend/src/components/layout/ProtectedRoute.tsx` | `useAuth()` (`useContext`), `useLocation()` |
| **Global Login Session** | `frontend/src/context/AuthContext.tsx` | `createContext`, `useContext`, `useState`, `useEffect`, `useCallback`, `useMemo` |
| **Dashboard Live Cards** | `frontend/src/pages/DashboardPage.tsx` | `useAuth()`, `useAsyncData()` (wraps `useState`, `useEffect`, `useCallback`) |
| **Notes List, Search & Archive** | `frontend/src/pages/NotesPage.tsx` | `useState`, `useMemo`, `useRef`, `useAsyncData()`, `useDebounce()` |
| **Note Editor** | `frontend/src/pages/NoteDetailPage.tsx` | `useParams()`, `useNavigate()`, `useAsyncData()`, `useState`, `useEffect` |
| **Reviewers & Linked Notes** | `frontend/src/pages/ReviewersPage.tsx` | `useState`, `useAsyncData()` |
| **Quiz Builder & Attempts** | `frontend/src/pages/QuizzesPage.tsx` | `useState`, `useAsyncData()` |
| **Taking a Quiz & Score** | `frontend/src/pages/QuizTakePage.tsx` | `useParams()`, `useAsyncData()`, `useState` |
| **3D Flip Flashcards** | `frontend/src/pages/FlashcardsPage.tsx` | `useState`, `useAsyncData()` |
| **Modal Escape-Key Close** | `frontend/src/components/ui/Modal.tsx` | `useEffect` |

---

### Q2: "Did you use libraries for the frontend and what? (e.g., UI kit?)"

Check `frontend/package.json` — we intentionally kept the frontend lean with **zero heavy UI component kits** (no MUI, Chakra, or Ant Design). Instead, we built our own custom Apple-inspired minimalist UI kit in `frontend/src/components/ui/`:

- **React 18 (`react`, `react-dom`)** — Core component library and hooks.
- **React Router v7 (`react-router-dom`)** — Client-side routing (`BrowserRouter`, `Routes`, `Route`, `NavLink`, `Outlet`, `Navigate`, `useParams`, `useNavigate`).
- **Tailwind CSS (`tailwindcss`)** — Utility-first styling with custom Apple design tokens in `frontend/tailwind.config.ts`.
- **Lucide React (`lucide-react`)** — Clean, uniform vector icons.
- **`clsx` + `tailwind-merge`** — Safe conditional Tailwind class merging in `src/lib/format.ts`.
- **Vite (`vite`) + TypeScript (`typescript`)** — Dev server (with `/api` proxy to Spring Boot) and type safety.
- **Native `fetch()` API** — Used directly inside `src/api/client.ts` (no Axios needed).

---

### Q3: "For the Dashboard (or any live updated screen), where is the code in the frontend, how is the backend called, and what code calls it?"

1. **UI Component**: `frontend/src/pages/DashboardPage.tsx`
   - Calls `useAsyncData(fetchDashboardSnapshot, [])`.
   - `fetchDashboardSnapshot` runs `Promise.all([...])` calling 5 API functions simultaneously on mount (and whenever the user clicks **Refresh**):
     - `listNotes(false)` → `GET /api/notes?archived=false`
     - `listReviewers()` → `GET /api/reviewers`
     - `listQuizzes()` → `GET /api/quizzes`
     - `listAttempts()` → `GET /api/attempts`
     - `getFlashcardProgress()` → `GET /api/flashcards/progress`
2. **Custom Hook**: `frontend/src/hooks/useAsyncData.ts`
   - Runs the fetcher inside `useEffect`, manages `data`, `loading`, and `error` via `useState`, and cancels stale requests with `AbortController`.
3. **HTTP Transport Code**: `frontend/src/api/client.ts` → `apiRequest()`
   - Uses browser `fetch(path, { credentials: 'include', headers, method, body })`.
   - For writes (`POST`, `PUT`, `DELETE`), it first calls `GET /api/auth/csrf` and attaches the `X-CSRF-TOKEN` header.
   - Vite (`frontend/vite.config.ts`) proxies `/api/*` from `http://localhost:5173` to Spring Boot at `http://localhost:8080`.
   - If the backend returns an error (4xx/5xx), `apiRequest()` parses `{ "error": "..." }` into an `ApiError` and React renders `<ErrorBanner />`.

---

### Q4: "Where are the backend endpoints, what is the data structure, and where/when is database information fetched?"

All backend code lives under `backend/src/main/java/com/csit321g1/lukydizy/memoria/`:

| Feature | Controller (REST Endpoints) | DTO (JSON Data Structure) | Database Entity & JPA Repository |
| --- | --- | --- | --- |
| **Auth** | `auth/AuthController.java` (`/api/auth/csrf`, `/register`, `/login`, `/me`) & `shared/security/SecurityConfig.java` (`/api/auth/logout`) | `users/UserDto.java` (`LoginRequest`, `RegisterRequest`, `UserProfile`) | `users/UserEntity.java`, `users/UserRepository.java` |
| **Notes** | `notes/NoteController.java` (`GET/POST /api/notes`, `GET/PUT/DELETE /api/notes/{id}`, `POST /{id}/archive`, `POST /{id}/restore`, `POST /import`) | `notes/NoteDto.java` (`NoteRequest`, `NoteResponse`) | `notes/NoteEntity.java`, `notes/NoteRepository.java` |
| **Reviewers** | `reviewers/ReviewerController.java` (`GET/POST /api/reviewers`, `GET/PUT/DELETE /api/reviewers/{id}`) | `reviewers/ReviewerDto.java` (`ReviewerRequest`, `ReviewerResponse`) | `reviewers/ReviewerEntity.java`, `ReviewerRepository.java`, `ReviewerNoteRepository.java` |
| **Quizzes** | `quizzes/QuizController.java` (`GET/POST /api/quizzes`, `GET /{id}/take`, `POST /{id}/attempts`, `DELETE /{id}`) | `quizzes/QuizDto.java` (`QuizRequest`, `QuizResponse`, `QuizTakeResponse`) | `quizzes/QuizEntity.java`, `QuizRepository.java` |
| **Attempts** | `attempts/QuizAttemptController.java` (`GET /api/attempts`, `GET/DELETE /{id}`) | `attempts/QuizAttemptDto.java` (`AttemptResponse`, `AttemptSubmissionRequest`) | `attempts/QuizAttemptEntity.java`, `QuizAttemptRepository.java` |
| **Flashcards** | `flashcards/FlashcardController.java` (`GET/POST /api/flashcards`, `GET /progress`, `POST /{id}/review`, `DELETE /{id}`) | `flashcards/FlashcardDto.java` (`Request`, `Response`, `ReviewRequest`, `ProgressSummary`) | `flashcards/FlashcardEntity.java`, `FlashcardRepository.java`, `FlashcardReviewRepository.java` |

**Request-to-Database Flow (When is DB data fetched?):**
1. A React page mounts (e.g., `DashboardPage` or `NotesPage`) → `useEffect` inside `useAsyncData` fires.
2. `apiGet('/api/notes?archived=false')` sends an HTTP `GET` with the `JSESSIONID` cookie.
3. Spring Security (`SecurityConfig.java`) validates the session cookie and identifies the logged-in user ID (`CurrentUser`).
4. `NoteController.list()` delegates to `NoteService.list()`.
5. `NoteService` queries PostgreSQL via Spring Data JPA (`NoteRepository.findByUserIdAndArchivedOrderByCreatedAtDesc(...)`).
6. `NoteService` maps each `NoteEntity` row into a `NoteResponse` DTO record and returns JSON to React.
7. `useAsyncData` calls `setData(result)`, triggering a React re-render to display the live cards.
