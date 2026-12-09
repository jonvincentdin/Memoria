/**
 * ============================================================================
 * FILE: src/pages/SearchPage.jsx
 * PURPOSE:
 *   Full-page debounced search (`/search`) across Notes, Reviewers, Quizzes,
 *   Flashcards, and Books with category filters and snippet previews.
 *
 * REACT CONCEPTS USED:
 *   - useSearchParams : Syncs `?q=` URL query parameter with the search box.
 *   - useDebounce     : Smoothly debounces keyword filtering by 180ms.
 *   - useAsyncData    : Loads all searchable collections in parallel.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/notes?archived=false
 *   - GET /api/reviewers
 *   - GET /api/quizzes
 *   - GET /api/flashcards
 *   - GET /api/workbench/shareCollection
 * ============================================================================
 */

import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookMarked, BookOpen, FileText, HelpCircle, Layers, Search } from 'lucide-react'
import { listNotes } from '@/api/notes.api'
import { listReviewers } from '@/api/reviewers.api'
import { listQuizzes } from '@/api/quizzes.api'
import { listFlashcards } from '@/api/flashcards.api'
import { listWorkbench } from '@/api/workbench.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDebounce } from '@/hooks/useDebounce'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { cn, excerpt } from '@/lib/format'

async function fetchSearchCorpus(signal) {
  const [notes, reviewers, quizzes, flashcards, books] = await Promise.all([
    listNotes(false, signal),
    listReviewers(signal),
    listQuizzes(signal),
    listFlashcards({}, signal),
    listWorkbench('shareCollection', signal).catch(() => []),
  ])
  return { notes, reviewers, quizzes, flashcards, books }
}

/**
 * Renders full-text keyword search across the user's entire workspace.
 */
export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [category, setCategory] = useState('ALL')
  const debounced = useDebounce(query, 180)
  const { data, loading, error, reload } = useAsyncData(fetchSearchCorpus, [])

  function handleQueryChange(next) {
    setQuery(next)
    if (next.trim()) {
      setSearchParams({ q: next }, { replace: true })
    } else {
      setSearchParams({}, { replace: true })
    }
  }

  const results = useMemo(() => {
    if (!data) return []
    const q = debounced.trim().toLowerCase()
    const entries = [
      ...data.notes.map((n) => ({
        key: `note-${n.id}`,
        kind: 'NOTE',
        label: 'Note',
        tone: 'blue',
        icon: FileText,
        title: n.title,
        text: n.content || '',
        to: `/notes/${n.id}`,
      })),
      ...data.reviewers.map((r) => ({
        key: `rev-${r.id}`,
        kind: 'REVIEWER',
        label: 'Reviewer',
        tone: 'green',
        icon: BookOpen,
        title: r.title,
        text: r.content || '',
        to: `/reviewers/${r.id}`,
      })),
      ...data.quizzes.map((qz) => ({
        key: `quiz-${qz.id}`,
        kind: 'QUIZ',
        label: 'Quiz',
        tone: 'orange',
        icon: HelpCircle,
        title: qz.title,
        text: qz.questions.map((item) => item.text).join(' '),
        to: `/quizzes/${qz.id}/take`,
      })),
      ...data.flashcards.map((fc) => ({
        key: `fc-${fc.id}`,
        kind: 'FLASHCARD',
        label: 'Flashcard',
        tone: 'neutral',
        icon: Layers,
        title: fc.front,
        text: fc.back || '',
        to: '/flashcards',
      })),
      ...(Array.isArray(data.books) ? data.books : []).map((b) => ({
        key: `book-${b.id}`,
        kind: 'BOOK',
        label: b.kind === 'NOTEBOOK' ? 'Notebook' : 'Book',
        tone: 'neutral',
        icon: BookMarked,
        title: b.title || 'Untitled Book',
        text: b.description || '',
        to: b.kind === 'NOTEBOOK' ? `/notebooks/${b.id}` : `/books/${b.id}`,
      })),
    ]

    return entries.filter((entry) => {
      if (category !== 'ALL' && entry.kind !== category) return false
      if (!q) return true
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.text.toLowerCase().includes(q)
      )
    })
  }, [data, debounced, category])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
          Search Everything
        </h1>
        <p className="mt-1 text-[15px] text-inkSoft">
          Find notes, study guides, quiz questions, flashcards, and books across Memoria.
        </p>
      </div>

      <SubNav items={LIBRARY_TABS} />

      <div className="space-y-3">
        <div className="relative max-w-2xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-inkFaint" />
          <input
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Type keywords to search…"
            className="h-12 w-full rounded-full border border-line bg-surface pl-11 pr-5 text-[15px] text-ink placeholder:text-inkFaint focus:border-accentDark focus:outline-none focus:ring-4 focus:ring-accentDark/15"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'NOTE', label: 'Notes' },
            { id: 'REVIEWER', label: 'Reviewers' },
            { id: 'QUIZ', label: 'Quizzes' },
            { id: 'FLASHCARD', label: 'Flashcards' },
            { id: 'BOOK', label: 'Books' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
                category === tab.id
                  ? 'bg-action text-actionForeground'
                  : 'bg-surfaceMuted text-inkSoft hover:text-ink',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No matches found"
          description="Try a different keyword or switch category filters."
        />
      ) : (
        <div className="space-y-3">
          {results.map((item) => {
            const Icon = item.icon
            return (
              <Link key={item.key} to={item.to} className="block">
                <Card interactive padding="sm" className="flex items-start gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-surfaceMuted text-action">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate text-[16px] font-semibold text-ink">{item.title}</h2>
                      <Badge tone={item.tone}>{item.label}</Badge>
                    </div>
                    <p className="line-clamp-2 text-[13px] text-inkSoft">
                      {excerpt(item.text, 180)}
                    </p>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
