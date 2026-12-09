/**
 * ============================================================================
 * FILE: src/pages/StudyHubPage.jsx
 * PURPOSE:
 *   Central Practice & Study Hub (`/study`) bringing together due flashcard
 *   queues per Reviewer deck, recent quizzes, and the Pomodoro Focus Timer.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads flashcard progress, cards, reviewers, and quizzes in parallel.
 *   - Link         : Launches due queue, deck-scoped review, or quiz runner.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/flashcards/progress
 *   - GET  /api/flashcards
 *   - GET  /api/reviewers
 *   - GET  /api/quizzes
 *   - POST /api/workbench/studySession (via PomodoroTimer)
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import { ArrowRight, HelpCircle, Layers, Play, Repeat } from 'lucide-react'
import { getFlashcardProgress, listFlashcards } from '@/api/flashcards.api'
import { listReviewers } from '@/api/reviewers.api'
import { listQuizzes } from '@/api/quizzes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { SubNav, STUDY_TABS } from '@/components/layout/SubNav'
import { PomodoroTimer } from '@/components/study/PomodoroTimer'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'

async function loadStudyHub(signal) {
  const [progress, flashcards, reviewers, quizzes] = await Promise.all([
    getFlashcardProgress(signal),
    listFlashcards({}, signal),
    listReviewers(signal),
    listQuizzes(signal),
  ])
  return { progress, flashcards, reviewers, quizzes }
}

/**
 * Renders the Study Hub page at `/study`.
 */
export function StudyHubPage() {
  const { data, loading, error, reload } = useAsyncData(loadStudyHub, [])

  const progress = data?.progress
  const flashcards = data?.flashcards || []
  const reviewers = data?.reviewers || []
  const quizzes = data?.quizzes || []

  const decks = reviewers
    .map((rev) => {
      const cards = flashcards.filter((c) => c.reviewerId === rev.id)
      const dueCount = cards.filter((c) => c.due).length
      return { reviewer: rev, total: cards.length, dueCount }
    })
    .filter((d) => d.total > 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-inkSoft">Active Recall</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            Study Hub
          </h1>
        </div>
        <Link to="/study/review">
          <Button size="sm">
            <Repeat className="h-4 w-4" />
            <span>Start Due Review ({progress?.dueCards || 0})</span>
          </Button>
        </Link>
      </div>

      <SubNav items={STUDY_TABS} />

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl bg-surfaceMuted" />
          <div className="h-64 animate-pulse rounded-3xl bg-surfaceMuted" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            {/* Due queue card */}
            <Card padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Badge tone={progress?.dueCards ? 'orange' : 'green'}>
                    {progress?.dueCards || 0} Due Now
                  </Badge>
                  <h2 className="mt-2 text-[20px] font-semibold text-ink">
                    Spaced-Repetition Queue
                  </h2>
                  <p className="mt-1 text-[14px] text-inkSoft">
                    {progress?.masteredCards || 0} mastered · {progress?.learningCards || 0} learning
                    · {progress?.reviewsToday || 0} reviewed today
                  </p>
                </div>
                <Link to="/study/review">
                  <Button>
                    <Play className="h-4 w-4" />
                    <span>Review Now</span>
                  </Button>
                </Link>
              </div>
            </Card>

            {/* Reviewer Decks */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-ink">Flashcard Decks</h2>
                <Link to="/flashcards" className="text-[13px] font-medium text-action hover:underline">
                  Manage all cards
                </Link>
              </div>
              {decks.length === 0 ? (
                <Card padding="md">
                  <p className="text-[14px] text-inkSoft">
                    No flashcard decks yet. Create cards on the Flashcards page to study by deck.
                  </p>
                </Card>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {decks.map(({ reviewer, total, dueCount }) => (
                    <Link key={reviewer.id} to={`/study/flashcards/${reviewer.id}`}>
                      <Card interactive padding="sm" className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Layers className="h-4 w-4 text-action" />
                          <Badge tone={dueCount > 0 ? 'orange' : 'green'}>
                            {dueCount} due / {total}
                          </Badge>
                        </div>
                        <p className="truncate text-[15px] font-semibold text-ink">
                          {reviewer.title}
                        </p>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Quick Quizzes */}
            {quizzes.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[18px] font-semibold text-ink">Practice Quizzes</h2>
                  <Link to="/quizzes" className="text-[13px] font-medium text-action hover:underline">
                    All quizzes
                  </Link>
                </div>
                <Card padding="none" className="divide-y divide-line overflow-hidden">
                  {quizzes.slice(0, 4).map((q) => (
                    <Link
                      key={q.id}
                      to={`/quizzes/${q.id}/take`}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-surfaceMuted/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <HelpCircle className="h-4 w-4 shrink-0 text-action" />
                        <span className="truncate text-[14px] font-medium text-ink">{q.title}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge tone="neutral">{q.questions.length} Qs</Badge>
                        <ArrowRight className="h-4 w-4 text-inkFaint" />
                      </div>
                    </Link>
                  ))}
                </Card>
              </section>
            )}
          </div>

          <PomodoroTimer />
        </div>
      )}
    </div>
  )
}
