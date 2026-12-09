/**
 * ============================================================================
 * FILE: src/pages/FavoritesPage.jsx
 * PURPOSE:
 *   Dedicated Favorites view (`/favorites`) showing starred Notes, Reviewers,
 *   and Quizzes with one-click unfavorite and quick navigation.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData / useWorkbenchMeta : Fetches items and star flags.
 *   - useMemo                         : Filters only favorited resources.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/notes?archived=false
 *   - GET /api/reviewers
 *   - GET /api/quizzes
 *   - GET/PUT /api/workbench/resourceMeta
 * ============================================================================
 */

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, FileText, HelpCircle, Star } from 'lucide-react'
import { listNotes } from '@/api/notes.api'
import { listReviewers } from '@/api/reviewers.api'
import { listQuizzes } from '@/api/quizzes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useWorkbenchMeta } from '@/hooks/useWorkbenchMeta'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { FavoriteButton } from '@/components/library/FavoriteButton'
import { formatDate, excerpt } from '@/lib/format'

async function fetchAll(signal) {
  const [notes, reviewers, quizzes] = await Promise.all([
    listNotes(false, signal),
    listReviewers(signal),
    listQuizzes(signal),
  ])
  return { notes, reviewers, quizzes }
}

/**
 * Renders the user's starred study materials.
 */
export function FavoritesPage() {
  const { data, loading, error, reload } = useAsyncData(fetchAll, [])
  const { isFavorite, toggleFavorite, loading: metaLoading } = useWorkbenchMeta()

  const favorites = useMemo(() => {
    if (!data) return []
    const items = [
      ...data.notes.map((n) => ({
        key: `NOTE-${n.id}`,
        resourceType: 'NOTE',
        id: n.id,
        title: n.title,
        excerpt: excerpt(n.content, 120),
        date: n.createdAt,
        label: 'Note',
        tone: 'blue',
        to: `/notes/${n.id}`,
        icon: FileText,
      })),
      ...data.reviewers.map((r) => ({
        key: `REVIEWER-${r.id}`,
        resourceType: 'REVIEWER',
        id: r.id,
        title: r.title,
        excerpt: excerpt(r.content, 120),
        date: r.createdAt,
        label: r.style || 'Reviewer',
        tone: 'green',
        to: `/reviewers/${r.id}`,
        icon: BookOpen,
      })),
      ...data.quizzes.map((q) => ({
        key: `QUIZ-${q.id}`,
        resourceType: 'QUIZ',
        id: q.id,
        title: q.title,
        excerpt: `${q.questions.length} questions`,
        date: q.createdAt,
        label: 'Quiz',
        tone: 'orange',
        to: `/quizzes/${q.id}/take`,
        icon: HelpCircle,
      })),
    ]
    return items.filter((item) => isFavorite(item.resourceType, item.id))
  }, [data, isFavorite])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
          Favorites
        </h1>
        <p className="mt-1 text-[15px] text-inkSoft">
          Starred notes, study guides, and quizzes pinned for quick access.
        </p>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading || metaLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, idx) => (
            <div key={idx} className="h-40 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" />}
          title="No favorites yet"
          description="Tap the star button on any note, reviewer, or quiz to keep it pinned here."
          action={
            <Link
              to="/library"
              className="rounded-full bg-action px-5 py-2.5 text-[14px] font-medium text-actionForeground"
            >
              Browse Library
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {favorites.map((item) => {
            const Icon = item.icon
            return (
              <Card key={item.key} interactive className="flex flex-col justify-between gap-4">
                <Link to={item.to} className="block space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-surfaceMuted text-action">
                        <Icon className="h-4 w-4" />
                      </div>
                      <Badge tone={item.tone}>{item.label}</Badge>
                    </div>
                    <FavoriteButton
                      active
                      onClick={() => void toggleFavorite(item.resourceType, item.id)}
                    />
                  </div>
                  <h2 className="text-[17px] font-semibold text-ink">{item.title}</h2>
                  <p className="line-clamp-3 text-[13px] text-inkSoft">{item.excerpt}</p>
                </Link>
                <p className="border-t border-line pt-3 text-[12px] text-inkFaint">
                  {formatDate(item.date)}
                </p>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
