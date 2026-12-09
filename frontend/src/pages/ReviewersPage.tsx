/**
 * ============================================================================
 * FILE: src/pages/ReviewersPage.tsx
 * PURPOSE:
 *   Lists and creates Reviewers (study guides linked to one or more Notes) at `/reviewers`.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads both `GET /api/reviewers` and `GET /api/notes` in parallel
 *                    so the user can pick notes to link when creating a reviewer.
 *   - useState     : Manages modal visibility, form fields, and selected `noteIds` array.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/reviewers
 *   - GET    /api/notes?archived=false
 *   - POST   /api/reviewers
 *   - DELETE /api/reviewers/{id}
 * ============================================================================
 */

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Plus, Trash2 } from 'lucide-react'
import { listNotes } from '@/api/notes.api'
import { createReviewer, deleteReviewer, listReviewers } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { cn, excerpt, formatDate } from '@/lib/format'

const STYLES = ['Summary', 'Outline', 'Key Concepts', 'Q&A'] as const

/**
 * Fetches reviewers and active notes together for the Reviewers screen.
 */
async function loadReviewersAndNotes(signal: AbortSignal) {
  const [reviewers, notes] = await Promise.all([listReviewers(signal), listNotes(false, signal)])
  return { reviewers, notes }
}

/**
 * Renders the Reviewers list and creation flow at `/reviewers`.
 */
export function ReviewersPage() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsyncData(loadReviewersAndNotes, [])

  const [modalOpen, setModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [style, setStyle] = useState<string>('Summary')
  const [content, setContent] = useState('')
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  /**
   * Toggles a note ID inside `selectedNoteIds` state (immutable array update).
   */
  function toggleNoteSelection(noteId: string) {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId],
    )
  }

  /**
   * Submits a new reviewer to `POST /api/reviewers` with linked `noteIds`.
   */
  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setActionError(null)
    setSaving(true)

    try {
      await createReviewer({
        title: title.trim(),
        style,
        content: content.trim(),
        noteIds: selectedNoteIds,
      })
      setTitle('')
      setContent('')
      setSelectedNoteIds([])
      setModalOpen(false)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not create reviewer.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Deletes a reviewer via `DELETE /api/reviewers/{id}`.
   */
  async function handleDelete(id: string) {
    if (!window.confirm('Delete this reviewer permanently?')) return
    setActionError(null)
    try {
      await deleteReviewer(id)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete reviewer.')
    }
  }

  const reviewers = data?.reviewers ?? []
  const notes = data?.notes ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#515F53]">Synthesize</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-[#22312B]">Reviewers</h1>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Reviewer</span>
        </Button>
      </div>

      {(error || actionError) && <ErrorBanner message={actionError || error!} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
          ))}
        </div>
      ) : reviewers.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No reviewers yet"
          description="Combine your notes into concise study guides you can turn into quizzes and flashcards."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create Reviewer</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {reviewers.map((reviewer) => (
            <Card
              key={reviewer.id}
              interactive
              padding="md"
              onClick={() => navigate(`/reviewers/${reviewer.id}`)}
              className="flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/reviewers/${reviewer.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[18px] font-semibold tracking-[-0.02em] text-[#22312B] hover:text-[#2B4837] transition-colors line-clamp-1"
                  >
                    {reviewer.title}
                  </Link>
                  <Badge tone="green">{reviewer.style}</Badge>
                </div>

                <p className="mt-2 text-[14px] leading-relaxed text-[#515F53] line-clamp-3">
                  {excerpt(reviewer.content, 160)}
                </p>

                {reviewer.notes.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {reviewer.notes.map((n) => (
                      <Badge key={n.id} tone="neutral">
                        {n.title}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#DDE0D2]">
                <span className="text-[12px] text-[#636E5E]">{formatDate(reviewer.createdAt)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleDelete(reviewer.id)
                  }}
                  className="text-[#A83730] hover:bg-[#A83730]/10"
                  title="Delete reviewer"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Reviewer Modal */}
      <Modal
        open={modalOpen}
        title="New Reviewer"
        subtitle="Distill your notes into a focused study guide."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            id="reviewer-title"
            label="Title"
            placeholder="e.g. Midterm Study Guide — React Core"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required
          />

          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-[#22312B]">Style</span>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStyle(option)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors',
                    style === option
                      ? 'bg-[#22312B] text-white'
                      : 'bg-[#EFF0E4] text-[#515F53] hover:text-[#22312B]',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          {notes.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-[13px] font-medium text-[#22312B]">Link Source Notes</span>
              <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto rounded-2xl bg-[#EFF0E4] p-3">
                {notes.map((note) => {
                  const selected = selectedNoteIds.includes(note.id)
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => toggleNoteSelection(note.id)}
                      className={cn(
                        'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                        selected
                          ? 'bg-[#2B4837] text-white'
                          : 'bg-[#FFFFF9] text-[#22312B] border border-[#DDE0D2]',
                      )}
                    >
                      {note.title}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <TextArea
            id="reviewer-content"
            label="Study Guide Content"
            rows={6}
            placeholder="Summarize key definitions, formulas, and takeaways…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Reviewer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
