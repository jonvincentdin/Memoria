/**
 * ============================================================================
 * FILE: src/components/layout/ProtectedRoute.tsx
 * PURPOSE:
 *   Route Guard component for React Router.
 *   Prevents unauthenticated visitors from accessing private study pages
 *   (`/dashboard`, `/notes`, `/reviewers`, `/quizzes`, `/flashcards`).
 *
 * REACT CONCEPTS USED:
 *   - useAuth() (useContext) : Reads global `user` and `loading` state.
 *   - <Navigate />           : Redirects to `/login` when `user` is null.
 *   - <Outlet />             : Renders the matched nested route when authenticated.
 * ============================================================================
 */

import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

/**
 * Checks authentication status before rendering child routes.
 * While `GET /api/auth/me` is still resolving, displays a centered spinner.
 */
export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F5F7]">
        <div className="flex items-center gap-2.5 text-[14px] text-[#6E6E73]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0071E3]" />
          <span>Loading your workspace…</span>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <Outlet />
}
