/**
 * ============================================================================
 * FILE: src/pages/QuizTakePage.tsx
 * PURPOSE:
 *   Focused, one-question-at-a-time quiz runner at `/quizzes/:id/take`.
 *   Uses Back / Next buttons and clickable progress dots with directional
 *   left-to-right slide animations so each question has full focus.
 *
 * REACT CONCEPTS USED:
 *   - useParams     : Reads `:id` from the route URL.
 *   - useAsyncData  : Calls `GET /api/quizzes/{id}` on mount.
 *   - useState      : Tracks `currentIndex`, slide `direction` ('next' | 'prev'),
 *                     user `answers`, and graded `result`.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/quizzes/{id}          -> QuizController.get()
 *   - POST /api/quizzes/{id}/attempts -> QuizController.submit()
 * ============================================================================
 */

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { getQuiz, submitQuizAttempt } from '@/api/quizzes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { cn } from '@/lib/format'
import type { AnswerSelection, QuizAttempt, QuizQuestion } from '@/types/api'

/**
 * Determines the question type from `structured.type` (defaults to `multiple_choice`).
 */
function getQuestionType(question: QuizQuestion): string {
  return question.structured?.type || 'multiple_choice'
}

/**
 * Strips raw markdown emphasis markers (`**`, `*`, `` ` ``) for clean prompts.
 */
function cleanPrompt(text: string): string {
  return text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/`/g, '').trim()
}

/**
 * Checks whether a question has a non-empty answer recorded.
 */
function isAnswered(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false
  if (Array.isArray(value)) return value.length > 0
  return true
}

/**
 * Renders the interactive sliding-card quiz runner and graded score screen.
 */
export function QuizTakePage() {
  const { id } = useParams<{ id: string }>()
  const { data: quiz, loading, error, reload } = useAsyncData(
    (signal) => getQuiz(id!, signal),
    [id],
  )

  const [currentIndex, setCurrentIndex] = useState(0)
  const [direction, setDirection] = useState<'next' | 'prev'>('next')
  const [answers, setAnswers] = useState<Record<number, unknown>>({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [result, setResult] = useState<QuizAttempt | null>(null)

  /**
   * Navigates to a target question index with matching left/right slide direction.
   */
  function goToQuestion(nextIndex: number) {
    if (nextIndex === currentIndex) return
    setDirection(nextIndex > currentIndex ? 'next' : 'prev')
    setCurrentIndex(nextIndex)
  }

  /**
   * Stores an answer (choice index, boolean for true/false, string for text, or index array).
   */
  function setAnswer(questionIndex: number, value: unknown) {
    setAnswers((prev) => ({ ...prev, [questionIndex]: value }))
  }

  /**
   * Toggles a choice index for `multiple_select` questions.
   */
  function toggleMultiSelect(questionIndex: number, choiceIndex: number) {
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionIndex]) ? (prev[questionIndex] as number[]) : []
      const next = current.includes(choiceIndex)
        ? current.filter((i) => i !== choiceIndex)
        : [...current, choiceIndex]
      return { ...prev, [questionIndex]: next }
    })
  }

  /**
   * Submits all answered questions to `POST /api/quizzes/{id}/attempts` for server-side grading.
   */
  async function handleSubmit() {
    if (!id || !quiz) return
    setSubmitError(null)
    setSubmitting(true)

    try {
      const selections: AnswerSelection[] = []
      quiz.questions.forEach((question, questionIndex) => {
        const value = answers[questionIndex]
        if (!isAnswered(value)) return

        const type = getQuestionType(question)
        if (type === 'multiple_choice') {
          selections.push({ questionIndex, choiceIndex: value as number, answer: value })
        } else {
          selections.push({ questionIndex, answer: value })
        }
      })

      const graded = await submitQuizAttempt(id, { answers: selections })
      setResult(graded)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit quiz.')
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * Resets selections and returns to Question 1 so the student can retake the quiz.
   */
  function handleRetake() {
    setAnswers({})
    setCurrentIndex(0)
    setDirection('next')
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
      <div className="mx-auto max-w-xl space-y-6 py-8 animate-page-enter">
        <Card padding="lg" className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#E9EFD0] text-[#286B44]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="mt-4 text-[13px] font-medium text-[#515F53]">{result.quizTitle}</p>
          <h1 className="mt-1 font-display text-[52px] font-normal tracking-[-0.04em] text-[#22312B]">{pct}%</h1>
          <p className="mt-1 text-[16px] text-[#515F53]">
            You scored <strong className="text-[#22312B]">{result.score}</strong> out of{' '}
            <strong className="text-[#22312B]">{result.totalQuestions}</strong>
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={`/attempts/${result.id}`}>
              <Button variant="secondary">Review Answers</Button>
            </Link>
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

  const questions = quiz.questions ?? []
  const totalCount = questions.length
  const activeQuestion = questions[currentIndex]
  const answeredCount = questions.filter((_, idx) => isAnswered(answers[idx])).length
  const progressPct = totalCount ? Math.round(((currentIndex + 1) / totalCount) * 100) : 0
  const isFirst = currentIndex === 0
  const isLast = currentIndex === totalCount - 1

  if (!activeQuestion) {
    return (
      <div className="space-y-4">
        <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Quizzes</span>
        </Link>
        <ErrorBanner message="This quiz has no questions." />
      </div>
    )
  }

  const type = getQuestionType(activeQuestion)
  const choices = activeQuestion.choices ?? activeQuestion.structured?.choices ?? []

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Top header */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/quizzes"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quizzes</span>
        </Link>
        <span className="text-[13px] font-medium text-[#515F53]">
          Question {currentIndex + 1} of {totalCount} · {answeredCount} answered
        </span>
      </div>

      {/* Quiz title + progress bar */}
      <div>
        <h1 className="font-display text-[28px] sm:text-[32px] font-normal tracking-[-0.03em] text-[#22312B]">
          {quiz.title}
        </h1>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#DDE0D2]">
          <div
            className="h-full rounded-full bg-[#2B4837] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {submitError && <ErrorBanner message={submitError} />}

      {/* Single active question card with directional left/right slide animation */}
      <div className="overflow-hidden py-1">
        <Card
          key={currentIndex}
          padding="lg"
          className={direction === 'next' ? 'animate-slide-from-right' : 'animate-slide-from-left'}
        >
          <p className="text-[12px] font-semibold uppercase tracking-wide text-[#636E5E]">
            Question {currentIndex + 1} · {type.replace(/_/g, ' ')}
          </p>
          <h2 className="mt-2 text-[19px] font-semibold leading-snug text-[#22312B]">
            {cleanPrompt(activeQuestion.text)}
          </h2>

          {/* True / False */}
          {type === 'true_false' ? (
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { label: 'True', value: true },
                { label: 'False', value: false },
              ].map(({ label, value }) => {
                const selected = answers[currentIndex] === value
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setAnswer(currentIndex, value)}
                    className={cn(
                      'h-14 rounded-2xl border text-[16px] font-medium',
                      'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]',
                      selected
                        ? 'border-[#2B4837] bg-[#2B4837] text-[#FFFFF5] shadow-sm'
                        : 'border-[#DDE0D2] bg-[#EFF0E4]/60 text-[#22312B] hover:bg-[#EFF0E4]',
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          ) : type === 'identification' || type === 'fill_in_the_blank' || type === 'short_answer' ? (
            /* Text input answer */
            <div className="mt-6">
              <input
                type="text"
                value={String(answers[currentIndex] ?? '')}
                onChange={(e) => setAnswer(currentIndex, e.target.value)}
                placeholder="Type your answer…"
                className="w-full h-12 rounded-2xl bg-[#EFF0E4]/70 border border-[#DDE0D2] px-4 text-[15px] text-[#22312B] placeholder:text-[#636E5E] focus:bg-[#FFFFF9] focus:border-[#496327] focus:outline-none focus:ring-4 focus:ring-[#496327]/15"
              />
            </div>
          ) : type === 'multiple_select' ? (
            /* Multi-select checkboxes */
            <div className="mt-6 space-y-2.5">
              {choices.map((choice, cIndex) => {
                const current = Array.isArray(answers[currentIndex]) ? (answers[currentIndex] as number[]) : []
                const selected = current.includes(cIndex)
                return (
                  <button
                    key={cIndex}
                    type="button"
                    onClick={() => toggleMultiSelect(currentIndex, cIndex)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px]',
                      'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985]',
                      selected
                        ? 'border-[#2B4837] bg-[#2B4837]/[0.07] text-[#22312B] font-medium shadow-sm'
                        : 'border-[#DDE0D2] bg-[#EFF0E4]/60 text-[#22312B] hover:bg-[#EFF0E4]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[12px] font-semibold',
                        selected ? 'bg-[#2B4837] text-white' : 'bg-[#FFFFF9] border border-[#DDE0D2] text-[#515F53]',
                      )}
                    >
                      {selected ? '✓' : String.fromCharCode(65 + cIndex)}
                    </span>
                    <span>{choice}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            /* Standard Multiple Choice */
            <div className="mt-6 space-y-2.5">
              {choices.map((choice, cIndex) => {
                const selected = answers[currentIndex] === cIndex
                return (
                  <button
                    key={cIndex}
                    type="button"
                    onClick={() => setAnswer(currentIndex, cIndex)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px]',
                      'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.985]',
                      selected
                        ? 'border-[#2B4837] bg-[#2B4837]/[0.07] text-[#22312B] font-medium shadow-sm'
                        : 'border-[#DDE0D2] bg-[#EFF0E4]/60 text-[#22312B] hover:bg-[#EFF0E4] hover:border-[#B6BFAA]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold',
                        selected ? 'bg-[#2B4837] text-white' : 'bg-[#FFFFF9] border border-[#DDE0D2] text-[#515F53]',
                      )}
                    >
                      {String.fromCharCode(65 + cIndex)}
                    </span>
                    <span>{choice}</span>
                  </button>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom controls: Back | Question indicator dots | Next or Submit */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <Button
          variant="secondary"
          disabled={isFirst}
          onClick={() => goToQuestion(currentIndex - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back</span>
        </Button>

        {/* Clickable question dots */}
        <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Question progress">
          {questions.map((_, idx) => {
            const active = idx === currentIndex
            const answered = isAnswered(answers[idx])
            return (
              <button
                key={idx}
                type="button"
                onClick={() => goToQuestion(idx)}
                aria-label={`Go to question ${idx + 1}`}
                className={cn(
                  'h-2.5 rounded-full transition-all duration-200',
                  active
                    ? 'w-7 bg-[#2B4837]'
                    : answered
                      ? 'w-2.5 bg-[#496327]/70 hover:bg-[#2B4837]'
                      : 'w-2.5 bg-[#DDE0D2] hover:bg-[#B6BFAA]',
                )}
              />
            )
          })}
        </div>

        {isLast ? (
          <Button loading={submitting} onClick={handleSubmit}>
            Submit Quiz
          </Button>
        ) : (
          <Button onClick={() => goToQuestion(currentIndex + 1)}>
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
