/**
 * ============================================================================
 * FILE: src/pages/ReviewersPage.jsx
 * PURPOSE:
 *   Lists and creates Reviewers (AI-formatted or manual study guides linked to
 *   one or more Notes) at `/reviewers`.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads both `GET /api/reviewers` and `GET /api/notes` in parallel.
 *   - useState     : Manages modal state, mode (`ai` vs `manual`), `aiSource`,
 *                    selected `noteIds`, optional instructions, and loading state.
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

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookOpen, Plus, Sparkles, Trash2 } from 'lucide-react'
import { generateWithAi } from '@/api/ai.api'
import { listNotes } from '@/api/notes.api'
import { createReviewer, deleteReviewer, listReviewers } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useWorkbenchMeta } from '@/hooks/useWorkbenchMeta'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { MarkdownEditor } from '@/components/editor/MarkdownEditor'
import { FavoriteButton } from '@/components/library/FavoriteButton'
import { AiSourceSelect } from '@/components/ai/AiSourceSelect'
import { cn, excerpt, formatDate } from '@/lib/format'

const STYLES = ['Summary', 'Outline', 'Key Concepts', 'Q&A']

function buildReviewerPrompt(title, style, sourceNotes, instructions) {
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

async function loadReviewersAndNotes(signal) {
  const [reviewers, notes] = await Promise.all([listReviewers(signal), listNotes(false, signal)])
  return { reviewers, notes }
}

/**
 * Renders the Reviewers list and AI-powered creation modal at `/reviewers`.
 */
export function ReviewersPage() {
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsyncData(loadReviewersAndNotes, [])
  const { isFavorite, toggleFavorite, getTags } = useWorkbenchMeta()

  const [modalOpen, setModalOpen] = useState(false)
  const [createMode, setCreateMode] = useState('ai')
  const [aiSource, setAiSource] = useState('system')
  const [title, setTitle] = useState('')
  const [style, setStyle] = useState('Summary')
  const [instructions, setInstructions] = useState('')
  const [manualContent, setManualContent] = useState('')
  const [selectedNoteIds, setSelectedNoteIds] = useState([])
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)

  const reviewers = data?.reviewers ?? []
  const notes = data?.notes ?? []

  function toggleNoteSelection(noteId) {
    setSelectedNoteIds((prev) =>
      prev.includes(noteId) ? prev.filter((id) => id !== noteId) : [...prev, noteId],
    )
  }

  async function handleCreate(event) {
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
        const generated = await generateWithAi(prompt, aiSource)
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

  async function handleDelete(id) {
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
          <p className="text-[13px] font-medium text-inkSoft">Synthesize</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            Reviewers
          </h1>
        </div>
        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Reviewer</span>
        </Button>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 animate-pulse rounded-3xl bg-surface/80 border border-line" />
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
          {reviewers.map((reviewer) => {
            const tags = getTags('REVIEWER', reviewer.id)
            return (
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
                      className="text-[18px] font-semibold tracking-[-0.02em] text-ink hover:text-action transition-colors line-clamp-1"
                    >
                      {reviewer.title}
                    </Link>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge tone="green">{reviewer.style}</Badge>
                      <FavoriteButton
                        active={isFavorite('REVIEWER', reviewer.id)}
                        onClick={() => void toggleFavorite('REVIEWER', reviewer.id)}
                      />
                    </div>
                  </div>

                  <p className="mt-2 text-[14px] leading-relaxed text-inkSoft line-clamp-3">
                    {excerpt(reviewer.content, 160)}
                  </p>

                  {(reviewer.notes.length > 0 || tags.length > 0) && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {reviewer.notes.map((n) => (
                        <Badge key={n.id} tone="neutral">
                          {n.title}
                        </Badge>
                      ))}
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-surfaceMuted px-2.5 py-0.5 text-[11px] font-medium text-inkSoft"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-line">
                  <span className="text-[12px] text-inkFaint">{formatDate(reviewer.createdAt)}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleDelete(reviewer.id)
                    }}
                    className="text-danger hover:bg-danger/10"
                    title="Delete reviewer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Reviewer Modal */}
      <Modal
        open={modalOpen}
        size="lg"
        title="New Reviewer"
        subtitle="Generate a formatted study guide from your notes using Memoria AI."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {actionError && <ErrorBanner message={actionError} />}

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

          {createMode === 'ai' && <AiSourceSelect value={aiSource} onChange={setAiSource} />}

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
            <span className="block text-[13px] font-medium text-ink">Style</span>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStyle(option)}
                  className={cn(
                    'rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors active:scale-[0.96]',
                    style === option
                      ? 'bg-action text-actionForeground'
                      : 'bg-surfaceMuted text-inkSoft hover:text-ink',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[13px] font-medium text-ink">
              Source Notes {createMode === 'ai' ? '(required for AI)' : '(optional)'}
            </span>
            {notes.length === 0 ? (
              <p className="rounded-2xl bg-surfaceMuted px-4 py-3 text-[13px] text-inkSoft">
                No notes yet. Import or create a note first.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto rounded-2xl bg-surfaceMuted p-3">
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
                          ? 'bg-action text-actionForeground'
                          : 'bg-surface text-ink border border-line hover:border-action',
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
            <MarkdownEditor
              label="Study Guide Content"
              value={manualContent}
              onChange={setManualContent}
              minHeightClass="min-h-[220px]"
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
