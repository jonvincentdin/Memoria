/**
 * ============================================================================
 * FILE: src/pages/SharedPage.jsx
 * PURPOSE:
 *   Lists Notes, Reviewers, Quizzes, and Books shared with the signed-in user
 *   (`GET /api/share/incoming`) at `/shared`.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads incoming direct shares and Book memberships on mount.
 *   - Link         : Routes directly to shared Notes, Reviewers, Quizzes, or Books.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/share/incoming -> SharingController.incoming()
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import { BookMarked, BookOpen, FileText, HelpCircle, Share2 } from 'lucide-react'
import { listIncomingShares } from '@/api/sharing.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { SubNav, COLLABORATE_TABS } from '@/components/layout/SubNav'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { formatDate } from '@/lib/format'

const RESOURCE_META = {
  NOTE: { label: 'Note', icon: FileText, path: (id) => `/notes/${id}`, tone: 'blue' },
  REVIEWER: { label: 'Reviewer', icon: BookOpen, path: (id) => `/reviewers/${id}`, tone: 'green' },
  QUIZ: { label: 'Quiz', icon: HelpCircle, path: (id) => `/quizzes/${id}/take`, tone: 'orange' },
}

/**
 * Renders the "Shared with me" inbox at `/shared`.
 */
export function SharedPage() {
  const { data, loading, error, reload } = useAsyncData(
    (signal) => listIncomingShares(signal),
    [],
  )

  const shares = Array.isArray(data?.shares) ? data.shares : []
  const books = Array.isArray(data?.books) ? data.books : []

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[13px] font-medium text-inkSoft">Collaborate</p>
        <h1 className="mt-1 font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
          Shared with me
        </h1>
        <p className="mt-1 text-[15px] text-inkSoft">
          Notes, study guides, quizzes, and Books shared with you by classmates.
        </p>
      </div>

      <SubNav items={COLLABORATE_TABS} />

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-32 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : shares.length === 0 && books.length === 0 ? (
        <EmptyState
          icon={<Share2 className="h-6 w-6" />}
          title="Nothing shared with you yet"
          description="When someone invites you to a note, study guide, quiz, or Book, it will appear here."
        />
      ) : (
        <div className="space-y-8">
          {shares.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-[18px] font-semibold text-ink">Direct Shares</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {shares.map((item) => {
                  const meta = RESOURCE_META[item.resourceType] || RESOURCE_META.NOTE
                  const Icon = meta.icon
                  return (
                    <Link key={item.id} to={meta.path(item.resourceId)}>
                      <Card interactive className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surfaceMuted text-action">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <p className="truncate text-[16px] font-semibold text-ink">{item.title}</p>
                            <p className="text-[13px] text-inkSoft">
                              From {item.owner?.name || item.owner?.email || 'Memoria user'}
                            </p>
                            <p className="text-[12px] text-inkFaint">{formatDate(item.createdAt)}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <Badge tone={item.permission === 'EDIT' ? 'green' : 'neutral'}>
                            {item.permission}
                          </Badge>
                        </div>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            </section>
          )}

          {books.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-[18px] font-semibold text-ink">Shared Books</h2>
              <div className="grid gap-4 md:grid-cols-2">
                {books.map((entry) => (
                  <Link key={entry.id} to={`/c/${entry.collection?.slug}`}>
                    <Card interactive className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-bookSoft text-book">
                          <BookMarked className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <p className="truncate text-[16px] font-semibold text-ink">
                            {entry.collection?.title}
                          </p>
                          <p className="text-[13px] text-inkSoft">
                            By {entry.collection?.owner?.name || 'Memoria user'} ·{' '}
                            {entry.collection?._count?.items || 0} chapters
                          </p>
                        </div>
                      </div>
                      <Badge tone="neutral">{entry.permission}</Badge>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
