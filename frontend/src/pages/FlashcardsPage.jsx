/**
 * ============================================================================
 * FILE: src/pages/FlashcardsPage.jsx
 * PURPOSE:
 *   Spaced-repetition Flashcards deck & interactive 3D flip-card study mode
 *   at `/flashcards`. Supports filtering by Reviewer deck, clicking any card
 *   to flip/study it immediately, and submitting SM-2 ratings (1–5).
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads flashcards, spaced-repetition progress, and reviewers
 *                    in parallel from Spring Boot.
 *   - useState     : Tracks active mode (`study` vs `deck`), selected reviewer
 *                    filter, current card index, flip state, and create modal.
 *   - useMemo      : Filters cards by selected reviewer deck and builds the study queue.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/flashcards
 *   - GET    /api/flashcards/progress
 *   - GET    /api/reviewers
 *   - POST   /api/flashcards
 *   - POST   /api/flashcards/{id}/review  (updates SM-2 spaced repetition in DB)
 *   - DELETE /api/flashcards/{id}
 * ============================================================================
 */

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Layers, Plus, Repeat, RotateCw, Sparkles, Trash2 } from 'lucide-react'
import { generateWithAi, parseAiJson } from '@/api/ai.api'
import {
  createFlashcard,
  deleteFlashcard,
  getFlashcardProgress,
  listFlashcards,
  reviewFlashcard,
} from '@/api/flashcards.api'
import { listReviewers } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { AiSourceSelect } from '@/components/ai/AiSourceSelect'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Modal } from '@/components/ui/Modal'
import { TextArea } from '@/components/ui/Input'
import { cn } from '@/lib/format'

const RATINGS = [
  { score: 1, label: 'Again', tone: 'bg-danger/10 text-danger hover:bg-danger/20' },
  { score: 2, label: 'Hard', tone: 'bg-bookSoft text-warning hover:brightness-95' },
  { score: 3, label: 'Good', tone: 'bg-memorySoft text-memory hover:brightness-95' },
  { score: 5, label: 'Easy', tone: 'bg-accentSoft text-success hover:brightness-95' },
]

/**
 * Strips stray markdown tokens (`**`, `*`, `` ` ``) from flashcard text so
 * cards always read cleanly on both the deck list and the 3D flip view.
 */
function cleanCardText(text) {
  return text
    .replace(/^\*{1,2}\s*/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/`/g, '')
    .trim()
}

/**
 * Fetches flashcards, progress summary, and reviewers together.
 */
async function loadFlashcardsData(signal) {
  const [cards, progress, reviewers] = await Promise.all([
    listFlashcards(undefined, signal),
    getFlashcardProgress(signal),
    listReviewers(signal),
  ])
  return { cards, progress, reviewers }
}

/**
 * Renders the Flashcards overview & interactive flip-card study view.
 */
export function FlashcardsPage() {
  const { data, loading, error, reload } = useAsyncData(loadFlashcardsData, [])

  const [selectedReviewer, setSelectedReviewer] = useState('ALL')
  const [mode, setMode] = useState('deck')
  const [studyIndex, setStudyIndex] = useState(0)
  const [slideDir, setSlideDir] = useState('next')
  const [flipped, setFlipped] = useState(false)
  const [ratingBusy, setRatingBusy] = useState(false)

  // Create modal state (AI generation + manual entry)
  const [modalOpen, setModalOpen] = useState(false)
  const [createMode, setCreateMode] = useState('ai')
  const [aiSource, setAiSource] = useState('system')
  const [cardCount, setCardCount] = useState(5)
  const [reviewerId, setReviewerId] = useState('')
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)

  const allCards = data?.cards ?? []
  const progress = data?.progress
  const reviewers = data?.reviewers ?? []

  // Filter cards by selected reviewer deck
  const visibleCards = useMemo(() => {
    if (selectedReviewer === 'ALL') return allCards
    return allCards.filter((card) => card.reviewerId === selectedReviewer)
  }, [allCards, selectedReviewer])

  // Prioritize due cards with descriptive prompts first so study sessions start strong
  const studyQueue = useMemo(() => {
    const due = visibleCards.filter((c) => c.due)
    const base = due.length > 0 ? due : visibleCards
    return [...base].sort((a, b) => {
      const aGeneric = cleanCardText(a.front).toLowerCase() === 'answer' ? 1 : 0
      const bGeneric = cleanCardText(b.front).toLowerCase() === 'answer' ? 1 : 0
      return aGeneric - bGeneric
    })
  }, [visibleCards])

  const activeCard = studyQueue[studyIndex]
  const activeReviewerTitle = reviewers.find((r) => r.id === activeCard?.reviewerId)?.title

  /**
   * Moves to the previous or next flashcard in Study mode with directional slide animation.
   */
  function stepCard(nextIndex) {
    if (nextIndex < 0 || nextIndex >= studyQueue.length || nextIndex === studyIndex) return
    setSlideDir(nextIndex > studyIndex ? 'next' : 'prev')
    setFlipped(false)
    setStudyIndex(nextIndex)
  }

  // Keyboard shortcuts in Study mode: Left/Right arrows to change cards, Space to flip
  useEffect(() => {
    if (mode !== 'study' || !activeCard) return
    const onKeyDown = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') stepCard(studyIndex + 1)
      else if (e.key === 'ArrowLeft') stepCard(studyIndex - 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  /**
   * Opens Study mode directly on a clicked card from the deck.
   */
  function openCardInStudy(cardId) {
    const idx = studyQueue.findIndex((c) => c.id === cardId)
    setSlideDir('next')
    setStudyIndex(idx >= 0 ? idx : 0)
    setFlipped(false)
    setMode('study')
  }

  /**
   * Generates flashcards with Memoria AI (`POST /api/ai/general` -> `POST /api/flashcards`)
   * or creates a single manual flashcard.
   */
  async function handleCreate(event) {
    event.preventDefault()
    setActionError(null)
    const targetReviewerId = reviewerId || reviewers[0]?.id
    if (!targetReviewerId) {
      setActionError('Create a Reviewer first before adding flashcards.')
      return
    }

    setSaving(true)
    try {
      if (createMode === 'ai') {
        const sourceReviewer = reviewers.find((r) => r.id === targetReviewerId)
        if (!sourceReviewer) throw new Error('Selected reviewer not found.')

        const prompt = [
          `Create exactly ${cardCount} high-yield study flashcards from the reviewer below.`,
          'Return ONLY a valid JSON array with no markdown fences and no extra text.',
          'Each item MUST match: {"front": "Concise question or term", "back": "Clear, accurate answer"}',
          'Rules:',
          '- Every "front" must be a real question or concept name (never just "Answer").',
          '- Do not use markdown ** or * symbols.',
          '',
          `--- REVIEWER: ${sourceReviewer.title} ---`,
          sourceReviewer.content,
        ].join('\n')

        const generated = await generateWithAi(prompt, aiSource)
        const parsed = parseAiJson(generated.text)
        const validCards = parsed
          .filter((c) => typeof c?.front === 'string' && typeof c?.back === 'string' && c.front.trim() && c.back.trim())
          .slice(0, cardCount)

        if (validCards.length === 0) {
          throw new Error('AI did not return valid flashcards. Please try again.')
        }

        for (const card of validCards) {
          await createFlashcard({
            reviewerId: targetReviewerId,
            front: cleanCardText(card.front),
            back: cleanCardText(card.back),
          })
        }

        setSelectedReviewer(targetReviewerId)
        setModalOpen(false)
        reload()
      } else {
        await createFlashcard({
          reviewerId: targetReviewerId,
          front: front.trim(),
          back: back.trim(),
        })
        setFront('')
        setBack('')
        setModalOpen(false)
        reload()
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create flashcard.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Submits a spaced-repetition rating (1–5) to `POST /api/flashcards/{id}/review`
   * and advances to the next card.
   */
  async function handleRate(score) {
    if (!activeCard) return
    setRatingBusy(true)
    setActionError(null)

    try {
      await reviewFlashcard(activeCard.id, score)
      setFlipped(false)
      setSlideDir('next')
      if (studyIndex + 1 < studyQueue.length) {
        setStudyIndex((i) => i + 1)
      } else {
        setStudyIndex(0)
        setMode('deck')
        reload()
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not record review.')
    } finally {
      setRatingBusy(false)
    }
  }

  /**
   * Deletes a flashcard via `DELETE /api/flashcards/{id}`.
   */
  async function handleDelete(id) {
    if (!window.confirm('Delete this flashcard?')) return
    setActionError(null)
    try {
      await deleteFlashcard(id)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete flashcard.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-inkSoft">Library</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            Flashcards
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/study/review">
            <Button variant="secondary" size="sm">
              <Repeat className="h-3.5 w-3.5" />
              <span>Review Due ({progress?.dueCards ?? 0})</span>
            </Button>
          </Link>
          {visibleCards.length > 0 && (
            <Button
              variant={mode === 'study' ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => {
                setStudyIndex(0)
                setFlipped(false)
                setMode(mode === 'study' ? 'deck' : 'study')
              }}
            >
              <Sparkles className="h-4 w-4" />
              <span>{mode === 'study' ? 'Back to Deck' : `Study (${studyQueue.length})`}</span>
            </Button>
          )}
          <Button size="sm" variant="secondary" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>New Card</span>
          </Button>
        </div>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {/* Live spaced-repetition stats strip */}
      {progress && (
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">{progress.totalCards} Total</Badge>
          <Badge tone="orange">{progress.dueCards} Due</Badge>
          <Badge tone="blue">{progress.learningCards} Learning</Badge>
          <Badge tone="green">{progress.masteredCards} Mastered</Badge>
          <Badge tone="neutral">{progress.reviewsToday} Reviewed Today</Badge>
        </div>
      )}

      {/* Reviewer deck filter pills */}
      {reviewers.length > 0 && allCards.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedReviewer('ALL')
              setStudyIndex(0)
              setFlipped(false)
            }}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96]',
              selectedReviewer === 'ALL'
                ? 'bg-action text-actionForeground shadow-sm'
                : 'bg-surfaceMuted text-inkSoft hover:text-ink',
            )}
          >
            All Decks ({allCards.length})
          </button>
          {reviewers.map((rev) => {
            const count = allCards.filter((c) => c.reviewerId === rev.id).length
            if (count === 0) return null
            return (
              <button
                key={rev.id}
                type="button"
                onClick={() => {
                  setSelectedReviewer(rev.id)
                  setStudyIndex(0)
                  setFlipped(false)
                }}
                className={cn(
                  'max-w-[260px] truncate rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96]',
                  selectedReviewer === rev.id
                    ? 'bg-[#2B4837] text-[#FFFFF5] shadow-sm'
                    : 'bg-[#EFF0E4] text-[#515F53] hover:text-[#22312B]',
                )}
              >
                {rev.title} ({count})
              </button>
            )
          })}
        </div>
      )}

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-surface/80 border border-line" />
      ) : visibleCards.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-6 w-6" />}
          title="No flashcards yet"
          description="Create front-and-back flashcards linked to a reviewer and practice active recall."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create First Flashcard</span>
            </Button>
          }
        />
      ) : mode === 'study' && activeCard ? (
        /* Interactive 3D Flip-Card Study Mode */
        <div className="mx-auto max-w-xl space-y-6 py-4">
          <div className="flex items-center justify-between text-[13px] font-medium text-inkSoft">
            <span>
              Card {studyIndex + 1} of {studyQueue.length}
            </span>
            <span>Tap card to flip</span>
          </div>

          <div className="overflow-hidden py-1">
            <div
              key={activeCard.id}
              onClick={() => setFlipped((f) => !f)}
              className={cn(
                'perspective-1000 cursor-pointer select-none transition-transform duration-200 hover:-translate-y-1 active:scale-[0.985]',
                slideDir === 'next' ? 'animate-slide-from-right' : 'animate-slide-from-left',
              )}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault()
                  setFlipped((f) => !f)
                }
              }}
            >
              <div
                className={cn(
                  'relative min-h-[290px] w-full transition-transform duration-500 preserve-3d',
                  flipped && 'rotate-y-180',
                )}
              >
                {/* Front face */}
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] bg-surface border border-line p-8 text-center shadow-card backface-hidden">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
                    {activeReviewerTitle ? `${activeReviewerTitle} · Front` : 'Front'}
                  </span>
                  <p className="mt-4 text-[21px] font-semibold leading-snug tracking-[-0.02em] text-ink">
                    {cleanCardText(activeCard.front).toLowerCase() === 'answer'
                      ? `Recall Card #${studyIndex + 1}`
                      : cleanCardText(activeCard.front)}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-action">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Show Answer</span>
                  </span>
                </div>

                {/* Back face */}
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] bg-panel p-8 text-center text-panelForeground shadow-sheet backface-hidden rotate-y-180">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-accent/80">
                    Answer
                  </span>
                  <p className="mt-4 text-[18px] font-medium leading-relaxed text-panelForeground">
                    {cleanCardText(activeCard.back)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Previous / Flip / Next controls */}
          <div className="flex items-center justify-between gap-3">
            <Button
              variant="secondary"
              size="sm"
              disabled={studyIndex === 0}
              onClick={() => stepCard(studyIndex - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>

            <Button variant="ghost" size="sm" onClick={() => setFlipped((f) => !f)}>
              <RotateCw className="h-3.5 w-3.5" />
              <span>{flipped ? 'Show Front' : 'Flip Card'}</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              disabled={studyIndex >= studyQueue.length - 1}
              onClick={() => stepCard(studyIndex + 1)}
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Spaced-repetition rating controls */}
          {flipped && (
            <div className="space-y-2 text-center animate-page-enter">
              <p className="text-[13px] text-inkSoft">How well did you remember this?</p>
              <div className="grid grid-cols-4 gap-2">
                {RATINGS.map(({ score, label, tone }) => (
                  <button
                    key={score}
                    type="button"
                    disabled={ratingBusy}
                    onClick={() => handleRate(score)}
                    className={cn(
                      'h-11 rounded-full text-[14px] font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.95] disabled:opacity-50',
                      tone,
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Deck List View (click any card to flip & study) */
        <div className="grid gap-4 sm:grid-cols-2">
          {visibleCards.map((card) => (
            <Card
              key={card.id}
              interactive
              padding="md"
              onClick={() => openCardInStudy(card.id)}
              className="flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge
                    tone={
                      card.status === 'MASTERED'
                        ? 'green'
                        : card.due
                          ? 'orange'
                          : 'blue'
                    }
                  >
                    {card.due ? 'Due' : card.status}
                  </Badge>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleDelete(card.id)
                    }}
                    aria-label="Delete flashcard"
                    className="rounded-full p-1.5 text-inkFaint hover:bg-danger/10 hover:text-danger transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-3 text-[16px] font-semibold text-ink">
                  {cleanCardText(card.front)}
                </p>
                <p className="mt-2 text-[14px] leading-relaxed text-inkSoft border-t border-line pt-2">
                  {cleanCardText(card.back)}
                </p>
              </div>
              <p className="text-[12px] text-inkFaint">
                Interval: {card.intervalDays}d · Reviews: {card.repetitionCount} · Tap to study
              </p>
            </Card>
          ))}
        </div>
      )}

      {/* Create Flashcard Modal (AI Generation + Manual option) */}
      <Modal
        open={modalOpen}
        title="New Flashcards"
        subtitle="Generate a deck from a reviewer using Memoria AI or add a card manually."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {actionError && <ErrorBanner message={actionError} />}

          {/* Mode segmented control */}
          <div className="inline-flex rounded-full bg-surfaceMuted p-1">
            <button
              type="button"
              onClick={() => setCreateMode('ai')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-all',
                createMode === 'ai'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-inkSoft hover:text-ink',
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
                createMode === 'manual'
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-inkSoft hover:text-ink',
              )}
            >
              Write Manually
            </button>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="card-reviewer" className="block text-[13px] font-medium text-ink">
              Reviewer
            </label>
            <select
              id="card-reviewer"
              value={reviewerId || reviewers[0]?.id || ''}
              onChange={(e) => setReviewerId(e.target.value)}
              className="w-full h-11 rounded-2xl bg-surfaceMuted/70 border border-line px-4 text-[15px] text-ink focus:bg-surface focus:border-accentDark focus:outline-none"
              required
            >
              {reviewers.length === 0 ? (
                <option value="">No reviewers yet — create one first</option>
              ) : (
                reviewers.map((rev) => (
                  <option key={rev.id} value={rev.id}>
                    {rev.title}
                  </option>
                ))
              )}
            </select>
          </div>

          {createMode === 'ai' ? (
            <div className="space-y-3">
              <AiSourceSelect value={aiSource} onChange={setAiSource} />
              <div className="space-y-1.5">
                <span className="block text-[13px] font-medium text-ink">Number of Cards</span>
              <div className="flex gap-2">
                {[5, 10, 15].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setCardCount(count)}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all active:scale-[0.96]',
                      cardCount === count
                        ? 'bg-action text-actionForeground'
                        : 'bg-surfaceMuted text-inkSoft hover:text-ink',
                    )}
                  >
                    {count} Cards
                  </button>
                ))}
              </div>
              </div>
            </div>
          ) : (
            <>
              <TextArea
                id="card-front"
                label="Front (Prompt)"
                rows={3}
                placeholder="What hook runs side effects after render?"
                value={front}
                onChange={(e) => setFront(e.target.value)}
                required
              />

              <TextArea
                id="card-back"
                label="Back (Answer)"
                rows={3}
                placeholder="useEffect"
                value={back}
                onChange={(e) => setBack(e.target.value)}
                required
              />
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} disabled={reviewers.length === 0}>
              {createMode === 'ai' ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{saving ? 'Generating…' : 'Generate Cards'}</span>
                </>
              ) : (
                <span>Save Card</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
