/**
 * ============================================================================
 * FILE: src/components/layout/CommandSearchModal.jsx
 * PURPOSE:
 *   Global `Cmd+K` / `Ctrl+K` quick-search modal across Notes, Reviewers,
 *   Quizzes, Flashcards, and Books, with keyboard navigation and link to `/search`.
 * ============================================================================
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  Loader2,
  Search,
  X,
} from 'lucide-react'
import { listNotes } from '@/api/notes.api'
import { listReviewers } from '@/api/reviewers.api'
import { listQuizzes } from '@/api/quizzes.api'
import { listFlashcards } from '@/api/flashcards.api'
import { listWorkbench } from '@/api/workbench.api'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/format'

const KIND_META = {
  note: { label: 'Note', icon: FileText },
  reviewer: { label: 'Reviewer', icon: BookOpen },
  quiz: { label: 'Quiz', icon: HelpCircle },
  flashcard: { label: 'Flashcard', icon: Layers },
  book: { label: 'Book', icon: BookMarked },
}

/**
 * Renders the global Cmd+K / Ctrl+K command search palette.
 */
export function CommandSearchModal({ open, onClose }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 150)
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState([])
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)

    const controller = new AbortController()
    setLoading(true)

    Promise.all([
      listNotes(false, controller.signal).catch(() => []),
      listReviewers(controller.signal).catch(() => []),
      listQuizzes(controller.signal).catch(() => []),
      listFlashcards({}, controller.signal).catch(() => []),
      listWorkbench('shareCollection', controller.signal).catch(() => []),
    ])
      .then(([notes, reviewers, quizzes, flashcards, books]) => {
        if (controller.signal.aborted) return
        const unified = [
          ...(Array.isArray(notes) ? notes : []).map((n) => ({
            id: `note-${n.id}`,
            kind: 'note',
            title: n.title,
            subtitle: n.content?.slice(0, 90) || '',
            to: `/notes/${n.id}`,
          })),
          ...(Array.isArray(reviewers) ? reviewers : []).map((r) => ({
            id: `rev-${r.id}`,
            kind: 'reviewer',
            title: r.title,
            subtitle: r.style ? `${r.style} study guide` : 'Study guide',
            to: `/reviewers/${r.id}`,
          })),
          ...(Array.isArray(quizzes) ? quizzes : []).map((q) => ({
            id: `quiz-${q.id}`,
            kind: 'quiz',
            title: q.title,
            subtitle: `${q.questions?.length || 0} questions`,
            to: `/quizzes/${q.id}/take`,
          })),
          ...(Array.isArray(flashcards) ? flashcards : []).map((f) => ({
            id: `fc-${f.id}`,
            kind: 'flashcard',
            title: f.front,
            subtitle: f.back?.slice(0, 80) || '',
            to: '/flashcards',
          })),
          ...(Array.isArray(books) ? books : []).map((b) => ({
            id: `book-${b.id}`,
            kind: 'book',
            title: b.title || 'Untitled Book',
            subtitle: b.kind === 'NOTEBOOK' ? 'Notebook' : 'Study Book',
            to: b.kind === 'NOTEBOOK' ? `/notebooks/${b.id}` : `/books/${b.id}`,
          })),
        ]
        setItems(unified)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    setTimeout(() => inputRef.current?.focus(), 20)
    return () => controller.abort()
  }, [open])

  const results = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    if (!q) return items.slice(0, 8)
    return items
      .filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.subtitle?.toLowerCase().includes(q) ||
          item.kind.toLowerCase().includes(q),
      )
      .slice(0, 12)
  }, [items, debouncedQuery])

  useEffect(() => {
    setActiveIndex(0)
  }, [results.length, debouncedQuery])

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      onClose()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((prev) => (results.length ? (prev - 1 + results.length) % results.length : 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const selected = results[activeIndex]
      if (selected) {
        onClose()
        navigate(selected.to)
      } else if (query.trim()) {
        onClose()
        navigate(`/search?q=${encodeURIComponent(query.trim())}`)
      }
    }
  }

  if (!open) return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-panel/45 px-4 pt-16 backdrop-blur-md animate-backdrop-enter sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Command search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[26px] border border-line bg-surface shadow-sheet animate-modal-enter"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-inkFaint" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes, reviewers, quizzes, flashcards, books…"
            className="w-full bg-transparent text-[15px] text-ink placeholder:text-inkFaint focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-inkFaint" />}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-full p-1 text-inkFaint hover:bg-surfaceMuted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-[14px] text-inkSoft">
              {loading ? 'Indexing your study library…' : 'No matching items found.'}
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((item, idx) => {
                const meta = KIND_META[item.kind] || KIND_META.note
                const Icon = meta.icon
                const isSelected = idx === activeIndex
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onClose()
                        navigate(item.to)
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors',
                        isSelected ? 'bg-accentSoft text-ink' : 'text-ink hover:bg-surfaceMuted',
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surfaceMuted text-action">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-ink">{item.title}</p>
                          {item.subtitle && (
                            <p className="truncate text-[12px] text-inkSoft">{item.subtitle}</p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-inkSoft border border-line">
                        {meta.label}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-surfaceMuted/50 px-4 py-2.5 text-[12px] text-inkSoft">
          <span>Use ↑↓ to move, Enter to open, Esc to close</span>
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate(`/search${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`)
            }}
            className="inline-flex items-center gap-1 font-medium text-action hover:underline"
          >
            <span>Open full search</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
