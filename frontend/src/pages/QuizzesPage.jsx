/**
 * ============================================================================
 * FILE: src/pages/QuizzesPage.jsx
 * PURPOSE:
 *   Displays the user's practice quizzes and clickable attempt history at `/quizzes`,
 *   supporting AI Generation, full 7-type manual quiz authoring, editing
 *   (`PUT /api/quizzes/{id}`), sharing, and favoriting.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads `GET /api/quizzes`, `GET /api/attempts`, and
 *                    `GET /api/reviewers` in parallel on mount.
 *   - useState     : Manages create/edit modal state, mode (`ai` vs `manual`),
 *                    quiz settings, reviewer selection, and 7-type question drafts.
 *   - useNavigate  : Opens newly generated quizzes directly at `/quizzes/:id/take`.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/quizzes
 *   - GET    /api/attempts
 *   - GET    /api/reviewers
 *   - POST   /api/ai/general      (generates multiple-choice questions JSON)
 *   - POST   /api/quizzes         (saves a new quiz)
 *   - PUT    /api/quizzes/{id}    (updates quiz settings/questions)
 *   - DELETE /api/quizzes/{id}
 * ============================================================================
 */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  HelpCircle,
  Lock,
  Pencil,
  Play,
  Plus,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { generateWithAi, parseAiJson } from '@/api/ai.api'
import { createQuiz, deleteQuiz, listAttempts, listQuizzes, updateQuiz } from '@/api/quizzes.api'
import { listReviewers } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useWorkbenchMeta } from '@/hooks/useWorkbenchMeta'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { AiSourceSelect } from '@/components/ai/AiSourceSelect'
import { FavoriteButton } from '@/components/library/FavoriteButton'
import { ShareDialog } from '@/components/sharing/ShareDialog'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { cn, formatDate } from '@/lib/format'

const QUESTION_COUNTS = [5, 10, 15]
const QUIZ_MODES = [
  { id: 'PRACTICE', label: 'Practice' },
  { id: 'QUIZ', label: 'Standard Quiz' },
  { id: 'PRACTICE_EXAM', label: 'Practice Exam' },
  { id: 'TIMED_EXAM', label: 'Timed Exam' },
  { id: 'MOCK_EXAM', label: 'Mock Exam' },
  { id: 'MASTERY_TEST', label: 'Mastery Test' },
]

const QUESTION_TYPES = [
  { id: 'multiple_choice', label: 'Multiple Choice' },
  { id: 'multiple_select', label: 'Multiple Select' },
  { id: 'true_false', label: 'True / False' },
  { id: 'identification', label: 'Identification' },
  { id: 'fill_in_the_blank', label: 'Fill in the Blank' },
  { id: 'short_answer', label: 'Short Answer' },
  { id: 'matching', label: 'Matching Pairs' },
]

function makeQuestionId() {
  return `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function emptyDraftQuestion(type = 'multiple_choice') {
  return {
    id: makeQuestionId(),
    type,
    text: '',
    choices: ['', '', '', ''],
    correctIndex: 0,
    multiAnswer: [0],
    boolAnswer: true,
    acceptableAnswersText: '',
    pairs: [
      { left: '', right: '' },
      { left: '', right: '' },
    ],
    explanation: '',
  }
}

function questionToDraft(q, idx) {
  const s = q.structured
  if (!s) {
    return {
      ...emptyDraftQuestion('multiple_choice'),
      id: `q-${idx}`,
      text: q.text || '',
      choices: Array.isArray(q.choices) && q.choices.length >= 2 ? q.choices : ['', '', '', ''],
      correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
    }
  }
  const type = s.type || 'multiple_choice'
  return {
    id: s.id || `q-${idx}`,
    type,
    text: q.text || s.question || '',
    choices: Array.isArray(s.choices) && s.choices.length >= 2 ? s.choices : ['', '', '', ''],
    correctIndex: typeof s.answer === 'number' ? s.answer : 0,
    multiAnswer: Array.isArray(s.answer) ? s.answer : [0],
    boolAnswer: typeof s.answer === 'boolean' ? s.answer : true,
    acceptableAnswersText: Array.isArray(s.acceptableAnswers) ? s.acceptableAnswers.join(', ') : '',
    pairs:
      Array.isArray(s.pairs) && s.pairs.length >= 2
        ? s.pairs.map((p) => ({ left: p.left || '', right: p.right || '' }))
        : [
            { left: '', right: '' },
            { left: '', right: '' },
          ],
    explanation: s.explanation || '',
  }
}

function draftToApiQuestion(d) {
  const text = d.text.trim()
  const explanation = d.explanation?.trim()
  const baseStructured = {
    id: d.id || makeQuestionId(),
    type: d.type,
    question: text,
    ...(explanation ? { explanation } : {}),
  }

  if (d.type === 'multiple_choice') {
    const choices = d.choices.map((c) => c.trim()).filter(Boolean)
    const answer = Math.min(d.correctIndex, Math.max(0, choices.length - 1))
    return {
      text,
      choices,
      correctIndex: answer,
      structured: { ...baseStructured, choices, answer },
    }
  }
  if (d.type === 'multiple_select') {
    const choices = d.choices.map((c) => c.trim()).filter(Boolean)
    const answer = [...new Set(d.multiAnswer)].filter((i) => i >= 0 && i < choices.length)
    return {
      text,
      choices,
      correctIndex: null,
      structured: { ...baseStructured, choices, answer },
    }
  }
  if (d.type === 'true_false') {
    return {
      text,
      choices: ['True', 'False'],
      correctIndex: null,
      structured: { ...baseStructured, answer: Boolean(d.boolAnswer) },
    }
  }
  if (d.type === 'matching') {
    const pairs = d.pairs
      .map((p) => ({ left: p.left.trim(), right: p.right.trim() }))
      .filter((p) => p.left && p.right)
    return {
      text,
      choices: null,
      correctIndex: null,
      structured: { ...baseStructured, pairs },
    }
  }
  const acceptableAnswers = d.acceptableAnswersText
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean)
  return {
    text,
    choices: null,
    correctIndex: null,
    structured: { ...baseStructured, acceptableAnswers },
  }
}

function buildQuizPrompt(title, count, sourceReviewers) {
  const combined = sourceReviewers
    .map((r, idx) => `--- REVIEWER ${idx + 1}: ${r.title} ---\n${r.content}`)
    .join('\n\n')

  return [
    `Create exactly ${count} multiple-choice practice quiz questions for "${title}" based strictly on the study material below.`,
    'Return ONLY a valid JSON array with no markdown fences and no extra commentary.',
    'Each item in the JSON array MUST match this exact schema:',
    '{"text": "Question prompt (plain text, no markdown)", "choices": ["Option A", "Option B", "Option C", "Option D"], "correctIndex": 0, "explanation": "Brief explanation"}',
    'Rules:',
    '- Exactly 4 distinct choices per question (each under 250 characters).',
    '- correctIndex must be an integer 0, 1, 2, or 3.',
    '- Do not include markdown ** or * symbols in question text or choices.',
    '',
    combined,
  ].join('\n')
}

async function loadQuizzesPageData(signal) {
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
  const { isFavorite, toggleFavorite } = useWorkbenchMeta()

  const [modalOpen, setModalOpen] = useState(false)
  const [editingQuiz, setEditingQuiz] = useState(null)
  const [createMode, setCreateMode] = useState('ai')
  const [aiSource, setAiSource] = useState('system')

  const [title, setTitle] = useState('')
  const [quizMode, setQuizMode] = useState('PRACTICE')
  const [timeLimitMinutes, setTimeLimitMinutes] = useState('')
  const [randomizeQuestions, setRandomizeQuestions] = useState(false)
  const [questionCount, setQuestionCount] = useState(5)
  const [selectedReviewerIds, setSelectedReviewerIds] = useState([])
  const [questions, setQuestions] = useState([emptyDraftQuestion()])
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [shareQuiz, setShareQuiz] = useState(null)

  const quizzes = data?.quizzes ?? []
  const attempts = data?.attempts ?? []
  const reviewers = data?.reviewers ?? []

  function openCreateModal() {
    setEditingQuiz(null)
    setCreateMode('ai')
    setTitle('')
    setQuizMode('PRACTICE')
    setTimeLimitMinutes('')
    setRandomizeQuestions(false)
    setSelectedReviewerIds([])
    setQuestions([emptyDraftQuestion()])
    setActionError(null)
    setModalOpen(true)
  }

  function openEditModal(quiz) {
    setEditingQuiz(quiz)
    setCreateMode('manual')
    setTitle(quiz.title || '')
    setQuizMode(quiz.mode || 'PRACTICE')
    setTimeLimitMinutes(quiz.timeLimitMinutes ? String(quiz.timeLimitMinutes) : '')
    setRandomizeQuestions(Boolean(quiz.configuration?.randomizeQuestions))
    setSelectedReviewerIds((quiz.reviewers || []).map((r) => r.id))
    setQuestions((quiz.questions || []).map(questionToDraft))
    setActionError(null)
    setModalOpen(true)
  }

  function updateQuestion(index, patch) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)))
  }

  function updateChoice(qIndex, cIndex, value) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const nextChoices = q.choices.map((c, j) => (j === cIndex ? value : c))
        return { ...q, choices: nextChoices }
      }),
    )
  }

  function toggleMultiAnswer(qIndex, cIndex) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const has = q.multiAnswer.includes(cIndex)
        const next = has ? q.multiAnswer.filter((x) => x !== cIndex) : [...q.multiAnswer, cIndex]
        return { ...q, multiAnswer: next }
      }),
    )
  }

  function updatePair(qIndex, pIndex, side, value) {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q
        const nextPairs = q.pairs.map((p, j) => (j === pIndex ? { ...p, [side]: value } : p))
        return { ...q, pairs: nextPairs }
      }),
    )
  }

  function toggleReviewer(reviewerId) {
    setSelectedReviewerIds((prev) =>
      prev.includes(reviewerId) ? prev.filter((id) => id !== reviewerId) : [...prev, reviewerId],
    )
  }

  async function handleSubmitQuiz(event) {
    event.preventDefault()
    setActionError(null)

    const parsedLimit = timeLimitMinutes ? Math.max(1, Math.min(300, Number(timeLimitMinutes))) : null
    const configuration = { randomizeQuestions }

    if (!editingQuiz && createMode === 'ai') {
      if (selectedReviewerIds.length === 0) {
        setActionError('Select at least one Reviewer for AI to generate questions from.')
        return
      }
      setSaving(true)
      try {
        const selectedReviewers = reviewers.filter((r) => selectedReviewerIds.includes(r.id))
        const prompt = buildQuizPrompt(title.trim(), questionCount, selectedReviewers)
        const generated = await generateWithAi(prompt, aiSource)
        const parsed = parseAiJson(generated.text)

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
          .map((q, idx) => {
            const text = q.text.trim().slice(0, 950)
            const choices = q.choices.map((c) => String(c).trim().slice(0, 290))
            return {
              text,
              choices,
              correctIndex: q.correctIndex,
              structured: {
                id: `${makeQuestionId()}-${idx}`,
                type: 'multiple_choice',
                question: text,
                choices,
                answer: q.correctIndex,
                ...(q.explanation ? { explanation: String(q.explanation).trim() } : {}),
              },
            }
          })

        if (validQuestions.length === 0) {
          throw new Error('AI did not return valid 4-choice questions. Please try again.')
        }

        const created = await createQuiz({
          title: title.trim(),
          mode: quizMode,
          questions: validQuestions,
          reviewerIds: selectedReviewerIds,
          timeLimitMinutes: parsedLimit,
          configuration,
        })

        setModalOpen(false)
        navigate(`/quizzes/${created.id}/take`)
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Could not generate quiz.')
      } finally {
        setSaving(false)
      }
      return
    }

    // Manual Create or Edit
    const finalQuestions =
      editingQuiz?.hasAttempts
        ? editingQuiz.questions
        : questions.map(draftToApiQuestion)

    // Client-side sanity check when editable
    if (!editingQuiz?.hasAttempts) {
      for (let i = 0; i < finalQuestions.length; i++) {
        const fq = finalQuestions[i]
        const s = fq.structured
        if (!fq.text) {
          setActionError(`Question ${i + 1} needs prompt text.`)
          return
        }
        if ((s.type === 'multiple_choice' || s.type === 'multiple_select') && s.choices.length < 2) {
          setActionError(`Question ${i + 1} needs at least 2 choices.`)
          return
        }
        if (s.type === 'multiple_select' && s.answer.length === 0) {
          setActionError(`Question ${i + 1} needs at least one selected answer.`)
          return
        }
        if (
          ['identification', 'fill_in_the_blank', 'short_answer'].includes(s.type) &&
          s.acceptableAnswers.length === 0
        ) {
          setActionError(`Question ${i + 1} needs at least one acceptable answer.`)
          return
        }
        if (s.type === 'matching' && s.pairs.length < 2) {
          setActionError(`Question ${i + 1} needs at least 2 matching pairs.`)
          return
        }
      }
    }

    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        mode: quizMode,
        questions: finalQuestions,
        reviewerIds: selectedReviewerIds,
        timeLimitMinutes: parsedLimit,
        configuration,
      }
      if (editingQuiz) {
        await updateQuiz(editingQuiz.id, payload)
      } else {
        await createQuiz(payload)
      }
      setModalOpen(false)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save quiz.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteQuiz(id) {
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
          <p className="text-[13px] font-medium text-inkSoft">Practice</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            Quizzes
          </h1>
        </div>
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          <span>New Quiz</span>
        </Button>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-3xl bg-surface/80 border border-line" />
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="h-6 w-6" />}
          title="No quizzes yet"
          description="Generate a practice quiz from your reviewers with AI or build one with 7 question types."
          action={
            <Button onClick={openCreateModal}>
              <Sparkles className="h-4 w-4" />
              <span>Create First Quiz</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} padding="md" className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-ink line-clamp-1">
                    {quiz.title}
                  </h2>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge tone="orange">{quiz.questions.length} Qs</Badge>
                    <FavoriteButton
                      active={isFavorite('QUIZ', quiz.id)}
                      onClick={() => void toggleFavorite('QUIZ', quiz.id)}
                    />
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-inkSoft">
                  <span>{quiz.mode.replace(/_/g, ' ')}</span>
                  {quiz.timeLimitMinutes && <span>· {quiz.timeLimitMinutes} min</span>}
                  <span>· {formatDate(quiz.createdAt)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line">
                <Link to={`/quizzes/${quiz.id}/take`}>
                  <Button size="sm">
                    <Play className="h-3.5 w-3.5" />
                    <span>Take Quiz</span>
                  </Button>
                </Link>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShareQuiz(quiz)}
                    title="Share quiz"
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEditModal(quiz)}
                    title="Edit quiz"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  {!quiz.hasAttempts && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDeleteQuiz(quiz.id)}
                      className="text-danger hover:bg-danger/10"
                      title="Delete quiz"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {attempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">Recent Attempts</h2>
          <Card padding="none" className="divide-y divide-line overflow-hidden">
            {attempts.slice(0, 8).map((attempt) => {
              const pct = Math.round(attempt.percentage)
              return (
                <Link
                  key={attempt.id}
                  to={`/attempts/${attempt.id}`}
                  className="group flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-surfaceMuted/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-ink group-hover:text-action transition-colors">
                      {attempt.quizTitle}
                    </p>
                    <p className="text-[12px] text-inkSoft">
                      {attempt.score} / {attempt.totalQuestions} correct · {attempt.testMode || 'REVIEW'} ·{' '}
                      {formatDate(attempt.completedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Badge tone={pct >= 75 ? 'green' : pct >= 50 ? 'orange' : 'red'}>{pct}%</Badge>
                    <ArrowRight className="h-4 w-4 text-inkFaint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-action" />
                  </div>
                </Link>
              )
            })}
          </Card>
        </section>
      )}

      {/* Create / Edit Quiz Modal */}
      <Modal
        open={modalOpen}
        size="lg"
        title={editingQuiz ? 'Edit Quiz' : 'New Quiz'}
        subtitle={
          editingQuiz
            ? 'Update quiz title, settings, linked reviewers, or questions.'
            : 'Generate practice questions with Memoria AI or author all 7 question types manually.'
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmitQuiz} className="space-y-5">
          {actionError && <ErrorBanner message={actionError} />}

          {!editingQuiz && (
            <div className="inline-flex rounded-full bg-surfaceMuted p-1">
              <button
                type="button"
                onClick={() => setCreateMode('ai')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all',
                  createMode === 'ai' ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
                )}
              >
                <Sparkles className="h-3.5 w-3.5 text-accentDark" />
                <span>Generate with AI</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateMode('manual')}
                className={cn(
                  'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all',
                  createMode === 'manual' ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
                )}
              >
                Build Manually (7 Types)
              </button>
            </div>
          )}

          {!editingQuiz && createMode === 'ai' && (
            <AiSourceSelect value={aiSource} onChange={setAiSource} />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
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
              <label htmlFor="quiz-mode" className="block text-[13px] font-medium text-ink">
                Quiz Mode
              </label>
              <select
                id="quiz-mode"
                value={quizMode}
                onChange={(e) => setQuizMode(e.target.value)}
                className="h-11 w-full rounded-2xl border border-line bg-surfaceMuted/70 px-4 text-[14px] text-ink focus:border-accentDark focus:outline-none"
              >
                {QUIZ_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              id="quiz-time-limit"
              label="Time Limit (minutes, optional)"
              type="number"
              min={1}
              max={300}
              placeholder="Untimed unless exam mode"
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(e.target.value)}
            />

            <label className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surfaceMuted/50 px-4 py-2.5 self-end cursor-pointer h-11">
              <span className="text-[13px] font-medium text-ink">Randomize question order</span>
              <input
                type="checkbox"
                checked={randomizeQuestions}
                onChange={(e) => setRandomizeQuestions(e.target.checked)}
                className="h-4 w-4 accent-action"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-ink">
              Source Reviewers {!editingQuiz && createMode === 'ai' ? '(required for AI)' : '(optional)'}
            </span>
            {reviewers.length === 0 ? (
              <p className="rounded-2xl bg-surfaceMuted px-4 py-3 text-[13px] text-inkSoft">
                No reviewers yet. Create a reviewer first to link or generate AI quizzes.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto rounded-2xl bg-surfaceMuted p-3">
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
                          ? 'bg-action text-actionForeground'
                          : 'bg-surface text-ink border border-line hover:border-action',
                      )}
                    >
                      {rev.title}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {!editingQuiz && createMode === 'ai' ? (
            <div className="space-y-1.5">
              <span className="block text-[13px] font-medium text-ink">Number of Questions</span>
              <div className="flex gap-2">
                {QUESTION_COUNTS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setQuestionCount(count)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all active:scale-[0.96]',
                      questionCount === count
                        ? 'bg-action text-actionForeground'
                        : 'bg-surfaceMuted text-inkSoft hover:text-ink',
                    )}
                  >
                    {count} Questions
                  </button>
                ))}
              </div>
            </div>
          ) : editingQuiz?.hasAttempts ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-bookSoft/70 p-4 text-[13px] text-ink">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <span>
                Questions are locked because this quiz already has saved attempts. You can still
                update its title, mode, time limit, randomization, and linked reviewers.
              </span>
            </div>
          ) : (
            /* Full 7-type Manual Question Builder */
            <div className="space-y-4">
              {questions.map((q, qIndex) => (
                <div key={q.id || qIndex} className="rounded-2xl border border-line bg-surfaceMuted/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ink">Question {qIndex + 1}</span>
                    <div className="flex items-center gap-2">
                      <select
                        aria-label={`Question ${qIndex + 1} type`}
                        value={q.type}
                        onChange={(e) => updateQuestion(qIndex, { type: e.target.value })}
                        className="h-8 rounded-xl border border-line bg-surface px-2.5 text-[12px] font-medium text-ink"
                      >
                        {QUESTION_TYPES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== qIndex))}
                          className="text-[12px] font-medium text-danger hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    placeholder="Enter question prompt…"
                    value={q.text}
                    onChange={(e) => updateQuestion(qIndex, { text: e.target.value })}
                    className="w-full h-10 rounded-xl bg-surface border border-line px-3.5 text-[14px] text-ink focus:border-accentDark focus:outline-none"
                    required
                  />

                  {(q.type === 'multiple_choice' || q.type === 'multiple_select') && (
                    <div className="space-y-2">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {q.choices.map((choice, cIndex) => {
                          const isChecked =
                            q.type === 'multiple_choice'
                              ? q.correctIndex === cIndex
                              : q.multiAnswer.includes(cIndex)
                          return (
                            <label
                              key={cIndex}
                              className={cn(
                                'flex items-center gap-2 rounded-xl bg-surface border px-3 py-2 cursor-pointer transition-colors',
                                isChecked ? 'border-success ring-2 ring-success/20' : 'border-line',
                              )}
                            >
                              <input
                                type={q.type === 'multiple_choice' ? 'radio' : 'checkbox'}
                                name={`correct-${qIndex}`}
                                checked={isChecked}
                                onChange={() =>
                                  q.type === 'multiple_choice'
                                    ? updateQuestion(qIndex, { correctIndex: cIndex })
                                    : toggleMultiAnswer(qIndex, cIndex)
                                }
                                className="accent-action"
                              />
                              <input
                                type="text"
                                placeholder={`Choice ${String.fromCharCode(65 + cIndex)}`}
                                value={choice}
                                onChange={(e) => updateChoice(qIndex, cIndex, e.target.value)}
                                className="w-full bg-transparent text-[13px] text-ink focus:outline-none"
                                required
                              />
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {q.type === 'true_false' && (
                    <div className="flex gap-2">
                      {[true, false].map((val) => (
                        <button
                          key={String(val)}
                          type="button"
                          onClick={() => updateQuestion(qIndex, { boolAnswer: val })}
                          className={cn(
                            'rounded-xl border px-4 py-2 text-[13px] font-medium',
                            q.boolAnswer === val
                              ? 'border-action bg-action text-actionForeground'
                              : 'border-line bg-surface text-inkSoft',
                          )}
                        >
                          {val ? 'True' : 'False'}
                        </button>
                      ))}
                    </div>
                  )}

                  {['identification', 'fill_in_the_blank', 'short_answer'].includes(q.type) && (
                    <input
                      type="text"
                      placeholder="Acceptable answers (comma-separated, e.g. HTTP, Hypertext Transfer Protocol)"
                      value={q.acceptableAnswersText}
                      onChange={(e) =>
                        updateQuestion(qIndex, { acceptableAnswersText: e.target.value })
                      }
                      className="w-full h-10 rounded-xl bg-surface border border-line px-3.5 text-[13px] text-ink focus:border-accentDark focus:outline-none"
                      required
                    />
                  )}

                  {q.type === 'matching' && (
                    <div className="space-y-2">
                      {q.pairs.map((pair, pIdx) => (
                        <div key={pIdx} className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder={`Left item ${pIdx + 1}`}
                            value={pair.left}
                            onChange={(e) => updatePair(qIndex, pIdx, 'left', e.target.value)}
                            className="h-9 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink"
                            required
                          />
                          <input
                            type="text"
                            placeholder={`Match ${pIdx + 1}`}
                            value={pair.right}
                            onChange={(e) => updatePair(qIndex, pIdx, 'right', e.target.value)}
                            className="h-9 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink"
                            required
                          />
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          updateQuestion(qIndex, {
                            pairs: [...q.pairs, { left: '', right: '' }],
                          })
                        }
                      >
                        + Add Pair
                      </Button>
                    </div>
                  )}

                  <input
                    type="text"
                    placeholder="Optional explanation shown after review…"
                    value={q.explanation}
                    onChange={(e) => updateQuestion(qIndex, { explanation: e.target.value })}
                    className="w-full h-9 rounded-xl bg-surface/70 border border-line px-3 text-[12px] text-inkSoft focus:border-accentDark focus:outline-none"
                  />
                </div>
              ))}

              <Button
                variant="secondary"
                size="sm"
                onClick={() => setQuestions((prev) => [...prev, emptyDraftQuestion()])}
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
              {editingQuiz
                ? 'Save Quiz Changes'
                : createMode === 'ai'
                  ? saving
                    ? 'Generating…'
                    : 'Generate Quiz'
                  : 'Create Quiz'}
            </Button>
          </div>
        </form>
      </Modal>

      <ShareDialog
        open={Boolean(shareQuiz)}
        resourceType="QUIZ"
        resourceId={shareQuiz?.id}
        title={shareQuiz?.title}
        onClose={() => setShareQuiz(null)}
      />
    </div>
  )
}
