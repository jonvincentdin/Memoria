/**
 * ============================================================================
 * FILE: src/components/layout/AppLayout.jsx
 * PURPOSE:
 *   Main application shell for authenticated pages.
 *   Preserves Memoria's frosted top pill-nav bar and mobile bottom tab bar
 *   organized into 4 hubs (Home, Library, Progress, Collaborate), global search,
 *   notifications bell, theme toggle, user menu, and a persistent lower-right
 *   expandable Pomodoro Timer.
 *
 * REACT CONCEPTS USED:
 *   - NavLink / Outlet / useLocation / useNavigate (react-router-dom)
 *   - useAuth() (useContext)  : Displays user name and triggers `logout()`.
 *   - useTheme() (useContext) : Toggles Light/Dark theme from the header/mobile sheet.
 *   - useEffect / useRef      : Registers Cmd+K shortcut, polls unread notifications,
 *                               and closes dropdowns on outside click or navigation.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/notifications -> NotificationController.list() (unread badge count)
 *   - POST /api/auth/logout   -> SecurityConfig.java (via AuthContext.logout)
 * ============================================================================
 */

import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Archive,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Compass,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  Star,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { listNotifications } from '@/api/notifications.api'
import { Brand } from '@/components/ui/Brand'
import { CommandSearchModal } from '@/components/layout/CommandSearchModal'
import { PomodoroTimer } from '@/components/study/PomodoroTimer'
import { cn } from '@/lib/format'

const PRIMARY_NAV = [
  {
    to: '/dashboard',
    label: 'Home',
    icon: LayoutGrid,
    matches: (p) => p === '/dashboard',
  },
  {
    to: '/library',
    label: 'Library',
    icon: BookOpen,
    matches: (p) =>
      [
        '/library',
        '/notes',
        '/reviewers',
        '/quizzes',
        '/attempts',
        '/flashcards',
        '/study',
        '/favorites',
        '/archive',
        '/search',
      ].some((prefix) => p === prefix || p.startsWith(`${prefix}/`)),
  },
  {
    to: '/books',
    label: 'Collections',
    icon: BookMarked,
    matches: (p) =>
      ['/books', '/notebooks'].some((prefix) => p === prefix || p.startsWith(`${prefix}/`)),
  },
  {
    to: '/progress',
    label: 'Progress',
    icon: BarChart3,
    matches: (p) => p === '/progress' || p.startsWith('/progress/'),
  },
  {
    to: '/shared',
    label: 'Collaborate',
    icon: Users,
    matches: (p) =>
      ['/shared', '/workspaces'].some((prefix) => p === prefix || p.startsWith(`${prefix}/`)),
  },
]

const MOBILE_NAV = PRIMARY_NAV.filter((item) => item.to !== '/progress')

const MOBILE_MORE_LINKS = [
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/notebooks', label: 'Notebooks', icon: NotebookPen },
  { to: '/workspaces', label: 'Workspaces', icon: Users },
  { to: '/favorites', label: 'Favorites', icon: Star },
  { to: '/archive', label: 'Archive', icon: Archive },
  { to: '/search', label: 'Search Everything', icon: Search },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings & Preferences', icon: Settings },
  { to: '/walkthrough', label: 'Walkthrough & Help', icon: Compass },
  { to: '/onboarding', label: 'Quick Setup Guide', icon: Sparkles },
]

/**
 * Wraps all private study pages with persistent navigation, search, notifications,
 * Pomodoro timer, and sign-out controls.
 */
export function AppLayout() {
  const { user, logout } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const [searchOpen, setSearchOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const userMenuRef = useRef(null)

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const loadUnread = () => {
      listNotifications(controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setUnreadCount(Number(res?.unreadCount || 0))
          }
        })
        .catch(() => {})
    }
    loadUnread()

    const onUpdated = () => loadUnread()
    window.addEventListener('memoria:notifications-updated', onUpdated)
    return () => {
      controller.abort()
      window.removeEventListener('memoria:notifications-updated', onUpdated)
    }
  }, [location.pathname])

  useEffect(() => {
    setUserMenuOpen(false)
    setMobileMoreOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!userMenuOpen) return
    const onClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [userMenuOpen])

  async function handleSignOut() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-paper pb-28 md:pb-16">
      {/* Frosted translucent top navigation bar */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Brand to="/dashboard" compact />

          {/* Desktop grouped pill navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 rounded-full bg-surfaceMuted p-1"
          >
            {PRIMARY_NAV.map(({ to, label, icon: Icon, matches }) => {
              const active = matches(location.pathname)
              return (
                <NavLink
                  key={to}
                  to={to}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium',
                    'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96]',
                    active
                      ? 'bg-surface text-ink shadow-sm'
                      : 'text-inkSoft hover:bg-surface/60 hover:text-ink',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              )
            })}
          </nav>

          {/* Right utility icons: Search, Notifications bell, Theme toggle, User menu */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              title="Search"
              className="flex h-9 items-center gap-2 rounded-full border border-line bg-surfaceMuted/70 px-3.5 text-[13px] font-medium text-inkSoft transition-all duration-150 hover:bg-surfaceMuted hover:text-ink active:scale-[0.95] lg:min-w-[144px]"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">Search…</span>
            </button>

            <Link
              to="/notifications"
              aria-label="Notifications"
              title="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-full text-inkSoft transition-all duration-150 hover:bg-surfaceMuted hover:text-ink active:scale-[0.95]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-action px-1 text-[10px] font-semibold text-actionForeground">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-9 w-9 items-center justify-center rounded-full text-inkSoft transition-all duration-150 hover:bg-surfaceMuted hover:text-ink active:scale-[0.95]"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* User dropdown */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex h-9 items-center gap-1.5 rounded-full bg-accentSoft px-3 text-[13px] font-medium text-ink transition-all duration-150 hover:brightness-95 active:scale-[0.96]"
              >
                <span className="max-w-[110px] truncate">{user?.name || user?.email}</span>
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-sheet animate-modal-enter"
                >
                  <div className="border-b border-line px-3 py-2">
                    <p className="truncate text-[13px] font-semibold text-ink">{user?.name}</p>
                    <p className="truncate text-[12px] text-inkSoft">{user?.email}</p>
                  </div>
                  <div className="py-1 space-y-0.5">
                    <Link
                      to="/settings"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink hover:bg-surfaceMuted"
                    >
                      <Settings className="h-4 w-4 text-inkSoft" />
                      <span>Settings & Preferences</span>
                    </Link>
                    <Link
                      to="/walkthrough"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink hover:bg-surfaceMuted"
                    >
                      <Compass className="h-4 w-4 text-inkSoft" />
                      <span>Walkthrough & Help</span>
                    </Link>
                    <Link
                      to="/onboarding"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-ink hover:bg-surfaceMuted"
                    >
                      <Sparkles className="h-4 w-4 text-inkSoft" />
                      <span>Quick Setup</span>
                    </Link>
                  </div>
                  <div className="border-t border-line pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-danger hover:bg-danger/10"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Active route content */}
      <main key={location.pathname} className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 animate-page-enter">
        <Outlet />
      </main>

      {/* Mobile iPhone-style floating bottom tab bar */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-4 left-4 right-4 z-30 flex items-center justify-around rounded-full border border-line bg-surface/90 px-2 py-2 shadow-sheet backdrop-blur-xl md:hidden"
      >
        {MOBILE_NAV.map(({ to, label, icon: Icon, matches }) => {
          const active = matches(location.pathname)
          return (
            <NavLink
              key={to}
              to={to}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-all duration-150 active:scale-90',
                active ? 'text-action scale-105' : 'text-inkFaint hover:text-ink',
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          )
        })}
        <button
          type="button"
          onClick={() => setMobileMoreOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-inkFaint transition-all duration-150 hover:text-ink active:scale-90"
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Sheet */}
      {mobileMoreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-panel/45 backdrop-blur-sm animate-backdrop-enter md:hidden"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-[28px] border-t border-line bg-surface p-5 pb-8 shadow-sheet animate-modal-enter"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[16px] font-semibold text-ink">More pages</p>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
                className="rounded-full bg-surfaceMuted p-2 text-inkSoft"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MOBILE_MORE_LINKS.map(({ to, label, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  className="flex items-center gap-2.5 rounded-2xl border border-line bg-surfaceMuted/60 px-3.5 py-3 text-[13px] font-medium text-ink"
                >
                  <Icon className="h-4 w-4 shrink-0 text-action" />
                  <span className="truncate">{label}</span>
                </Link>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-2 rounded-full bg-surfaceMuted px-4 py-2 text-[13px] font-medium text-ink"
              >
                {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 rounded-full bg-danger/10 px-4 py-2 text-[13px] font-medium text-danger"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent floating expandable Pomodoro Timer */}
      <PomodoroTimer />

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  )
}
