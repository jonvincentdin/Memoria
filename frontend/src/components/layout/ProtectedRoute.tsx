/**
 * ============================================================================
 * FILE: src/components/layout/ProtectedRoute.tsx
 * PURPOSE:
 *   Route Guard component for React Router.
 *   Prevents unauthenticated visitors from accessing private study pages.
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
 */
export function ProtectedRoute() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7EF]">
        <div className="flex items-center gap-2.5 text-[14px] text-[#515F53]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2B4837]" />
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
