/**
 * ============================================================================
 * FILE: src/App.jsx
 * PURPOSE:
 *   Root React component defining the entire client-side routing table using
 *   React Router v7 (`Routes`, `Route`, `Navigate`) wrapped in `<AuthProvider>`.
 *
 * PRESENTATION NOTE (React Routing & Navigation):
 *   - Public routes (`/`, `/login`, `/register`) are accessible to anyone.
 *   - Private routes are nested inside `<ProtectedRoute />` (auth guard) and
 *     `<AppLayout />` (persistent frosted top bar + mobile bottom tab bar).
 *   - Dynamic route parameters (`/notes/:id`, `/reviewers/:id`, `/quizzes/:id/take`)
 *     are read inside each detail page using `useParams()`.
 *   - Any unknown URL falls back safely to `/`.
 * ============================================================================
 */

import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { NotesPage } from '@/pages/NotesPage'
import { NoteDetailPage } from '@/pages/NoteDetailPage'
import { ReviewersPage } from '@/pages/ReviewersPage'
import { ReviewerDetailPage } from '@/pages/ReviewerDetailPage'
import { QuizzesPage } from '@/pages/QuizzesPage'
import { QuizTakePage } from '@/pages/QuizTakePage'
import { AttemptDetailPage } from '@/pages/AttemptDetailPage'
import { FlashcardsPage } from '@/pages/FlashcardsPage'

/**
 * Configures global AuthContext and all public/protected application routes.
 */
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected Workspace Routes (requires valid Spring Boot session) */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/notes" element={<NotesPage />} />
            <Route path="/notes/:id" element={<NoteDetailPage />} />
            <Route path="/reviewers" element={<ReviewersPage />} />
            <Route path="/reviewers/:id" element={<ReviewerDetailPage />} />
            <Route path="/quizzes" element={<QuizzesPage />} />
            <Route path="/quizzes/:id/take" element={<QuizTakePage />} />
            <Route path="/attempts/:id" element={<AttemptDetailPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
          </Route>
        </Route>

        {/* Fallback for unknown URLs */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
