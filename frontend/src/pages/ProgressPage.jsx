/**
 * ============================================================================
 * FILE: src/pages/ProgressPage.jsx
 * PURPOSE:
 *   Learning Progress & Analytics (`/progress`) summarizing quiz scores,
 *   flashcard mastery breakdown, recent review history, and Pomodoro focus
 *   minutes (without study streak tracking).
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Aggregates attempts, flashcard stats, reviews, and focus sessions.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/attempts
 *   - GET /api/flashcards/progress
 *   - GET /api/flashcards/reviews
 *   - GET /api/workbench/studySession
 * ============================================================================
 */

import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Clock, HelpCircle, Layers } from 'lucide-react'
import { listAttempts } from '@/api/quizzes.api'
import { getFlashcardProgress, listFlashcardReviews } from '@/api/flashcards.api'
import { listWorkbench } from '@/api/workbench.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { formatDate } from '@/lib/format'

async function loadProgressData(signal) {
  const [attempts, flashcardProgress, reviews, sessions] = await Promise.all([
    listAttempts(signal),
    getFlashcardProgress(signal),
    listFlashcardReviews(signal).catch(() => []),
    listWorkbench('studySession', signal).catch(() => []),
  ])
  return { attempts, flashcardProgress, reviews, sessions }
}

/**
 * Renders Learning Progress at `/progress` (quiz analytics, flashcard mastery, focus time).
 */
export function ProgressPage() {
  const { data, loading, error, reload } = useAsyncData(loadProgressData, [])

  useEffect(() => {
    const onLogged = () => reload()
    window.addEventListener('memoria:study-session-logged', onLogged)
    return () => window.removeEventListener('memoria:study-session-logged', onLogged)
  }, [reload])

  const attempts = data?.attempts || []
  const fp = data?.flashcardProgress
  const reviews = data?.reviews || []
  const sessions = Array.isArray(data?.sessions) ? data.sessions : []

  const avgScore =
    attempts.length > 0
      ? Math.round(attempts.reduce((sum, a) => sum + Number(a.percentage || 0), 0) / attempts.length)
      : 0
  const totalFocusMinutes = sessions.reduce((sum, s) => sum + Number(s.durationMinutes || 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[13px] font-medium text-inkSoft">Analytics</p>
        <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
          Learning Progress
        </h1>
      </div>

      {error && <ErrorBanner message={error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-28 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card padding="md">
              <div className="flex items-center gap-2 text-inkSoft text-[13px] font-medium">
                <BarChart3 className="h-4 w-4 text-action" />
                <span>Average Quiz Score</span>
              </div>
              <p className="mt-2 font-display text-[34px] leading-none text-ink">{avgScore}%</p>
              <p className="mt-1 text-[12px] text-inkFaint">{attempts.length} completed attempts</p>
            </Card>

            <Card padding="md">
              <div className="flex items-center gap-2 text-inkSoft text-[13px] font-medium">
                <Layers className="h-4 w-4 text-action" />
                <span>Cards Mastered</span>
              </div>
              <p className="mt-2 font-display text-[34px] leading-none text-ink">
                {fp?.masteredCards || 0}
              </p>
              <p className="mt-1 text-[12px] text-inkFaint">of {fp?.totalCards || 0} total cards</p>
            </Card>

            <Card padding="md">
              <div className="flex items-center gap-2 text-inkSoft text-[13px] font-medium">
                <HelpCircle className="h-4 w-4 text-action" />
                <span>Reviews Today</span>
              </div>
              <p className="mt-2 font-display text-[34px] leading-none text-ink">
                {fp?.reviewsToday || 0}
              </p>
              <p className="mt-1 text-[12px] text-inkFaint">{reviews.length} all-time reviews</p>
            </Card>

            <Card padding="md">
              <div className="flex items-center gap-2 text-inkSoft text-[13px] font-medium">
                <Clock className="h-4 w-4 text-action" />
                <span>Focus Time</span>
              </div>
              <p className="mt-2 font-display text-[34px] leading-none text-ink">
                {totalFocusMinutes}m
              </p>
              <p className="mt-1 text-[12px] text-inkFaint">{sessions.length} Pomodoro sessions</p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Recent Quiz Attempts */}
            <Card padding="md" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-ink">Recent Quiz Scores</h2>
                <Link to="/quizzes" className="text-[13px] font-medium text-action hover:underline">
                  Quizzes
                </Link>
              </div>

              {attempts.length === 0 ? (
                <p className="text-[14px] text-inkSoft py-6 text-center">
                  Complete a practice quiz to see your score trends here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {attempts.slice(0, 8).map((attempt) => {
                    const pct = Math.round(attempt.percentage)
                    return (
                      <Link
                        key={attempt.id}
                        to={`/attempts/${attempt.id}`}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/40 px-4 py-3 hover:bg-surfaceMuted"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[14px] font-medium text-ink">
                            {attempt.quizTitle}
                          </p>
                          <p className="text-[12px] text-inkFaint">
                            {attempt.score}/{attempt.totalQuestions} · {formatDate(attempt.completedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge tone={pct >= 75 ? 'green' : pct >= 50 ? 'orange' : 'red'}>
                            {pct}%
                          </Badge>
                          <ArrowRight className="h-4 w-4 text-inkFaint" />
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </Card>

            {/* Focus Sessions & Recent Flashcard Reviews */}
            <Card padding="md" className="space-y-4">
              <h2 className="text-[18px] font-semibold text-ink">Recent Focus & Card Reviews</h2>
              {sessions.length === 0 && reviews.length === 0 ? (
                <p className="text-[14px] text-inkSoft py-6 text-center">
                  Log a Pomodoro session or review flashcards to build your history.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {sessions.slice(0, 5).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-2xl border border-line bg-surfaceMuted/40 px-4 py-2.5"
                    >
                      <div>
                        <p className="text-[14px] font-medium text-ink">
                          {s.label || 'Pomodoro Focus'}
                        </p>
                        <p className="text-[12px] text-inkFaint">{formatDate(s.completedAt)}</p>
                      </div>
                      <Badge tone="green">{s.durationMinutes} min</Badge>
                    </div>
                  ))}
                  {reviews.slice(0, 5).map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-2xl border border-line bg-surfaceMuted/40 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">
                          {r.flashcardFront || 'Flashcard review'}
                        </p>
                        <p className="text-[12px] text-inkFaint">{formatDate(r.reviewedAt)}</p>
                      </div>
                      <Badge tone="blue">Rating {r.rating}/5</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
