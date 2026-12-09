/**
 * ============================================================================
 * FILE: src/components/layout/SubNav.jsx
 * PURPOSE:
 *   Segmented pill sub-navigation bar rendered inside the Library,
 *   Collections, and Collaborate hub pages.
 * ============================================================================
 */

import { NavLink } from 'react-router-dom'
import {
  Archive,
  BookMarked,
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  Library,
  NotebookPen,
  Share2,
  Star,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/format'

export const LIBRARY_TABS = [
  { to: '/library', label: 'Everything', icon: Library, end: true },
  { to: '/notes', label: 'Notes', icon: FileText },
  { to: '/reviewers', label: 'Reviewers', icon: BookOpen },
  { to: '/quizzes', label: 'Quizzes', icon: HelpCircle },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/favorites', label: 'Favorites', icon: Star },
  { to: '/archive', label: 'Archive', icon: Archive },
]

export const COLLECTIONS_TABS = [
  { to: '/books', label: 'Books', icon: BookMarked },
  { to: '/notebooks', label: 'Notebooks', icon: NotebookPen },
]

export const COLLABORATE_TABS = [
  { to: '/shared', label: 'Shared with me', icon: Share2 },
  { to: '/workspaces', label: 'Workspaces', icon: Users },
]

/**
 * Renders a scrollable pill tab bar for section sub-routes.
 */
export function SubNav({ items, className }) {
  return (
    <nav
      aria-label="Section navigation"
      className={cn(
        'flex flex-wrap items-center gap-1 rounded-2xl border border-line bg-surface/80 p-1.5 shadow-card',
        className,
      )}
    >
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13px] font-medium transition-all duration-150 active:scale-[0.97]',
              isActive
                ? 'bg-action text-actionForeground shadow-sm'
                : 'text-inkSoft hover:bg-surfaceMuted hover:text-ink',
            )
          }
        >
          {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
