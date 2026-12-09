/**
 * ============================================================================
 * FILE: src/pages/QuizTakePage.tsx
 * PURPOSE:
 *   Focused, Apple-style quiz runner at `/quizzes/:id/take`.
 *   Fetches answer-free questions from Spring Boot, lets the student pick
 *   choices, submits them for server-side grading, and displays the result card.
 *
 * REACT CONCEPTS USED:
 *   - useParams     : Reads `:id` from the route URL.
 *   - useAsyncData  : Calls `GET /api/quizzes/{id}/take` on mount.
 *   - useState      : Stores selected choices (`Record<number, number>`) and `result`.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/quizzes/{id}/take     -> QuizController.take()
 *   - POST /api/quizzes/{id}/attempts -> QuizController.submit()
 * ============================================================================
 */

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, RotateCcw } from 'lucide-react'
import { getQuizToTake, submitQuizAttempt } from '@/api/quizzes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { cn } from '@/lib/format'
import type { QuizAttempt } from '@/types/api'

/**
 * Renders the interactive quiz-taking flow and graded score screen.
 */
export function QuizTakePage() {
  const { id } = useParams<{ id: string }>()
  const { data: quiz, loading, error, reload } = useAsyncData(
    (signal) => getQuizToTake(id!, signal),
    [id],
  )

  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [result, setResult] = useState<QuizAttempt | null>(null)

  /**
   * Records a student's choice selection for a specific question index.
   */
  function selectChoice(questionIndex: number, choiceIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionIndex]: choiceIndex }))
  }

  /**
   * Submits all selected answers to `POST /api/quizzes/{id}/attempts` for grading.
   */
  async function handleSubmit() {
    if (!id || !quiz) return
    setSubmitError(null)
    setSubmitting(true)

    try {
      const payload = {
        answers: quiz.questions.map((_, questionIndex) => ({
          questionIndex,
          choiceIndex: answers[questionIndex] ?? null,
        })),
      }
      const graded = await submitQuizAttempt(id, payload)
      setResult(graded)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit quiz.')
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * Resets selections so the student can immediately retake the quiz.
   */
  function handleRetake() {
    setAnswers({})
    setResult(null)
    setSubmitError(null)
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
  }

  if (error || !quiz) {
    return (
      <div className="space-y-4">
        <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Quizzes</span>
        </Link>
        <ErrorBanner message={error || 'Quiz not found.'} onRetry={reload} />
      </div>
    )
  }

  // Graded results view
  if (result) {
    const pct = Math.round(result.percentage)
    return (
      <div className="mx-auto max-w-xl space-y-6 py-8">
        <Card padding="lg" className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#286B44]/12 text-[#286B44]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="mt-4 text-[13px] font-medium text-[#515F53]">{result.quizTitle}</p>
          <h1 className="mt-1 text-[48px] font-semibold tracking-[-0.04em] text-[#22312B]">{pct}%</h1>
          <p className="mt-1 text-[16px] text-[#515F53]">
            You scored <strong className="text-[#22312B]">{result.score}</strong> out of{' '}
            <strong className="text-[#22312B]">{result.totalQuestions}</strong>
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={handleRetake}>
              <RotateCcw className="h-4 w-4" />
              <span>Retake Quiz</span>
            </Button>
            <Link to="/quizzes">
              <Button>Done</Button>
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  const answeredCount = Object.keys(answers).length
  const totalCount = quiz.questions.length
  const progressPct = totalCount ? Math.round((answeredCount / totalCount) * 100) : 0

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/quizzes"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quizzes</span>
        </Link>
        <span className="text-[13px] font-medium text-[#515F53]">
          {answeredCount} of {totalCount} answered
        </span>
      </div>

      <div>
        <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-[#22312B]">{quiz.title}</h1>
        {/* Smooth Apple progress bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DDE0D2]">
          <div
            className="h-full rounded-full bg-[#2B4837] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {submitError && <ErrorBanner message={submitError} />}

      <div className="space-y-4">
        {quiz.questions.map((question, qIndex) => (
          <Card key={qIndex} padding="md">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-[#636E5E]">
              Question {qIndex + 1}
            </p>
            <h2 className="mt-1.5 text-[17px] font-semibold text-[#22312B]">{question.text}</h2>

            <div className="mt-4 space-y-2">
              {question.choices.map((choice, cIndex) => {
                const selected = answers[qIndex] === cIndex
                return (
                  <button
                    key={cIndex}
                    type="button"
                    onClick={() => selectChoice(qIndex, cIndex)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[15px]',
                      'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985]',
                      selected
                        ? 'border-[#2B4837] bg-[#2B4837]/[0.07] text-[#22312B] font-medium shadow-sm'
                        : 'border-[#DDE0D2] bg-[#EFF0E4]/60 text-[#22312B] hover:bg-[#EFF0E4] hover:border-[#B6BFAA]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold',
                        selected ? 'bg-[#2B4837] text-white' : 'bg-[#FFFFF9] border border-black/[0.1] text-[#515F53]',
                      )}
                    >
                      {String.fromCharCode(65 + cIndex)}
                    </span>
                    <span>{choice}</span>
                  </button>
                )
              })}
            </div>
          </Card>
        ))}
      </div>

      <div className="flex justify-end pt-2">
        <Button size="lg" loading={submitting} onClick={handleSubmit}>
          Submit Quiz
        </Button>
      </div>
    </div>
  )
}
