/**
 * ============================================================================
 * FILE: src/pages/QuizzesPage.tsx
 * PURPOSE:
 *   Displays the user's practice quizzes and clickable attempt history at `/quizzes`,
 *   plus a New Quiz modal supporting both AI Generation (from Reviewers) and
 *   manual multiple-choice creation.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads `GET /api/quizzes`, `GET /api/attempts`, and
 *                    `GET /api/reviewers` in parallel on mount.
 *   - useState     : Manages modal state, mode (`ai` vs `manual`), question count,
 *                    reviewer selection, and manual question drafts.
 *   - useNavigate  : Opens newly generated quizzes directly at `/quizzes/:id/take`.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/quizzes
 *   - GET    /api/attempts
 *   - GET    /api/reviewers
 *   - POST   /api/ai/general      (generates multiple-choice questions JSON)
 *   - POST   /api/quizzes         (saves the quiz)
 *   - DELETE /api/quizzes/{id}
 * ============================================================================
 */

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, HelpCircle, Play, Plus, Sparkles, Trash2 } from 'lucide-react'
import { generateWithAi, parseAiJson } from '@/api/ai.api'
import { createQuiz, deleteQuiz, listAttempts, listQuizzes } from '@/api/quizzes.api'
import { listReviewers } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { cn, formatDate } from '@/lib/format'
import type { Reviewer } from '@/types/api'

interface DraftQuestion {
  text: string
  choices: string[]
  correctIndex: number
}

const QUESTION_COUNTS = [5, 10, 15] as const

/**
 * Helper to create a blank 4-choice question for the manual quiz builder form.
 */
function emptyQuestion(): DraftQuestion {
  return { text: '', choices: ['', '', '', ''], correctIndex: 0 }
}

/**
 * Builds a strict JSON-only prompt asking Memoria AI to generate 4-choice quiz questions
 * strictly from the selected Reviewer study guides.
 */
function buildQuizPrompt(title: string, count: number, sourceReviewers: Reviewer[]): string {
  const combined = sourceReviewers
    .map((r, idx) => `--- REVIEWER ${idx + 1}: ${r.title} ---\n${r.content}`)
    .join('\n\n')

  return [
    `Create exactly ${count} multiple-choice practice quiz questions for "${title}" based strictly on the study material below.`,
    'Return ONLY a valid JSON array with no markdown fences and no extra commentary.',
    'Each item in the JSON array MUST match this exact schema:',
    '{"text": "Question prompt (plain text, no markdown)", "choices": ["Option A", "Option B", "Option C", "Option D"], "correctIndex": 0}',
    'Rules:',
    '- Exactly 4 distinct choices per question (each under 250 characters).',
    '- correctIndex must be an integer 0, 1, 2, or 3.',
    '- Do not include markdown ** or * symbols in question text or choices.',
    '',
    combined,
  ].join('\n')
}

/**
 * Fetches quizzes, recent attempts, and reviewers in one parallel batch.
 */
async function loadQuizzesPageData(signal: AbortSignal) {
  const [quizzes, attempts, reviewers] = await Promise.all([
    listQuizzes(signal),
    listAttempts(signal),
    listReviewers(signal),
  ])
  return { quizzes, attempts, reviewers }
}

/**
 * Renders the Quizzes & Attempt History page at `/quizzes`.
 */
export function QuizzesPage() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsyncData(loadQuizzesPageData, [])

  const [modalOpen, setModalOpen] = useState(false)
  const [createMode, setCreateMode] = useState<'ai' | 'manual'>('ai')
  const [title, setTitle] = useState('')
  const [questionCount, setQuestionCount] = useState<number>(5)
  const [selectedReviewerIds, setSelectedReviewerIds] = useState<string[]>([])
  const [questions, setQuestions] = useState<DraftQuestion[]>([emptyQuestion()])
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const quizzes = data?.quizzes ?? []
  const attempts = data?.attempts ?? []
  const reviewers = data?.reviewers ?? []

  /**
   * Updates a specific manual question's text or correct answer index.
   */
  function updateQuestion(index: number, patch: Partial<DraftQuestion>) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)))
  }

  /**
   * Updates one choice string inside a manual question immutably.
   */
  function updateChoice(qIndex: number, cIndex: number, value: string) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const nextChoices = q.choices.map((c, j) => (j === cIndex ? value : c))
        return { ...q, choices: nextChoices }
      }),
    )
  }

  /**
   * Toggles a linked reviewer ID when creating a quiz.
   */
  function toggleReviewer(reviewerId: string) {
    setSelectedReviewerIds((prev) =>
      prev.includes(reviewerId) ? prev.filter((id) => id !== reviewerId) : [...prev, reviewerId],
    )
  }

  /**
   * Creates a quiz via AI (`POST /api/ai/general` -> `POST /api/quizzes`) or manual builder.
   */
  async function handleCreateQuiz(event: FormEvent) {
    event.preventDefault()
    setActionError(null)

    if (createMode === 'ai') {
      if (selectedReviewerIds.length === 0) {
        setActionError('Select at least one Reviewer for AI to generate questions from.')
        return
      }
      setSaving(true)
      try {
        const selectedReviewers = reviewers.filter((r) => selectedReviewerIds.includes(r.id))
        const prompt = buildQuizPrompt(title.trim(), questionCount, selectedReviewers)
        const generated = await generateWithAi(prompt, 'system')
        const parsed = parseAiJson<DraftQuestion[]>(generated.text)

        const validQuestions = parsed
          .filter(
            (q) =>
              typeof q?.text === 'string' &&
              q.text.trim().length > 0 &&
              Array.isArray(q.choices) &&
              q.choices.length === 4 &&
              typeof q.correctIndex === 'number' &&
              q.correctIndex >= 0 &&
              q.correctIndex < 4,
          )
          .map((q) => ({
            text: q.text.trim().slice(0, 950),
            choices: q.choices.map((c) => String(c).trim().slice(0, 290)),
            correctIndex: q.correctIndex,
          }))

        if (validQuestions.length === 0) {
          throw new Error('AI did not return valid 4-choice questions. Please try again.')
        }

        const created = await createQuiz({
          title: title.trim(),
          mode: 'PRACTICE',
          questions: validQuestions,
          reviewerIds: selectedReviewerIds,
        })

        setTitle('')
        setSelectedReviewerIds([])
        setModalOpen(false)
        navigate(`/quizzes/${created.id}/take`)
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not generate quiz.')
      } finally {
        setSaving(false)
      }
      return
    }

    // Manual quiz creation
    const cleanedQuestions = questions.map((q) => ({
      text: q.text.trim(),
      choices: q.choices.map((c) => c.trim()),
      correctIndex: q.correctIndex,
    }))

    const hasBlank = cleanedQuestions.some((q) => !q.text || q.choices.some((c) => !c))
    if (hasBlank) {
      setActionError('Please fill in every question and all 4 choices.')
      return
    }

    setSaving(true)
    try {
      await createQuiz({
        title: title.trim(),
        mode: 'PRACTICE',
        questions: cleanedQuestions,
        reviewerIds: selectedReviewerIds,
      })
      setTitle('')
      setSelectedReviewerIds([])
      setQuestions([emptyQuestion()])
      setModalOpen(false)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create quiz.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Deletes a quiz via `DELETE /api/quizzes/{id}`.
   */
  async function handleDeleteQuiz(id: string) {
    if (!window.confirm('Delete this quiz permanently?')) return
    setActionError(null)
    try {
      await deleteQuiz(id)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete quiz.')
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#515F53]">Practice</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-[#22312B]">Quizzes</h1>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Quiz</span>
        </Button>
      </div>

      {(error || actionError) && <ErrorBanner message={actionError || error!} onRetry={reload} />}

      {/* Quizzes grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-6 w-6" />}
          title="No quizzes yet"
          description="Generate a practice quiz from your reviewers with AI or write questions manually."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Sparkles className="h-4 w-4" />
              <span>Generate First Quiz</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} padding="md" className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#22312B] line-clamp-1">
                    {quiz.title}
                  </h2>
                  <Badge tone="orange">{quiz.questions.length} Qs</Badge>
                </div>
                <p className="mt-1 text-[13px] text-[#515F53]">Created {formatDate(quiz.createdAt)}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#DDE0D2]">
                <Link to={`/quizzes/${quiz.id}/take`}>
                  <Button size="sm">
                    <Play className="h-3.5 w-3.5" />
                    <span>Take Quiz</span>
                  </Button>
                </Link>
                {!quiz.hasAttempts && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteQuiz(quiz.id)}
                    className="text-[#A83730] hover:bg-[#A83730]/10"
                    title="Delete quiz"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Clickable Attempt history */}
      {attempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#22312B]">Recent Attempts</h2>
          <Card padding="none" className="divide-y divide-[#DDE0D2] overflow-hidden">
            {attempts.slice(0, 6).map((attempt) => {
              const pct = Math.round(attempt.percentage)
              return (
                <Link
                  key={attempt.id}
                  to={`/attempts/${attempt.id}`}
                  className="group flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#EFF0E4]/60 active:bg-[#EFF0E4]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-[#22312B] group-hover:text-[#2B4837] transition-colors">
                      {attempt.quizTitle}
                    </p>
                    <p className="text-[12px] text-[#515F53]">
                      {attempt.score} / {attempt.totalQuestions} correct · {formatDate(attempt.completedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge tone={pct >= 75 ? 'green' : pct >= 50 ? 'orange' : 'red'}>{pct}%</Badge>
                    <ArrowRight className="h-4 w-4 text-[#636E5E] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#2B4837]" />
                  </div>
                </Link>
              )
            })}
          </Card>
        </section>
      )}

      {/* Create Quiz Modal (AI Generation + Manual option) */}
      <Modal
        open={modalOpen}
        title="New Quiz"
        subtitle="Generate practice questions from your reviewers with Memoria AI or write them manually."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateQuiz} className="space-y-5">
          {actionError && <ErrorBanner message={actionError} />}

          {/* Mode segmented control */}
          <div className="inline-flex rounded-full bg-[#EFF0E4] p-1">
            <button
              type="button"
              onClick={() => setCreateMode('ai')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all',
                createMode === 'ai'
                  ? 'bg-[#FFFFF9] text-[#22312B] shadow-sm'
                  : 'text-[#515F53] hover:text-[#22312B]',
              )}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#496327]" />
              <span>Generate with AI</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateMode('manual')}
              className={cn(
                'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all',
                createMode === 'manual'
                  ? 'bg-[#FFFFF9] text-[#22312B] shadow-sm'
                  : 'text-[#515F53] hover:text-[#22312B]',
              )}
            >
              Create Manually
            </button>
          </div>

          <Input
            id="quiz-title"
            label="Quiz Title"
            placeholder="e.g. Data Analytics Practice Quiz"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            required
          />

          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-[#22312B]">
              Source Reviewers {createMode === 'ai' ? '(required for AI)' : '(optional)'}
            </span>
            {reviewers.length === 0 ? (
              <p className="rounded-2xl bg-[#EFF0E4] px-4 py-3 text-[13px] text-[#515F53]">
                No reviewers yet. Create a reviewer first to generate AI quizzes.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto rounded-2xl bg-[#EFF0E4] p-3">
                {reviewers.map((rev) => {
                  const selected = selectedReviewerIds.includes(rev.id)
                  return (
                    <button
                      key={rev.id}
                      type="button"
                      onClick={() => toggleReviewer(rev.id)}
                      className={cn(
                        'rounded-full px-3 py-1 text-[12px] font-medium transition-all active:scale-[0.96]',
                        selected
                          ? 'bg-[#2B4837] text-[#FFFFF5]'
                          : 'bg-[#FFFFF9] text-[#22312B] border border-[#DDE0D2] hover:border-[#2B4837]',
                      )}
                    >
                      {rev.title}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {createMode === 'ai' ? (
            <div className="space-y-1.5">
              <span className="block text-[13px] font-medium text-[#22312B]">Number of Questions</span>
              <div className="flex gap-2">
                {QUESTION_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all active:scale-[0.96]',
                      questionCount === count
                        ? 'bg-[#2B4837] text-[#FFFFF5]'
                        : 'bg-[#EFF0E4] text-[#515F53] hover:text-[#22312B]',
                    )}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Manual question builder */
            <div className="space-y-4">
              {questions.map((q, qIndex) => (
                <div key={qIndex} className="rounded-2xl bg-[#EFF0E4] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[#22312B]">Question {qIndex + 1}</span>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIndex))}
                        className="text-[12px] font-medium text-[#A83730] hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    placeholder="Enter question prompt…"
                    value={q.text}
                    onChange={(e) => updateQuestion(qIndex, { text: e.target.value })}
                    className="w-full h-10 rounded-xl bg-[#FFFFF9] border border-[#DDE0D2] px-3.5 text-[14px] focus:border-[#2B4837] focus:outline-none"
                    required
                  />

                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.choices.map((choice, cIndex) => (
                      <label
                        key={cIndex}
                        className={cn(
                          'flex items-center gap-2 rounded-xl bg-[#FFFFF9] border px-3 py-2 cursor-pointer transition-colors',
                          q.correctIndex === cIndex ? 'border-[#286B44] ring-2 ring-[#286B44]/20' : 'border-[#DDE0D2]',
                        )}
                      >
                        <input
                          type="radio"
                          name={`correct-${qIndex}`}
                          checked={q.correctIndex === cIndex}
                          onChange={() => updateQuestion(qIndex, { correctIndex: cIndex })}
                          className="accent-[#286B44]"
                        />
                        <input
                          type="text"
                          placeholder={`Choice ${String.fromCharCode(65 + cIndex)}`}
                          value={choice}
                          onChange={(e) => updateChoice(qIndex, cIndex, e.target.value)}
                          className="w-full bg-transparent text-[13px] focus:outline-none"
                          required
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setQuestions((prev) => [...prev, emptyQuestion()])}
              >
                <Plus className="h-4 w-4" />
                <span>Add Question</span>
              </Button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {createMode === 'ai' ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{saving ? 'Generating…' : 'Generate Quiz'}</span>
                </>
              ) : (
                <span>Create Quiz</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
