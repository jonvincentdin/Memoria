/**
 * ============================================================================
 * FILE: src/pages/StudyReviewPage.jsx
 * PURPOSE:
 *   Focused spaced-repetition review queue (`/study/review` or
 *   `/study/flashcards/:reviewerId`) with keyboard shortcuts (Space to flip,
 *   1-4 to rate Again/Hard/Good/Easy) and session completion summary.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useAsyncData : Loads due queue or reviewer-scoped flashcards.
 *   - useEffect / useCallback  : Registers keyboard shortcuts for Space and 1–4 ratings.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/flashcards?dueOnly=true (or ?reviewerId=...)
 *   - GET  /api/reviewers/{id}
 *   - POST /api/flashcards/{id}/review -> FlashcardController.review()
 * ============================================================================
 */

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, RotateCw } from 'lucide-react'
import { listFlashcards, reviewFlashcard } from '@/api/flashcards.api'
import { getReviewer } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { SubNav, STUDY_TABS } from '@/components/layout/SubNav'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { cn } from '@/lib/format'

const RATINGS = [
  { key: '1', score: 1, label: 'Again', tone: 'bg-danger/10 text-danger hover:bg-danger/20' },
  { key: '2', score: 2, label: 'Hard', tone: 'bg-bookSoft text-warning hover:brightness-95' },
  { key: '3', score: 3, label: 'Good', tone: 'bg-memorySoft text-memory hover:brightness-95' },
  { key: '4', score: 5, label: 'Easy', tone: 'bg-accentSoft text-success hover:brightness-95' },
]

function cleanText(text = '') {
  return String(text).replace(/^\*{1,2}\s*/g, '').replace(/\*\*/g, '').replace(/\*/g, '').replace(/`/g, '').trim()
}

/**
 * Renders the focused spaced-repetition review session.
 */
export function StudyReviewPage() {
  const { reviewerId } = useParams()

  const { data, loading, error, reload } = useAsyncData(async (signal) => {
    const [cards, reviewer] = await Promise.all([
      listFlashcards(reviewerId ? { reviewerId } : { dueOnly: true }, signal),
      reviewerId ? getReviewer(reviewerId, signal).catch(() => null) : Promise.resolve(null),
    ])
    return { cards, reviewer }
  }, [reviewerId])

  const queue = useMemo(() => data?.cards || [], [data])
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reviewedCount, setReviewedCount] = useState(0)
  const [done, setDone] = useState(false)
  const [actionError, setActionError] = useState(null)

  useEffect(() => {
    setIndex(0)
    setFlipped(false)
    setReviewedCount(0)
    setDone(false)
  }, [reviewerId])

  const activeCard = queue[index] || null

  const handleRate = useCallback(
    async (score) => {
      if (!activeCard || busy) return
      setBusy(true)
      setActionError(null)
      try {
        await reviewFlashcard(activeCard.id, score)
        setReviewedCount((c) => c + 1)
        setFlipped(false)
        if (index + 1 < queue.length) {
          setIndex((i) => i + 1)
        } else {
          setDone(true)
        }
      } catch (err) {
        setActionError(err.message || 'Could not save review.')
      } finally {
        setBusy(false)
      }
    },
    [activeCard, busy, index, queue.length],
  )

  useEffect(() => {
    if (!activeCard || done) return
    const onKeyDown = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === ' ') {
        e.preventDefault()
        setFlipped((f) => !f)
      } else if (flipped) {
        const match = RATINGS.find((r) => r.key === e.key)
        if (match) {
          e.preventDefault()
          void handleRate(match.score)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeCard, done, flipped, handleRate])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/study"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Study Hub</span>
          </Link>
          <h1 className="mt-1 font-display text-[32px] text-ink">
            {data?.reviewer ? data.reviewer.title : 'Due Review Queue'}
          </h1>
        </div>
        {queue.length > 0 && !done && (
          <Badge tone="neutral">
            Card {index + 1} of {queue.length}
          </Badge>
        )}
      </div>

      <SubNav items={STUDY_TABS} />

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="mx-auto max-w-xl h-72 animate-pulse rounded-3xl bg-surfaceMuted" />
      ) : done ? (
        <Card padding="lg" className="mx-auto max-w-xl text-center space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accentSoft text-success">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="font-display text-[30px] text-ink">Session Complete</h2>
          <p className="text-[15px] text-inkSoft">
            You reviewed <strong>{reviewedCount}</strong> card{reviewedCount === 1 ? '' : 's'}.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => {
                setIndex(0)
                setReviewedCount(0)
                setDone(false)
                reload()
              }}
            >
              Check Queue Again
            </Button>
            <Link to="/study">
              <Button>Back to Study Hub</Button>
            </Link>
          </div>
        </Card>
      ) : !activeCard ? (
        <EmptyState
          icon={<CheckCircle2 className="h-6 w-6" />}
          title="No cards due right now"
          description="You are caught up on spaced repetition! Practice any deck from Flashcards anytime."
          action={
            <Link to="/flashcards">
              <Button>Browse Flashcards</Button>
            </Link>
          }
        />
      ) : (
        <div className="mx-auto max-w-xl space-y-6 py-2">
          <div
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setFlipped((f) => !f)
            }}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={cn(
                'relative min-h-[280px] w-full transition-transform duration-500 preserve-3d',
                flipped && 'rotate-y-180',
              )}
            >
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] border border-line bg-surface p-8 text-center shadow-card backface-hidden">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
                  Prompt (Press Space to flip)
                </span>
                <p className="mt-4 text-[21px] font-semibold leading-snug text-ink">
                  {cleanText(activeCard.front)}
                </p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-action">
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>Show Answer</span>
                </span>
              </div>

              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] border border-accentDark/30 bg-accentSoft/45 p-8 text-center shadow-card backface-hidden rotate-y-180">
                <span className="text-[12px] font-semibold uppercase tracking-wider text-accentDark">
                  Answer
                </span>
                <p className="mt-4 text-[18px] leading-relaxed text-ink">
                  {cleanText(activeCard.back)}
                </p>
              </div>
            </div>
          </div>

          {flipped && (
            <div className="grid grid-cols-4 gap-2.5 animate-page-enter">
              {RATINGS.map((r) => (
                <button
                  key={r.score}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRate(r.score)}
                  className={cn(
                    'rounded-2xl py-3 text-[14px] font-semibold transition-all active:scale-95',
                    r.tone,
                  )}
                >
                  <span>{r.label}</span>
                  <span className="ml-1 text-[11px] opacity-65">[{r.key}]</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
