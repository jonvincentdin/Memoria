/**
 * ============================================================================
 * FILE: src/pages/NoteDetailPage.tsx
 * PURPOSE:
 *   Distraction-free reader & editor for a single study note at `/notes/:id`.
 *
 * REACT CONCEPTS USED:
 *   - useParams (react-router-dom)  : Reads `:id` from the URL path.
 *   - useNavigate (react-router-dom): Navigates back to `/notes` after deleting.
 *   - useAsyncData (custom hook)    : Fetches `GET /api/notes/{id}` on mount.
 *   - useState / useEffect          : Syncs editable form fields when note loads.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/notes/{id}
 *   - PUT    /api/notes/{id}
 *   - DELETE /api/notes/{id}
 * ============================================================================
 */

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Trash2 } from 'lucide-react'
import { deleteNote, getNote, updateNote } from '@/api/notes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { formatDate } from '@/lib/format'

/**
 * Renders the single-note view & editor at `/notes/:id`.
 */
export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: note, loading, error, setData, reload } = useAsyncData(
    (signal) => getNote(id!, signal),
    [id],
  )

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  // Populate editor fields whenever the fetched note changes
  useEffect(() => {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
    }
  }, [note])

  /**
   * Saves changes to the backend via `PUT /api/notes/{id}`.
   */
  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setActionError(null)
    setSaving(true)

    try {
      const updated = await updateNote(id, { title: title.trim(), content: content.trim() })
      setData(updated)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2000)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save changes.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Permanently deletes the note via `DELETE /api/notes/{id}` and returns to `/notes`.
   */
  async function handleDelete() {
    if (!id || !window.confirm('Delete this note permanently?')) return
    setActionError(null)
    try {
      await deleteNote(id)
      navigate('/notes', { replace: true })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete note.')
    }
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-white/70 border border-black/[0.04]" />
  }

  if (error || !note) {
    return (
      <div className="space-y-4">
        <Link to="/notes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0071E3]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Notes</span>
        </Link>
        <ErrorBanner message={error || 'Note not found.'} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/notes"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0071E3] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Notes</span>
        </Link>

        <div className="flex items-center gap-2">
          {note.archived && <Badge tone="orange">Archived</Badge>}
          <span className="text-[13px] text-[#86868B]">Created {formatDate(note.createdAt)}</span>
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      <Card padding="lg">
        <form onSubmit={handleSave} className="space-y-5">
          <Input
            id="edit-note-title"
            label="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            required
          />

          <TextArea
            id="edit-note-content"
            label="Content"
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
