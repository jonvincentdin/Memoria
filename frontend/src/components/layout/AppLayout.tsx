/**
 * ============================================================================
 * FILE: src/components/layout/AppLayout.tsx
 * PURPOSE:
 *   Main application shell for authenticated pages.
 *   Combines Memoria's original logo (`Brand`) and warm paper/forest palette
 *   with a minimalist frosted top pill-nav bar, iPhone-style bottom tab bar,
 *   tactile hover/click transitions, and smooth route entrance animations.
 *
 * REACT CONCEPTS USED:
 *   - NavLink / Outlet / useLocation / useNavigate (react-router-dom)
 *   - useAuth() (useContext) : Displays user name and triggers `logout()`.
 * ============================================================================
 */

import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  LayoutGrid,
  LogOut,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Brand } from '@/components/ui/Brand'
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
  const location = useLocation()

  /**
   * Signs the user out via `POST /api/auth/logout` and navigates back to `/login`.
   */
  async function handleSignOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-[#F7F7EF] pb-24 md:pb-12">
      {/* Frosted translucent top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-[#DDE0D2] bg-[#FFFFF9]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Brand to="/dashboard" />

          {/* Desktop pill navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 rounded-full bg-[#EFF0E4] p-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium',
                    'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96]',
                    isActive
                      ? 'bg-[#FFFFF9] text-[#22312B] shadow-sm'
                      : 'text-[#515F53] hover:bg-[#FFFFF9]/60 hover:text-[#22312B]',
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
            <span className="hidden sm:inline-block max-w-[140px] truncate rounded-full bg-[#E9EFD0] px-3 py-1.5 text-[13px] font-medium text-[#22312B]">
              {user?.name || user?.email}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#515F53] transition-all duration-150 hover:bg-[#EFF0E4] hover:text-[#22312B] active:scale-[0.95]"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Active route content with smooth entrance animation on navigation */}
      <main key={location.pathname} className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 animate-page-enter">
        <Outlet />
      </main>

      {/* Mobile iPhone-style floating bottom tab bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-4 left-4 right-4 z-30 flex items-center justify-around rounded-full border border-[#DDE0D2] bg-[#FFFFF9]/90 px-2 py-2 shadow-sheet backdrop-blur-xl md:hidden"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all duration-150 active:scale-90',
                isActive ? 'text-[#2B4837] scale-105' : 'text-[#636E5E] hover:text-[#22312B]',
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
