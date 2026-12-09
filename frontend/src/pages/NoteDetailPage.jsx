/**
 * ============================================================================
 * FILE: src/pages/NoteDetailPage.jsx
 * PURPOSE:
 *   Displays a study note in clean Reading mode by default at `/notes/:id`,
 *   with Reading Tools (TOC, Read Aloud TTS, Table View, Focus Mode),
 *   Markdown + Memoria directive editor (`EDIT-01`), Favorites, Tags,
 *   Revision History, AI Reprompt, and Share dialog.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useNavigate : Reads `:id` from the URL and navigates after delete.
 *   - useAsyncData            : Fetches `GET /api/notes/{id}` on mount.
 *   - useState / useEffect    : Manages `isEditing`, `permission`, modals, and editor fields.
 *   - useTheme / useWorkbenchMeta : Syncs table view, favorites, and tags.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/notes/{id}
 *   - PUT    /api/notes/{id}
 *   - DELETE /api/notes/{id}
 *   - GET    /api/share/access
 *   - GET/POST /api/revisions (via RevisionHistoryModal)
 *   - POST   /api/ai/general  (via AiRepromptModal)
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  History,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { deleteNote, getNote, updateNote } from '@/api/notes.api'
import { getShareAccess } from '@/api/sharing.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useTheme } from '@/context/ThemeContext'
import { useWorkbenchMeta } from '@/hooks/useWorkbenchMeta'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { MarkdownEditor } from '@/components/editor/MarkdownEditor'
import { ReadingToolsBar } from '@/components/reading/ReadingToolsBar'
import { FavoriteButton } from '@/components/library/FavoriteButton'
import { TagManager } from '@/components/library/TagManager'
import { RevisionHistoryModal } from '@/components/library/RevisionHistoryModal'
import { ShareDialog } from '@/components/sharing/ShareDialog'
import { AiRepromptModal } from '@/components/ai/AiRepromptModal'
import { formatDate } from '@/lib/format'

/**
 * Renders a single note in Reading mode by default, with rich tools and editing.
 */
export function NoteDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { tableView, setTableView } = useTheme()
  const { isFavorite, toggleFavorite, getTags, setResourceTags, allTagNames, createTag } =
    useWorkbenchMeta()

  const { data: note, loading, error, setData, reload } = useAsyncData(
    (signal) => getNote(id, signal),
    [id],
  )

  const [permission, setPermission] = useState('OWNER')
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)
  const [actionError, setActionError] = useState(null)

  const [historyOpen, setHistoryOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [repromptOpen, setRepromptOpen] = useState(false)

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    getShareAccess('NOTE', id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res?.permission) {
          setPermission(res.permission)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
    }
  }, [note])

  const canEdit = permission === 'OWNER' || permission === 'EDIT'
  const isOwner = permission === 'OWNER'

  async function handleSave(event) {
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

  async function handleApplyReprompt(nextContent) {
    if (!id || !note) return
    const updated = await updateNote(id, { title: note.title, content: nextContent })
    setData(updated)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  function handleCancelEdit() {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
    }
    setActionError(null)
    setIsEditing(false)
  }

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
    return <div className="h-72 animate-pulse rounded-3xl bg-surface/80 border border-line" />
  }

  if (error || !note) {
    return (
      <div className="space-y-4">
        <Link to="/notes" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action">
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
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Notes</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-success">
              <Check className="h-4 w-4" />
              <span>Saved</span>
            </span>
          )}
          {!isOwner && <Badge tone="blue">Shared ({permission})</Badge>}
          {note.archived && <Badge tone="orange">Archived</Badge>}
          <span className="text-[13px] text-inkFaint">Created {formatDate(note.createdAt)}</span>

          {isOwner && (
            <>
              <FavoriteButton
                active={isFavorite('NOTE', note.id)}
                onClick={() => void toggleFavorite('NOTE', note.id)}
              />
              <Button variant="secondary" size="sm" onClick={() => setHistoryOpen(true)}>
                <History className="h-3.5 w-3.5" />
                <span>History</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setShareOpen(true)}>
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </Button>
            </>
          )}

          {canEdit && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setRepromptOpen(true)}>
                <Sparkles className="h-3.5 w-3.5 text-accentDark" />
                <span>AI Refine</span>
              </Button>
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
            </>
          )}
        </div>
      </div>

      {isOwner && (
        <TagManager
          tags={getTags('NOTE', note.id)}
          allTagNames={allTagNames}
          onUpdateTags={(next) => setResourceTags('NOTE', note.id, next)}
          onCreateTag={createTag}
        />
      )}

      {actionError && <ErrorBanner message={actionError} />}

      {!isEditing ? (
        <div className="space-y-4">
          <ReadingToolsBar
            title={note.title}
            content={note.content}
            tableView={tableView}
            onToggleTableView={setTableView}
          />
          <Card padding="lg" className="sm:p-10">
            <header className="mb-6 pb-6 border-b border-line">
              <h1 className="font-display text-[30px] sm:text-[34px] font-normal leading-tight tracking-[-0.025em] text-ink">
                {note.title}
              </h1>
            </header>

            <MarkdownViewer content={note.content} tableView={tableView} />
          </Card>
        </div>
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

            <MarkdownEditor
              label="Content"
              value={content}
              onChange={setContent}
              defaultMode="split"
              tableView={tableView}
              minHeightClass="min-h-[380px]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
              {isOwner ? (
                <Button variant="danger" size="sm" onClick={handleDelete}>
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </Button>
              ) : (
                <span />
              )}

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

      <RevisionHistoryModal
        open={historyOpen}
        resourceType="NOTE"
        resourceId={note.id}
        onClose={() => setHistoryOpen(false)}
        onRestored={() => reload()}
      />

      <ShareDialog
        open={shareOpen}
        resourceType="NOTE"
        resourceId={note.id}
        title={note.title}
        onClose={() => setShareOpen(false)}
      />

      <AiRepromptModal
        open={repromptOpen}
        title={note.title}
        content={note.content}
        onClose={() => setRepromptOpen(false)}
        onApply={handleApplyReprompt}
      />
    </div>
  )
}
