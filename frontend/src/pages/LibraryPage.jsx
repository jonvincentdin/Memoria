/**
 * ============================================================================
 * FILE: src/pages/LibraryPage.jsx
 * PURPOSE:
 *   Unified Knowledge Library (`/library`) combining active Notes, Reviewers,
 *   and Quizzes with type filters, tag filters, favorites toggle, and search.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData / useDebounce / useWorkbenchMeta : Loads library & metadata.
 *   - useState / useMemo : Filters and sorts items client-side by type, tag, star, query.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/notes?archived=false
 *   - GET /api/reviewers
 *   - GET /api/quizzes
 *   - GET/POST/PUT /api/workbench/{resourceMeta,tag}
 * ============================================================================
 */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, FileText, HelpCircle, Library, Search, Star, Tag } from 'lucide-react'
import { listNotes } from '@/api/notes.api'
import { listReviewers } from '@/api/reviewers.api'
import { listQuizzes } from '@/api/quizzes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDebounce } from '@/hooks/useDebounce'
import { useWorkbenchMeta } from '@/hooks/useWorkbenchMeta'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { FavoriteButton } from '@/components/library/FavoriteButton'
import { cn, formatDate, excerpt } from '@/lib/format'

async function fetchLibrary(signal) {
  const [notes, reviewers, quizzes] = await Promise.all([
    listNotes(false, signal),
    listReviewers(signal),
    listQuizzes(signal),
  ])
  return { notes, reviewers, quizzes }
}

/**
 * Renders the unified Library hub across Notes, Reviewers, and Quizzes.
 */
export function LibraryPage() {
  const { data, loading, error, reload } = useAsyncData(fetchLibrary, [])
  const { allTagNames, isFavorite, toggleFavorite, getTags } = useWorkbenchMeta()

  const [typeFilter, setTypeFilter] = useState('ALL')
  const [selectedTag, setSelectedTag] = useState('')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [searchText, setSearchText] = useState('')
  const debouncedSearch = useDebounce(searchText, 180)

  const items = useMemo(() => {
    if (!data) return []
    const all = [
      ...data.notes.map((n) => ({
        key: `NOTE-${n.id}`,
        resourceType: 'NOTE',
        id: n.id,
        title: n.title,
        excerpt: excerpt(n.content, 130),
        date: n.createdAt,
        badge: n.sourceFilename ? 'Imported' : 'Note',
        tone: 'blue',
        to: `/notes/${n.id}`,
        icon: FileText,
      })),
      ...data.reviewers.map((r) => ({
        key: `REVIEWER-${r.id}`,
        resourceType: 'REVIEWER',
        id: r.id,
        title: r.title,
        excerpt: excerpt(r.content, 130),
        date: r.createdAt,
        badge: r.style || 'Reviewer',
        tone: 'green',
        to: `/reviewers/${r.id}`,
        icon: BookOpen,
      })),
      ...data.quizzes.map((q) => ({
        key: `QUIZ-${q.id}`,
        resourceType: 'QUIZ',
        id: q.id,
        title: q.title,
        excerpt: `${q.questions.length} question${q.questions.length === 1 ? '' : 's'} · ${q.mode}`,
        date: q.createdAt,
        badge: 'Quiz',
        tone: 'orange',
        to: `/quizzes/${q.id}/take`,
        icon: HelpCircle,
      })),
    ]

    return all
      .filter((item) => {
        if (typeFilter !== 'ALL' && item.resourceType !== typeFilter) return false
        if (favoritesOnly && !isFavorite(item.resourceType, item.id)) return false
        if (selectedTag && !getTags(item.resourceType, item.id).includes(selectedTag)) return false
        const q = debouncedSearch.trim().toLowerCase()
        if (q && !item.title.toLowerCase().includes(q) && !item.excerpt.toLowerCase().includes(q)) {
          return false
        }
        return true
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }, [data, typeFilter, favoritesOnly, selectedTag, debouncedSearch, isFavorite, getTags])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
            Knowledge Library
          </h1>
          <p className="mt-1 text-[15px] text-inkSoft">
            Browse all your notes, study guides, and practice quizzes in one place.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/notes"
            className="rounded-full bg-action px-4 py-2 text-[13px] font-medium text-actionForeground shadow-sm hover:bg-actionHover"
          >
            Manage Notes
          </Link>
        </div>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {/* Search + Type + Tag filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-inkFaint" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter library items…"
              className="h-11 w-full rounded-full border border-line bg-surface pl-10 pr-4 text-[14px] text-ink placeholder:text-inkFaint focus:border-accentDark focus:outline-none focus:ring-4 focus:ring-accentDark/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-line bg-surface p-1">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'NOTE', label: 'Notes' },
              { id: 'REVIEWER', label: 'Reviewers' },
              { id: 'QUIZ', label: 'Quizzes' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
                  typeFilter === t.id
                    ? 'bg-action text-actionForeground'
                    : 'text-inkSoft hover:text-ink',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={cn(
              'inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[13px] font-medium transition-colors',
              favoritesOnly
                ? 'border-warning/40 bg-bookSoft text-warning'
                : 'border-line bg-surface text-inkSoft hover:text-ink',
            )}
          >
            <Star className={cn('h-3.5 w-3.5', favoritesOnly && 'fill-current')} />
            <span>Favorites</span>
          </button>
        </div>

        {allTagNames.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-inkFaint mr-1">
              <Tag className="h-3.5 w-3.5" />
              Tags:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className={cn(
                'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                selectedTag === ''
                  ? 'bg-accentSoft text-ink'
                  : 'bg-surfaceMuted text-inkSoft hover:text-ink',
              )}
            >
              Any
            </button>
            {allTagNames.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag((prev) => (prev === tag ? '' : tag))}
                className={cn(
                  'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                  selectedTag === tag
                    ? 'bg-action text-actionForeground'
                    : 'bg-surfaceMuted text-inkSoft hover:text-ink',
                )}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, idx) => (
            <div key={idx} className="h-44 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Library className="h-6 w-6" />}
          title="Nothing matches your filter"
          description="Try clearing a search or tag filter, or create a new note in your library."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon
            const tags = getTags(item.resourceType, item.id)
            const fav = isFavorite(item.resourceType, item.id)
            return (
              <Card key={item.key} interactive className="flex flex-col justify-between gap-4">
                <Link to={item.to} className="block space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surfaceMuted text-action">
                        <Icon className="h-4 w-4" />
                      </div>
                      <Badge tone={item.tone}>{item.badge}</Badge>
                    </div>
                    <FavoriteButton
                      active={fav}
                      onClick={() => void toggleFavorite(item.resourceType, item.id)}
                    />
                  </div>
                  <h2 className="text-[17px] font-semibold leading-snug text-ink">{item.title}</h2>
                  <p className="line-clamp-3 text-[13px] leading-relaxed text-inkSoft">
                    {item.excerpt}
                  </p>
                </Link>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                  <div className="flex flex-wrap gap-1">
                    {tags.slice(0, 3).map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-surfaceMuted px-2 py-0.5 text-[11px] font-medium text-inkSoft"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                  <span className="text-[12px] text-inkFaint">{formatDate(item.date)}</span>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
