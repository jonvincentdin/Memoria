/**
 * ============================================================================
 * FILE: src/pages/ReviewerDetailPage.tsx
 * PURPOSE:
 *   Displays a Reviewer in clean, formatted Study/Review mode by default at
 *   `/reviewers/:id`. Includes an optional "Edit" button to switch into edit
 *   mode, plus clickable pills to jump directly to its linked source Notes.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useNavigate : Reads `:id` route param and navigates after delete.
 *   - useAsyncData            : Loads `GET /api/reviewers/{id}`.
 *   - useState / useEffect    : Manages `isEditing` toggle and controlled edit form.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/reviewers/{id}
 *   - PUT    /api/reviewers/{id}
 *   - DELETE /api/reviewers/{id}
 * ============================================================================
 */

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, FileText, Pencil, Trash2, X } from 'lucide-react'
import { deleteReviewer, getReviewer, updateReviewer } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { formatDate } from '@/lib/format'

/**
 * Renders a Reviewer in standard reading/review format, with optional Edit mode.
 */
export function ReviewerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: reviewer, loading, error, setData, reload } = useAsyncData(
    (signal) => getReviewer(id!, signal),
    [id],
  )

  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [style, setStyle] = useState('Summary')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (reviewer) {
      setTitle(reviewer.title)
      setStyle(reviewer.style)
      setContent(reviewer.content)
    }
  }, [reviewer])

  /**
   * Saves updated reviewer details via `PUT /api/reviewers/{id}` and returns to Review mode.
   */
  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!id || !reviewer) return
    setActionError(null)
    setSaving(true)

    try {
      const updated = await updateReviewer(id, {
        title: title.trim(),
        style: style.trim() || 'Summary',
        content: content.trim(),
        noteIds: reviewer.notes.map((n) => n.id),
      })
      setData(updated)
      setIsEditing(false)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2000)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save reviewer.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Cancels editing and restores the saved reviewer values.
   */
  function handleCancelEdit() {
    if (reviewer) {
      setTitle(reviewer.title)
      setStyle(reviewer.style)
      setContent(reviewer.content)
    }
    setActionError(null)
    setIsEditing(false)
  }

  /**
   * Deletes the reviewer via `DELETE /api/reviewers/{id}` and navigates back.
   */
  async function handleDelete() {
    if (!id || !window.confirm('Delete this reviewer permanently?')) return
    setActionError(null)
    try {
      await deleteReviewer(id)
      navigate('/reviewers', { replace: true })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete reviewer.')
    }
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
  }

  if (error || !reviewer) {
    return (
      <div className="space-y-4">
        <Link to="/reviewers" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Reviewers</span>
        </Link>
        <ErrorBanner message={error || 'Reviewer not found.'} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top bar: Back link + metadata + Edit toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/reviewers"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Reviewers</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#286B44]">
              <Check className="h-4 w-4" />
              <span>Saved</span>
            </span>
          )}
          <Badge tone="green">{reviewer.style}</Badge>
          <span className="text-[13px] text-[#636E5E]">{formatDate(reviewer.createdAt)}</span>
          {!isEditing ? (
            <Button variant="secondary" size="sm" onClick={() => setIsEditing(true)}>
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
              <X className="h-3.5 w-3.5" />
              <span>Cancel</span>
            </Button>
          )}
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {/* Linked source note chips */}
      {reviewer.notes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium text-[#515F53]">Source Notes:</span>
          {reviewer.notes.map((note) => (
            <Link
              key={note.id}
              to={`/notes/${note.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFF9] border border-[#DDE0D2] px-3 py-1 text-[13px] font-medium text-[#22312B] transition-all duration-150 hover:border-[#2B4837] hover:text-[#2B4837] active:scale-[0.97]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{note.title}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Standard Review Format (Default) vs Optional Edit Mode */}
      {!isEditing ? (
        <Card padding="lg" className="sm:p-10">
          <header className="mb-6 pb-6 border-b border-[#DDE0D2]">
            <h1 className="font-display text-[30px] sm:text-[34px] font-normal leading-tight tracking-[-0.025em] text-[#22312B]">
              {reviewer.title}
            </h1>
          </header>

          <MarkdownViewer content={reviewer.content} />
        </Card>
      ) : (
        <Card padding="lg">
          <form onSubmit={handleSave} className="space-y-5">
            <Input
              id="edit-reviewer-title"
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />

            <TextArea
              id="edit-reviewer-content"
              label="Study Guide Content"
              rows={16}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DDE0D2]">
              <Button variant="danger" size="sm" onClick={handleDelete}>
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={handleCancelEdit}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  Save Changes
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}
    </div>
  )
}
