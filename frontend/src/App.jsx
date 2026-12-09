/**
 * ============================================================================
 * FILE: src/App.jsx
 * PURPOSE:
 *   Root React component defining the entire client-side routing table using
 *   React Router v7 (`Routes`, `Route`, `Navigate`) wrapped in `<AuthProvider>`,
 *   `<ThemeProvider>`, and `<ToastProvider>`.
 *
 * PRESENTATION NOTE (React Routing & Navigation):
 *   - Public routes (`/`, `/login`, `/register`, `/forgot-password`, `/reset-password`,
 *     `/verify-email`, `/guest`, `/walkthrough`, `/privacy-policy`, `/terms-of-service`,
 *     `/s/:token`, `/c/:slug`) are accessible to anyone.
 *   - Private routes are nested inside `<ProtectedRoute />` (auth guard) and
 *     `<AppLayout />` (persistent frosted top bar + mobile bottom tab bar).
 *   - Dynamic route parameters (`/notes/:id`, `/reviewers/:id`, `/quizzes/:id/take`,
 *     `/books/:id`, `/workspaces/:id`, etc.) are read inside each detail page via `useParams()`.
 *   - Any unknown URL falls back safely to `/`.
 * ============================================================================
 */

import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ThemeProvider } from '@/context/ThemeContext'
import { ToastProvider } from '@/context/ToastContext'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'

// Public Pages
import { LandingPage } from '@/pages/LandingPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { VerifyEmailPage } from '@/pages/VerifyEmailPage'
import { GuestPage } from '@/pages/GuestPage'
import { WalkthroughPage } from '@/pages/WalkthroughPage'
import { PrivacyPolicyPage } from '@/pages/PrivacyPolicyPage'
import { TermsOfServicePage } from '@/pages/TermsOfServicePage'
import { PublicSharePage } from '@/pages/PublicSharePage'
import { PublicBookPage } from '@/pages/PublicBookPage'

// Protected Pages
import { DashboardPage } from '@/pages/DashboardPage'
import { LibraryPage } from '@/pages/LibraryPage'
import { NotesPage } from '@/pages/NotesPage'
import { NoteDetailPage } from '@/pages/NoteDetailPage'
import { ReviewersPage } from '@/pages/ReviewersPage'
import { ReviewerDetailPage } from '@/pages/ReviewerDetailPage'
import { QuizzesPage } from '@/pages/QuizzesPage'
import { QuizTakePage } from '@/pages/QuizTakePage'
import { AttemptDetailPage } from '@/pages/AttemptDetailPage'
import { FavoritesPage } from '@/pages/FavoritesPage'
import { ArchivePage } from '@/pages/ArchivePage'
import { SearchPage } from '@/pages/SearchPage'
import { StudyHubPage } from '@/pages/StudyHubPage'
import { FlashcardsPage } from '@/pages/FlashcardsPage'
import { StudyReviewPage } from '@/pages/StudyReviewPage'
import { ProgressPage } from '@/pages/ProgressPage'
import { BooksPage } from '@/pages/BooksPage'
import { BookDetailPage } from '@/pages/BookDetailPage'
import { NotebooksPage } from '@/pages/NotebooksPage'
import { SharedPage } from '@/pages/SharedPage'
import { WorkspacesPage } from '@/pages/WorkspacesPage'
import { WorkspaceDetailPage } from '@/pages/WorkspaceDetailPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { OnboardingPage } from '@/pages/OnboardingPage'

/**
 * Configures global AuthContext, ThemeContext, ToastContext, and all routes.
 */
export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <ToastProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/guest" element={<GuestPage />} />
            <Route path="/walkthrough" element={<WalkthroughPage />} />
            <Route path="/walkthrough/:slug" element={<WalkthroughPage />} />
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms-of-service" element={<TermsOfServicePage />} />
            <Route path="/s/:token" element={<PublicSharePage />} />
            <Route path="/c/:slug" element={<PublicBookPage />} />

            {/* Protected Workspace Routes (requires valid Spring Boot session) */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/notes/:id" element={<NoteDetailPage />} />
                <Route path="/reviewers" element={<ReviewersPage />} />
                <Route path="/reviewers/:id" element={<ReviewerDetailPage />} />
                <Route path="/quizzes" element={<QuizzesPage />} />
                <Route path="/quizzes/:id/take" element={<QuizTakePage />} />
                <Route path="/quizzes/:id/results" element={<AttemptDetailPage />} />
                <Route path="/attempts/:id" element={<AttemptDetailPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/archive" element={<ArchivePage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/study" element={<StudyHubPage />} />
                <Route path="/flashcards" element={<FlashcardsPage />} />
                <Route path="/study/review" element={<StudyReviewPage />} />
                <Route path="/study/flashcards/:reviewerId" element={<StudyReviewPage />} />
                <Route path="/progress" element={<ProgressPage />} />
                <Route path="/books" element={<BooksPage />} />
                <Route path="/books/:id" element={<BookDetailPage />} />
                <Route path="/notebooks" element={<NotebooksPage />} />
                <Route path="/notebooks/:id" element={<BookDetailPage isNotebook />} />
                <Route path="/shared" element={<SharedPage />} />
                <Route path="/workspaces" element={<WorkspacesPage />} />
                <Route path="/workspaces/:id" element={<WorkspaceDetailPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/onboarding" element={<OnboardingPage />} />
              </Route>
            </Route>

            {/* Fallback for unknown URLs */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </ThemeProvider>
    </AuthProvider>
  )
}
