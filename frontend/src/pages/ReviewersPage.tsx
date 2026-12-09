/**
 * ============================================================================
 * FILE: src/pages/ReviewersPage.tsx
 * PURPOSE:
 *   Lists and creates Reviewers (AI-formatted or manual study guides linked to
 *   one or more Notes) at `/reviewers`.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads both `GET /api/reviewers` and `GET /api/notes` in parallel.
 *   - useState     : Manages modal state, mode (`ai` vs `manual`), selected `noteIds`,
 *                    optional instructions, and loading state.
 *   - useNavigate  : Opens newly generated reviewers directly in Reading mode.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/reviewers
 *   - GET    /api/notes?archived=false
 *   - POST   /api/ai/general      (generates structured study guide from source notes)
 *   - POST   /api/reviewers       (saves the generated or manual reviewer)
 *   - DELETE /api/reviewers/{id}
 * ============================================================================
 */

import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Plus, Sparkles, Trash2 } from 'lucide-react'
import { generateWithAi } from '@/api/ai.api'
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
import type { Note } from '@/types/api'

const STYLES = ['Summary', 'Outline', 'Key Concepts', 'Q&A'] as const

/**
 * Builds a structured AI prompt from the selected source notes, chosen style,
 * and any extra instructions entered by the student.
 */
function buildReviewerPrompt(
  title: string,
  style: string,
  sourceNotes: Note[],
  instructions: string,
): string {
  const combinedSources = sourceNotes
    .map((n, idx) => `--- SOURCE NOTE ${idx + 1}: ${n.title} ---\n${n.content}`)
    .join('\n\n')

  return [
    `You are Memoria AI. Create a clear, well-structured student study guide (reviewer) from the source notes below.`,
    `Title: ${title}`,
    `Requested Style: ${style}`,
    instructions.trim() ? `Extra Student Instructions: ${instructions.trim()}` : '',
    '',
    'Formatting rules:',
    '- Use clean Markdown headings (## and ###), bullet lists, numbered steps, and **bold** key terms.',
    '- Use :::definition{term="Term Name"} ... ::: blocks for important definitions.',
    '- Use :::key-concept ... ::: for critical takeaways.',
    '- End with 3-5 self-check questions wrapped in :::details{title="Question ..."} ... ::: blocks.',
    '- Base everything strictly on the provided source notes. Do not invent facts.',
    '- Return ONLY the formatted study guide markdown (no preamble or code fences).',
    '',
    combinedSources,
  ]
    .filter(Boolean)
    .join('\n')
}

/**
 * Fetches reviewers and active notes together for the Reviewers screen.
 */
async function loadReviewersAndNotes(signal: AbortSignal) {
  const [reviewers, notes] = await Promise.all([listReviewers(signal), listNotes(false, signal)])
  return { reviewers, notes }
}

/**
 * Renders the Reviewers list and AI-powered creation modal at `/reviewers`.
 */
export function ReviewersPage() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsyncData(loadReviewersAndNotes, [])

  const [modalOpen, setModalOpen] = useState(false)
  const [createMode, setCreateMode] = useState<'ai' | 'manual'>('ai')
  const [title, setTitle] = useState('')
  const [style, setStyle] = useState<string>('Summary')
  const [instructions, setInstructions] = useState('')
  const [manualContent, setManualContent] = useState('')
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const reviewers = data?.reviewers ?? []
  const notes = data?.notes ?? []

  /**
   * Toggles a note ID inside `selectedNoteIds` state (immutable array update).
   */
  function toggleNoteSelection(noteId: string) {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId],
    )
  }

  /**
   * Generates a formatted study guide from the selected source notes via
   * `POST /api/ai/general` (in AI mode) or saves manual content, then posts
   * to `POST /api/reviewers` and opens the new reviewer in Reading mode.
   */
  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setActionError(null)

    if (createMode === 'ai' && selectedNoteIds.length === 0) {
      setActionError('Select at least one source note for AI to generate your reviewer from.')
      return
    }

    setSaving(true)
    try {
      let finalContent = manualContent.trim()

      if (createMode === 'ai') {
        const selectedNotes = notes.filter((n) => selectedNoteIds.includes(n.id))
        const prompt = buildReviewerPrompt(title.trim(), style, selectedNotes, instructions)
        const generated = await generateWithAi(prompt, 'system')
        finalContent = generated.text.trim()
      }

      if (!finalContent) {
        setActionError('Reviewer content cannot be empty.')
        setSaving(false)
        return
      }

      const created = await createReviewer({
        title: title.trim(),
        style,
        content: finalContent,
        noteIds: selectedNoteIds,
      })

      setTitle('')
      setInstructions('')
      setManualContent('')
      setSelectedNoteIds([])
      setModalOpen(false)
      navigate(`/reviewers/${created.id}`)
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#515F53]">Synthesize</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-[#22312B]">
            Reviewers
          </h1>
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
          description="Turn your uploaded notes into AI-formatted study guides you can review anytime."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Sparkles className="h-4 w-4" />
              <span>Generate Reviewer</span>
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

      {/* Create Reviewer Modal (AI Generation + Manual option) */}
      <Modal
        open={modalOpen}
        title="New Reviewer"
        subtitle="Generate a formatted study guide from your notes using Memoria AI."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {actionError && <ErrorBanner message={actionError} />}

          {/* Mode segmented control: AI vs Manual */}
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
              Write Manually
            </button>
          </div>

          <Input
            id="reviewer-title"
            label="Title"
            placeholder="e.g. WedSync DoR Study Guide"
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
                    'rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.96]',
                    style === option
                      ? 'bg-[#2B4837] text-[#FFFFF5]'
                      : 'bg-[#EFF0E4] text-[#515F53] hover:text-[#22312B]',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-[#22312B]">
              Source Notes {createMode === 'ai' ? '(required for AI)' : '(optional)'}
            </span>
            {notes.length === 0 ? (
              <p className="rounded-2xl bg-[#EFF0E4] px-4 py-3 text-[13px] text-[#515F53]">
                No notes yet. Import or create a note first.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto rounded-2xl bg-[#EFF0E4] p-3">
                {notes.map((note) => {
                  const selected = selectedNoteIds.includes(note.id)
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => toggleNoteSelection(note.id)}
                      className={cn(
                        'rounded-full px-3 py-1 text-[12px] font-medium transition-all active:scale-[0.96]',
                        selected
                          ? 'bg-[#2B4837] text-[#FFFFF5]'
                          : 'bg-[#FFFFF9] text-[#22312B] border border-[#DDE0D2] hover:border-[#2B4837]',
                      )}
                    >
                      {note.title}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {createMode === 'ai' ? (
            <TextArea
              id="reviewer-instructions"
              label="Focus / Instructions (optional)"
              rows={3}
              placeholder="e.g. Focus on key definitions, requirements, and exam takeaways…"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          ) : (
            <TextArea
              id="reviewer-content"
              label="Study Guide Content"
              rows={6}
              placeholder="Write or paste your study guide here…"
              value={manualContent}
              onChange={(e) => setManualContent(e.target.value)}
              required
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {createMode === 'ai' ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>{saving ? 'Generating…' : 'Generate Reviewer'}</span>
                </>
              ) : (
                <span>Save Reviewer</span>
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
