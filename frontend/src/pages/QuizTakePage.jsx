/**
 * ============================================================================
 * FILE: src/pages/QuizTakePage.jsx
 * PURPOSE:
 *   Focused, one-question-at-a-time quiz runner (`/quizzes/:id/take`) keeping
 *   main's directional sliding cards and adding:
 *   - Practice (`REVIEW`) vs Timed Exam (`EXAM`) mode backed by `/attempts/start`
 *   - Server-synchronized countdown timer with automatic timeout submission
 *   - Debounced draft autosave (`PATCH /api/quizzes/{id}/attempts/{attemptId}`)
 *   - Clickable Question Navigator + Flag for Review toggles
 *   - Full interactive inputs for all 7 StructuredQuizGrader question types
 *
 * REACT CONCEPTS USED:
 *   - useParams                   : Reads `:id` from the route URL.
 *   - useState / useEffect / useRef : Manages active question, slide direction,
 *                                   debounced draft autosave, and server countdown timer.
 *   - useMemo / useCallback       : Preserves attempt `questionOrder` and stable submit handler.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET   /api/quizzes/{id}                         -> QuizController.get()
 *   - POST  /api/quizzes/{id}/attempts/start          -> QuizController.startAttempt()
 *   - PATCH /api/quizzes/{id}/attempts/{attemptId}    -> QuizController.saveAttemptDraft()
 *   - POST  /api/quizzes/{id}/attempts                -> QuizController.submit()
 * ============================================================================
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Grid,
  RotateCcw,
} from 'lucide-react'
import {
  getQuiz,
  saveQuizAttemptDraft,
  startQuizAttempt,
  submitQuizAttempt,
} from '@/api/quizzes.api'
import { useTheme } from '@/context/ThemeContext'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { cn } from '@/lib/format'

function getQuestionType(question) {
  return question.structured?.type || 'multiple_choice'
}

function getQuestionId(question, index) {
  return question.structured?.id || `q-${index}`
}

function cleanPrompt(text = '') {
  return String(text).replace(/\*\*/g, '').replace(/\*/g, '').replace(/`/g, '').trim()
}

function isAnswered(value, question) {
  if (value === undefined || value === null || value === '') return false
  if (Array.isArray(value)) return value.length > 0
  if (question && getQuestionType(question) === 'matching') {
    const pairs = question.structured?.pairs || []
    return (
      typeof value === 'object' &&
      pairs.length > 0 &&
      pairs.every((p) => Boolean(value[p.left]))
    )
  }
  return true
}

function checkPracticeCorrect(question, given) {
  if (!isAnswered(given, question)) return false
  const s = question.structured
  if (!s) return given === question.correctIndex
  switch (s.type) {
    case 'multiple_choice':
      return given === s.answer
    case 'true_false':
      return given === s.answer
    case 'multiple_select': {
      const expected = [...(s.answer || [])].sort()
      const actual = [...(Array.isArray(given) ? given : [])].sort()
      return expected.length === actual.length && expected.every((v, i) => v === actual[i])
    }
    case 'identification':
    case 'fill_in_the_blank':
    case 'short_answer': {
      const norm = String(given).trim().toLowerCase()
      return (s.acceptableAnswers || []).some((a) => String(a).trim().toLowerCase() === norm)
    }
    case 'matching':
      return (s.pairs || []).every(
        (p) => String(given?.[p.left] || '').trim().toLowerCase() === String(p.right).trim().toLowerCase(),
      )
    default:
      return false
  }
}

function parseUtcDate(value) {
  if (!value) return null
  const normalized = /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`
  const ts = Date.parse(normalized)
  return Number.isNaN(ts) ? null : ts
}

/**
 * Renders the sliding-card quiz runner with Practice/Exam modes, timer, autosave, and navigator.
 */
export function QuizTakePage() {
  const { id } = useParams()
  const { settings } = useTheme()

  const [quiz, setQuiz] = useState(null)
  const [attemptInfo, setAttemptInfo] = useState(null)
  const [testMode, setTestMode] = useState(null) // 'REVIEW' | 'EXAM'
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [direction, setDirection] = useState('next')
  const [answersByQid, setAnswersByQid] = useState({})
  const [flaggedIds, setFlaggedIds] = useState([])
  const [checkedQids, setCheckedQids] = useState({})
  const [navOpen, setNavOpen] = useState(false)

  const [secondsLeft, setSecondsLeft] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [result, setResult] = useState(null)

  const autoSaveTimerRef = useRef(null)
  const autoSubmittedRef = useRef(false)

  const startSession = useCallback(
    async (requestedMode = null, signal = null) => {
      setLoading(true)
      setError(null)
      setResult(null)
      autoSubmittedRef.current = false
      try {
        const quizData = await getQuiz(id, signal)
        if (signal?.aborted) return
        setQuiz(quizData)

        const resolvedDefault =
          requestedMode ||
          (['TIMED_EXAM', 'MOCK_EXAM'].includes(quizData.mode) ? 'EXAM' : 'REVIEW')
        setTestMode(resolvedDefault)

        const started = await startQuizAttempt(id, resolvedDefault).catch(() => null)
        if (signal?.aborted) return
        setAttemptInfo(started)
        setAnswersByQid(started?.answers && typeof started.answers === 'object' ? started.answers : {})
        setFlaggedIds(Array.isArray(started?.flagged) ? started.flagged : [])
        setCheckedQids({})
        setCurrentIndex(0)
      } catch (err) {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : 'Could not load quiz.')
        }
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [id],
  )

  useEffect(() => {
    const controller = new AbortController()
    void startSession(null, controller.signal)
    return () => controller.abort()
  }, [startSession])

  // Order questions by attempt's questionOrder if present
  const orderedQuestions = useMemo(() => {
    if (!quiz?.questions) return []
    const indexed = quiz.questions.map((q, originalIndex) => ({
      question: q,
      originalIndex,
      qid: getQuestionId(q, originalIndex),
    }))
    const order = attemptInfo?.questionOrder
    if (!Array.isArray(order) || order.length === 0) return indexed
    const rank = new Map(order.map((qid, idx) => [qid, idx]))
    return [...indexed].sort((a, b) => {
      const ra = rank.has(a.qid) ? rank.get(a.qid) : 9999
      const rb = rank.has(b.qid) ? rank.get(b.qid) : 9999
      return ra - rb
    })
  }, [quiz, attemptInfo])

  // Debounced server draft autosave
  useEffect(() => {
    if (!attemptInfo?.id || result || settings?.autoSave === false) return
    clearTimeout(autoSaveTimerRef.current)
    autoSaveTimerRef.current = setTimeout(() => {
      void saveQuizAttemptDraft(id, attemptInfo.id, {
        answers: answersByQid,
        flagged: flaggedIds,
      }).catch(() => {})
    }, 650)
    return () => clearTimeout(autoSaveTimerRef.current)
  }, [answersByQid, flaggedIds, attemptInfo?.id, id, result, settings?.autoSave])

  const handleSubmit = useCallback(async () => {
    if (!id || !quiz || submitting) return
    setSubmitError(null)
    setSubmitting(true)
    clearTimeout(autoSaveTimerRef.current)

    try {
      const selections = []
      quiz.questions.forEach((question, questionIndex) => {
        const qid = getQuestionId(question, questionIndex)
        const value = answersByQid[qid]
        if (!isAnswered(value, question)) return

        const type = getQuestionType(question)
        if (type === 'multiple_choice') {
          selections.push({ questionIndex, choiceIndex: value, answer: value })
        } else {
          selections.push({ questionIndex, answer: value })
        }
      })

      const graded = await submitQuizAttempt(id, {
        answers: selections,
        attemptId: attemptInfo?.id || undefined,
      })
      setResult(graded)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit quiz.')
    } finally {
      setSubmitting(false)
    }
  }, [id, quiz, submitting, answersByQid, attemptInfo?.id])

  // Synchronized countdown timer when deadline is present
  useEffect(() => {
    if (!attemptInfo?.deadline || result) {
      setSecondsLeft(null)
      return
    }
    const deadlineMs = parseUtcDate(attemptInfo.deadline)
    const serverNowMs = parseUtcDate(attemptInfo.serverNow)
    if (!deadlineMs) return
    const offsetMs = serverNowMs ? serverNowMs - Date.now() : 0

    const updateTick = () => {
      const remaining = Math.max(0, Math.ceil((deadlineMs - (Date.now() + offsetMs)) / 1000))
      setSecondsLeft(remaining)
      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true
        void handleSubmit()
      }
    }

    updateTick()
    const timer = setInterval(updateTick, 1000)
    return () => clearInterval(timer)
  }, [attemptInfo?.deadline, attemptInfo?.serverNow, result, handleSubmit])

  function goToQuestion(nextIndex) {
    if (nextIndex === currentIndex || nextIndex < 0 || nextIndex >= orderedQuestions.length) return
    setDirection(nextIndex > currentIndex ? 'next' : 'prev')
    setCurrentIndex(nextIndex)
  }

  function setAnswer(qid, value) {
    setAnswersByQid((prev) => ({ ...prev, [qid]: value }))
  }

  function toggleMultiSelect(qid, choiceIndex) {
    setAnswersByQid((prev) => {
      const current = Array.isArray(prev[qid]) ? prev[qid] : []
      const next = current.includes(choiceIndex)
        ? current.filter((i) => i !== choiceIndex)
        : [...current, choiceIndex]
      return { ...prev, [qid]: next }
    })
  }

  function toggleFlag(qid) {
    setFlaggedIds((prev) => (prev.includes(qid) ? prev.filter((x) => x !== qid) : [...prev, qid]))
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-surface/80 border border-line" />
  }

  if (error || !quiz) {
    return (
      <div className="space-y-4">
        <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Quizzes</span>
        </Link>
        <ErrorBanner message={error || 'Quiz not found.'} onRetry={() => void startSession()} />
      </div>
    )
  }

  if (result) {
    const pct = Math.round(result.percentage)
    return (
      <div className="mx-auto max-w-xl space-y-6 py-8 animate-page-enter">
        <Card padding="lg" className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accentSoft text-success">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="mt-4 text-[13px] font-medium text-inkSoft">{result.quizTitle}</p>
          {result.timedOut && (
            <div className="mt-2">
              <Badge tone="orange">Submitted on Time Limit</Badge>
            </div>
          )}
          <h1 className="mt-1 font-display text-[52px] font-normal tracking-[-0.04em] text-ink">
            {pct}%
          </h1>
          <p className="mt-1 text-[16px] text-inkSoft">
            You scored <strong className="text-ink">{result.score}</strong> out of{' '}
            <strong className="text-ink">{result.totalQuestions}</strong>
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to={`/attempts/${result.id}`}>
              <Button variant="secondary">Review Answers</Button>
            </Link>
            <Button variant="secondary" onClick={() => void startSession(testMode)}>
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

  const totalCount = orderedQuestions.length
  const activeEntry = orderedQuestions[currentIndex]
  if (!activeEntry) {
    return (
      <div className="space-y-4">
        <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Quizzes</span>
        </Link>
        <ErrorBanner message="This quiz has no questions." />
      </div>
    )
  }

  const activeQuestion = activeEntry.question
  const activeQid = activeEntry.qid
  const type = getQuestionType(activeQuestion)
  const choices = activeQuestion.choices ?? activeQuestion.structured?.choices ?? []
  const matchingPairs = activeQuestion.structured?.pairs ?? []
  const matchingRightOptions = matchingPairs.map((p) => p.right).sort((a, b) => a.localeCompare(b))
  const answeredCount = orderedQuestions.filter((entry) =>
    isAnswered(answersByQid[entry.qid], entry.question),
  ).length
  const progressPct = totalCount ? Math.round(((currentIndex + 1) / totalCount) * 100) : 0
  const isFirst = currentIndex === 0
  const isLast = currentIndex === totalCount - 1
  const isFlagged = flaggedIds.includes(activeQid)
  const isChecked = Boolean(checkedQids[activeQid])
  const practiceIsCorrect = isChecked && checkPracticeCorrect(activeQuestion, answersByQid[activeQid])

  const timerLabel =
    secondsLeft !== null
      ? `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')}`
      : null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Top header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/quizzes"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Quizzes</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher: Practice vs Timed Exam */}
          <div className="inline-flex rounded-full bg-surfaceMuted p-0.5 border border-line">
            {[
              { id: 'REVIEW', label: 'Practice' },
              { id: 'EXAM', label: 'Timed Exam' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (testMode !== m.id) void startSession(m.id)
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                  testMode === m.id ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {timerLabel && (
            <Badge tone={secondsLeft <= 60 ? 'red' : 'orange'}>
              <Clock className="h-3.5 w-3.5" />
              <span className="tabular-nums">{timerLabel}</span>
            </Badge>
          )}

          <button
            type="button"
            onClick={() => setNavOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink hover:bg-surfaceMuted"
          >
            <Grid className="h-3.5 w-3.5" />
            <span>
              {currentIndex + 1}/{totalCount} ({answeredCount} answered)
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Question Navigator */}
      {navOpen && (
        <Card padding="sm" className="animate-modal-enter space-y-2.5">
          <p className="text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
            Question Navigator
          </p>
          <div className="flex flex-wrap gap-2">
            {orderedQuestions.map((entry, idx) => {
              const answered = isAnswered(answersByQid[entry.qid], entry.question)
              const flagged = flaggedIds.includes(entry.qid)
              const current = idx === currentIndex
              return (
                <button
                  key={entry.qid}
                  type="button"
                  onClick={() => {
                    goToQuestion(idx)
                    setNavOpen(false)
                  }}
                  className={cn(
                    'relative flex h-9 w-9 items-center justify-center rounded-xl border text-[13px] font-semibold transition-all',
                    current
                      ? 'border-action bg-action text-actionForeground'
                      : answered
                        ? 'border-accentDark/40 bg-accentSoft text-ink'
                        : 'border-line bg-surfaceMuted/60 text-inkSoft hover:text-ink',
                  )}
                >
                  {idx + 1}
                  {flagged && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-warning" />
                  )}
                </button>
              )
            })}
          </div>
        </Card>
      )}

      {/* Title + progress bar */}
      <div>
        <h1 className="font-display text-[28px] sm:text-[32px] font-normal tracking-[-0.03em] text-ink">
          {quiz.title}
        </h1>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-action transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {submitError && <ErrorBanner message={submitError} />}

      {/* Active question card */}
      <div className="overflow-hidden py-1">
        <Card
          key={activeQid}
          padding="lg"
          className={direction === 'next' ? 'animate-slide-from-right' : 'animate-slide-from-left'}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-inkFaint">
              Question {currentIndex + 1} · {type.replace(/_/g, ' ')}
            </p>
            <button
              type="button"
              onClick={() => toggleFlag(activeQid)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors',
                isFlagged
                  ? 'bg-bookSoft text-warning'
                  : 'bg-surfaceMuted text-inkSoft hover:text-ink',
              )}
            >
              <Flag className={cn('h-3 w-3', isFlagged && 'fill-current')} />
              <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
            </button>
          </div>

          <h2 className="mt-2 text-[19px] font-semibold leading-snug text-ink">
            {cleanPrompt(activeQuestion.text)}
          </h2>

          {type === 'true_false' ? (
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { label: 'True', value: true },
                { label: 'False', value: false },
              ].map(({ label, value }) => {
                const selected = answersByQid[activeQid] === value
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setAnswer(activeQid, value)}
                    className={cn(
                      'h-14 rounded-2xl border text-[16px] font-medium transition-all duration-200',
                      selected
                        ? 'border-action bg-action text-actionForeground shadow-sm'
                        : 'border-line bg-surfaceMuted/60 text-ink hover:bg-surfaceMuted',
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          ) : type === 'identification' || type === 'fill_in_the_blank' || type === 'short_answer' ? (
            <div className="mt-6">
              <input
                type="text"
                value={String(answersByQid[activeQid] ?? '')}
                onChange={(e) => setAnswer(activeQid, e.target.value)}
                placeholder="Type your answer…"
                className="w-full h-12 rounded-2xl bg-surfaceMuted/70 border border-line px-4 text-[15px] text-ink placeholder:text-inkFaint focus:bg-surface focus:border-accentDark focus:outline-none focus:ring-4 focus:ring-accentDark/15"
              />
            </div>
          ) : type === 'matching' ? (
            <div className="mt-6 space-y-3">
              {matchingPairs.map((pair, idx) => {
                const currentMap =
                  answersByQid[activeQid] && typeof answersByQid[activeQid] === 'object'
                    ? answersByQid[activeQid]
                    : {}
                return (
                  <div
                    key={idx}
                    className="grid items-center gap-2 rounded-2xl border border-line bg-surfaceMuted/40 p-3 sm:grid-cols-2"
                  >
                    <span className="text-[14px] font-medium text-ink">{pair.left}</span>
                    <select
                      value={currentMap[pair.left] || ''}
                      onChange={(e) =>
                        setAnswer(activeQid, {
                          ...currentMap,
                          [pair.left]: e.target.value,
                        })
                      }
                      className="h-10 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink"
                    >
                      <option value="">Choose match…</option>
                      {matchingRightOptions.map((opt, oIdx) => (
                        <option key={oIdx} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                )
              })}
            </div>
          ) : type === 'multiple_select' ? (
            <div className="mt-6 space-y-2.5">
              {choices.map((choice, cIndex) => {
                const current = Array.isArray(answersByQid[activeQid]) ? answersByQid[activeQid] : []
                const selected = current.includes(cIndex)
                return (
                  <button
                    key={cIndex}
                    type="button"
                    onClick={() => toggleMultiSelect(activeQid, cIndex)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px] transition-all',
                      selected
                        ? 'border-action bg-action/[0.08] text-ink font-medium shadow-sm'
                        : 'border-line bg-surfaceMuted/60 text-ink hover:bg-surfaceMuted',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[12px] font-semibold',
                        selected
                          ? 'bg-action text-actionForeground'
                          : 'bg-surface border border-line text-inkSoft',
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
            <div className="mt-6 space-y-2.5">
              {choices.map((choice, cIndex) => {
                const selected = answersByQid[activeQid] === cIndex
                return (
                  <button
                    key={cIndex}
                    type="button"
                    onClick={() => setAnswer(activeQid, cIndex)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[15px] transition-all',
                      selected
                        ? 'border-action bg-action/[0.08] text-ink font-medium shadow-sm'
                        : 'border-line bg-surfaceMuted/60 text-ink hover:bg-surfaceMuted hover:border-lineStrong',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold',
                        selected
                          ? 'bg-action text-actionForeground'
                          : 'bg-surface border border-line text-inkSoft',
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

          {/* Practice Mode instant feedback */}
          {testMode === 'REVIEW' && isAnswered(answersByQid[activeQid], activeQuestion) && (
            <div className="mt-5 border-t border-line pt-4 space-y-3">
              {!isChecked ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCheckedQids((prev) => ({ ...prev, [activeQid]: true }))}
                >
                  Check Answer
                </Button>
              ) : (
                <div
                  className={cn(
                    'rounded-2xl border p-3.5 text-[13px]',
                    practiceIsCorrect
                      ? 'border-success/30 bg-accentSoft/60 text-ink'
                      : 'border-danger/30 bg-danger/10 text-ink',
                  )}
                >
                  <p className="font-semibold">
                    {practiceIsCorrect ? 'Correct!' : 'Not quite — review this after submitting.'}
                  </p>
                  {settings?.showExplanations !== false && activeQuestion.structured?.explanation && (
                    <p className="mt-1 text-inkSoft">{activeQuestion.structured.explanation}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Bottom controls */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <Button
          variant="secondary"
          disabled={isFirst}
          onClick={() => goToQuestion(currentIndex - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Back</span>
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Question progress">
          {orderedQuestions.map((entry, idx) => {
            const active = idx === currentIndex
            const answered = isAnswered(answersByQid[entry.qid], entry.question)
            const flagged = flaggedIds.includes(entry.qid)
            return (
              <button
                key={entry.qid}
                type="button"
                onClick={() => goToQuestion(idx)}
                aria-label={`Go to question ${idx + 1}`}
                className={cn(
                  'h-2.5 rounded-full transition-all duration-200',
                  active
                    ? 'w-7 bg-action'
                    : flagged
                      ? 'w-2.5 bg-warning'
                      : answered
                        ? 'w-2.5 bg-accentDark/75 hover:bg-action'
                        : 'w-2.5 bg-line hover:bg-lineStrong',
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
