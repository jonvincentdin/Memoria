/**
 * ============================================================================
 * FILE: src/pages/NoteDetailPage.tsx
 * PURPOSE:
 *   Displays a study note in clean Reading format by default at `/notes/:id`,
 *   with an optional "Edit" toggle button to modify and save changes.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useNavigate : Reads `:id` from the URL and navigates after delete.
 *   - useAsyncData            : Fetches `GET /api/notes/{id}` on mount.
 *   - useState / useEffect    : Manages `isEditing` toggle and controlled editor fields.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/notes/{id}
 *   - PUT    /api/notes/{id}
 *   - DELETE /api/notes/{id}
 * ============================================================================
 */

import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Pencil, Trash2, X } from 'lucide-react'
import { deleteNote, getNote, updateNote } from '@/api/notes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { formatDate } from '@/lib/format'

/**
 * Renders a single note in Reading mode by default, with optional Edit mode.
 */
export function NoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: note, loading, error, setData, reload } = useAsyncData(
    (signal) => getNote(id!, signal),
    [id],
  )

  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
    }
  }, [note])

  /**
   * Saves changes to the backend via `PUT /api/notes/{id}` and returns to Reading mode.
   */
  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!id) return
    setActionError(null)
    setSaving(true)

    try {
      const updated = await updateNote(id, { title: title.trim(), content: content.trim() })
      setData(updated)
      setIsEditing(false)
      setSavedNotice(true)
      window.setTimeout(() => setSavedNotice(false), 2000)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save changes.')
    } finally {
      setSaving(false)
    }
  }

  /**
   * Cancels editing and restores the last saved note values.
   */
  function handleCancelEdit() {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
    }
    setActionError(null)
    setIsEditing(false)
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
    return <div className="h-72 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
  }

  if (error || !note) {
    return (
      <div className="space-y-4">
        <Link to="/notes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837]">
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
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2B4837] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Notes</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#286B44]">
              <Check className="h-4 w-4" />
              <span>Saved</span>
            </span>
          )}
          {note.archived && <Badge tone="orange">Archived</Badge>}
          <span className="text-[13px] text-[#636E5E]">Created {formatDate(note.createdAt)}</span>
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

      {!isEditing ? (
        <Card padding="lg" className="sm:p-10">
          <header className="mb-6 pb-6 border-b border-[#DDE0D2]">
            <h1 className="font-display text-[30px] sm:text-[34px] font-normal leading-tight tracking-[-0.025em] text-[#22312B]">
              {note.title}
            </h1>
          </header>

          <MarkdownViewer content={note.content} />
        </Card>
      ) : (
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
