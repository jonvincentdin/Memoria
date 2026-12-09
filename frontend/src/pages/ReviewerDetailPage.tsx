/**
 * ============================================================================
 * FILE: src/pages/ReviewerDetailPage.tsx
 * PURPOSE:
 *   Displays and edits a single Reviewer at `/reviewers/:id`, including clickable
 *   pills to jump directly to its linked source Notes.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useNavigate : Reads `:id` route param and navigates after delete.
 *   - useAsyncData            : Loads `GET /api/reviewers/{id}`.
 *   - useState / useEffect    : Controlled edit form synced with loaded reviewer.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/reviewers/{id}
 *   - PUT    /api/reviewers/{id}
 *   - DELETE /api/reviewers/{id}
 * ============================================================================
 */

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, FileText, Trash2 } from 'lucide-react'
import { deleteReviewer, getReviewer, updateReviewer } from '@/api/reviewers.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { formatDate } from '@/lib/format'

/**
 * Renders the single-reviewer view & editor at `/reviewers/:id`.
 */
export function ReviewerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: reviewer, loading, error, setData, reload } = useAsyncData(
    (signal) => getReviewer(id!, signal),
    [id],
  )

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
   * Saves updated reviewer details via `PUT /api/reviewers/{id}`.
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
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2000)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save reviewer.')
    } finally {
      setSaving(false)
    }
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
    return <div className="h-72 animate-pulse rounded-3xl bg-white/70 border border-black/[0.04]" />
  }

  if (error || !reviewer) {
    return (
      <div className="space-y-4">
        <Link to="/reviewers" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0071E3]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Reviewers</span>
        </Link>
        <ErrorBanner message={error || 'Reviewer not found.'} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/reviewers"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0071E3] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Reviewers</span>
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone="green">{reviewer.style}</Badge>
          <span className="text-[13px] text-[#86868B]">{formatDate(reviewer.createdAt)}</span>
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {reviewer.notes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium text-[#6E6E73]">Source Notes:</span>
          {reviewer.notes.map((note) => (
            <Link
              key={note.id}
              to={`/notes/${note.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-black/[0.07] px-3 py-1 text-[13px] font-medium text-[#1D1D1F] hover:border-[#0071E3] hover:text-[#0071E3] transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{note.title}</span>
            </Link>
          ))}
        </div>
      )}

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
            rows={14}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/[0.06]">
            <Button variant="danger" size="sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </Button>

            <div className="flex items-center gap-3">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1E8E3E]">
                  <Check className="h-4 w-4" />
                  <span>Saved</span>
                </span>
              )}
              <Button type="submit" loading={saving}>
                Save Changes
              </Button>
            </div>
          </div>
        </form>
      </Card>
    </div>
  )
}
