/**
 * ============================================================================
 * FILE: src/components/layout/AppLayout.tsx
 * PURPOSE:
 *   Main application shell for authenticated pages.
 *   Features an Apple-style translucent frosted top navigation bar on desktop,
 *   an iPhone-style floating bottom tab bar on mobile, and React Router's
 *   `<Outlet />` where the active page renders.
 *
 * REACT CONCEPTS USED:
 *   - NavLink / Outlet / useNavigate (react-router-dom) : Declarative navigation
 *     with automatic active-route highlighting.
 *   - useAuth() (useContext) : Displays user name and triggers `logout()`.
 * ============================================================================
 */

import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  LayoutGrid,
  LogOut,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { cn } from '@/lib/format'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home', icon: LayoutGrid },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/reviewers', label: 'Reviewers', icon: BookOpen },
  { to: '/quizzes', label: 'Quizzes', icon: HelpCircle },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
] as const

/**
 * Wraps all private study pages with persistent navigation and sign-out controls.
 */
export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  /**
   * Signs the user out via `POST /api/auth/logout` and navigates back to `/login`.
   */
  async function handleSignOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] pb-24 md:pb-12">
      {/* Frosted glass top navigation bar (Apple website / macOS style) */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          {/* Brand mark */}
          <NavLink
            to="/dashboard"
            className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1D1D1F] text-white">
              <Sparkles className="h-4 w-4" />
            </span>
            <span>Memoria</span>
          </NavLink>

          {/* Desktop pill navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 rounded-full bg-black/[0.04] p-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-150',
                    isActive
                      ? 'bg-white text-[#1D1D1F] shadow-sm'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]',
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* User pill + Sign out */}
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block max-w-[140px] truncate rounded-full bg-black/[0.04] px-3 py-1.5 text-[13px] font-medium text-[#1D1D1F]">
              {user?.name || user?.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#6E6E73] hover:bg-black/[0.05] hover:text-[#1D1D1F] transition-colors"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Active route content */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      {/* Mobile iPhone-style floating bottom tab bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-4 left-4 right-4 z-30 flex items-center justify-around rounded-full border border-black/[0.08] bg-white/85 px-2 py-2 shadow-sheet backdrop-blur-xl md:hidden"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors',
                isActive ? 'text-[#0071E3]' : 'text-[#6E6E73]',
              )
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
