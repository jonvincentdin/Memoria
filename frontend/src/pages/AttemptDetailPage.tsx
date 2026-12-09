/**
 * ============================================================================
 * FILE: src/pages/AttemptDetailPage.tsx
 * PURPOSE:
 *   Displays a full question-by-question review of a past quiz attempt at
 *   `/attempts/:id`, showing the student's answer, the correct answer, and
 *   any explanation stored on the quiz.
 *
 * REACT CONCEPTS USED:
 *   - useParams (react-router-dom) : Reads `:id` from the URL path.
 *   - useAsyncData (custom hook)   : Fetches `GET /api/attempts/{id}` and then
 *                                    `GET /api/quizzes/{quizId}` for full context.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/attempts/{id}      -> QuizAttemptController.get()
 *   - GET /api/quizzes/{quizId}   -> QuizController.get()
 * ============================================================================
 */

import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { getAttempt, getQuiz } from '@/api/quizzes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { formatDate } from '@/lib/format'
import type { QuizQuestion } from '@/types/api'

interface StoredAnswerDetail {
  given: unknown
  correct: boolean
}

/**
 * Loads the attempt record first, then fetches its parent quiz so we can show
 * every question, choice label, correct answer, and explanation.
 */
async function loadAttemptWithQuiz(attemptId: string, signal: AbortSignal) {
  const attempt = await getAttempt(attemptId, signal)
  const quiz = await getQuiz(attempt.quizId, signal).catch(() => null)
  return { attempt, quiz }
}

/**
 * Formats a raw stored answer (index, boolean, array, or text) into readable text.
 */
function formatAnswerValue(value: unknown, question: QuizQuestion): string {
  if (value === null || value === undefined || value === '') return 'No answer'
  const choices = question.choices ?? question.structured?.choices ?? []
  if (typeof value === 'boolean') return value ? 'True' : 'False'
  if (typeof value === 'number') {
    const label = choices[value]
    return label ? `${String.fromCharCode(65 + value)}. ${label}` : `Choice ${value + 1}`
  }
  if (Array.isArray(value)) {
    return value.map((v) => formatAnswerValue(v, question)).join(', ')
  }
  return String(value)
}

/**
 * Extracts the expected correct answer from either `structured.answer` or `correctIndex`.
 */
function getCorrectAnswerLabel(question: QuizQuestion): string {
  const structured = question.structured as Record<string, unknown> | null | undefined
  if (structured) {
    if (structured.answer !== undefined) return formatAnswerValue(structured.answer, question)
    if (Array.isArray(structured.acceptableAnswers) && structured.acceptableAnswers.length > 0) {
      return String(structured.acceptableAnswers[0])
    }
  }
  if (question.correctIndex !== undefined && question.correctIndex !== null) {
    return formatAnswerValue(question.correctIndex, question)
  }
  return '—'
}

/**
 * Renders the quiz attempt review screen at `/attempts/:id`.
 */
export function AttemptDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data, loading, error, reload } = useAsyncData(
    (signal) => loadAttemptWithQuiz(id!, signal),
    [id],
  )

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Quizzes</span>
        </Link>
        <ErrorBanner message={error || 'Attempt not found.'} onRetry={reload} />
      </div>
    )
  }

  const { attempt, quiz } = data
  const pct = Math.round(attempt.percentage)

  // Parse the JSON answerDetails map saved by Spring Boot (`QuizService.submit`)
  let parsedDetails: Record<string, StoredAnswerDetail> = {}
  if (attempt.answerDetails) {
    try {
      parsedDetails = JSON.parse(attempt.answerDetails) as Record<string, StoredAnswerDetail>
    } catch {
      parsedDetails = {}
    }
  }

  const questions = quiz?.questions ?? []

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/quizzes"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Quizzes</span>
        </Link>

        <Link to={`/quizzes/${attempt.quizId}/take`}>
          <Button size="sm" variant="secondary">
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Retake Quiz</span>
          </Button>
        </Link>
      </div>

      {/* Score summary card */}
      <Card padding="lg" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#515F53]">Attempt Review · {formatDate(attempt.completedAt)}</p>
          <h1 className="mt-1 font-display text-[28px] sm:text-[32px] font-normal tracking-[-0.025em] text-[#22312B]">
            {attempt.quizTitle}
          </h1>
          <p className="mt-1 text-[15px] text-[#515F53]">
            Scored <strong className="text-[#22312B]">{attempt.score}</strong> out of{' '}
            <strong className="text-[#22312B]">{attempt.totalQuestions}</strong> correct
          </p>
        </div>

        <div className="text-right">
          <p className="font-display text-[44px] leading-none tracking-[-0.04em] text-[#22312B]">{pct}%</p>
          <div className="mt-2">
            <Badge tone={pct >= 75 ? 'green' : pct >= 50 ? 'orange' : 'red'}>
              {pct >= 75 ? 'Great Job' : pct >= 50 ? 'Keep Practicing' : 'Needs Review'}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Question-by-question breakdown */}
      {questions.length > 0 && (
        <div className="space-y-4">
          {questions.map((question, index) => {
            const key = question.structured?.id || `q-${index}`
            const detail = parsedDetails[key]
            const isCorrect = Boolean(detail?.correct)
            const givenLabel = formatAnswerValue(detail?.given, question)
            const correctLabel = getCorrectAnswerLabel(question)
            const explanation = question.structured?.explanation

            return (
              <Card key={key} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wide text-[#636E5E]">
                      Question {index + 1}
                    </p>
                    <h2 className="mt-1 text-[16px] font-semibold leading-snug text-[#22312B]">
                      {question.text.replace(/\*\*/g, '')}
                    </h2>
                  </div>
                  <Badge tone={isCorrect ? 'green' : 'red'}>
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Correct</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Incorrect</span>
                      </>
                    )}
                  </Badge>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 pt-1">
                  <div
                    className={
                      isCorrect
                        ? 'rounded-2xl border border-[#286B44]/20 bg-[#E9EFD0]/60 px-4 py-3'
                        : 'rounded-2xl border border-[#A83730]/20 bg-[#A83730]/[0.07] px-4 py-3'
                    }
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#515F53]">
                      Your Answer
                    </p>
                    <p className="mt-1 text-[14px] font-medium text-[#22312B]">{givenLabel}</p>
                  </div>

                  <div className="rounded-2xl border border-[#286B44]/20 bg-[#E9EFD0]/55 px-4 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#286B44]">
                      Correct Answer
                    </p>
                    <p className="mt-1 text-[14px] font-medium text-[#22312B]">{correctLabel}</p>
                  </div>
                </div>

                {explanation && (
                  <div className="rounded-2xl bg-[#EFF0E4]/65 px-4 py-3 text-[14px]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#496327]">
                      Explanation
                    </p>
                    <div className="mt-1">
                      <MarkdownViewer content={explanation} />
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
