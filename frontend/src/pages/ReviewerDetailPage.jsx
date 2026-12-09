/**
 * ============================================================================
 * FILE: src/pages/ReviewerDetailPage.jsx
 * PURPOSE:
 *   Displays a Reviewer in Reading mode by default at `/reviewers/:id`,
 *   with Reading Tools (TOC, Read Aloud TTS, Table View, Focus Mode),
 *   Markdown + Memoria directive editor (`EDIT-01`), Favorites, Tags,
 *   Revision History, AI Reprompt, Share dialog, and Study Flashcards link.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useNavigate : Reads `:id` route param and navigates after delete.
 *   - useAsyncData            : Loads `GET /api/reviewers/{id}`.
 *   - useState / useEffect    : Manages `isEditing`, `permission`, modals, and edit form.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/reviewers/{id}
 *   - PUT    /api/reviewers/{id}
 *   - DELETE /api/reviewers/{id}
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
  FileText,
  History,
  Layers,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { deleteReviewer, getReviewer, updateReviewer } from '@/api/reviewers.api'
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
 * Renders a Reviewer in reading/review format with editing, history, and sharing.
 */
export function ReviewerDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { tableView, setTableView } = useTheme()
  const { isFavorite, toggleFavorite, getTags, setResourceTags, allTagNames, createTag } =
    useWorkbenchMeta()

  const { data: reviewer, loading, error, setData, reload } = useAsyncData(
    (signal) => getReviewer(id, signal),
    [id],
  )

  const [permission, setPermission] = useState('OWNER')
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [style, setStyle] = useState('Summary')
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
    getShareAccess('REVIEWER', id, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && res?.permission) {
          setPermission(res.permission)
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [id])

  useEffect(() => {
    if (reviewer) {
      setTitle(reviewer.title)
      setStyle(reviewer.style)
      setContent(reviewer.content)
    }
  }, [reviewer])

  const canEdit = permission === 'OWNER' || permission === 'EDIT'
  const isOwner = permission === 'OWNER'

  async function handleSave(event) {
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

  async function handleApplyReprompt(nextContent) {
    if (!id || !reviewer) return
    const updated = await updateReviewer(id, {
      title: reviewer.title,
      style: reviewer.style || 'Summary',
      content: nextContent,
      noteIds: reviewer.notes.map((n) => n.id),
    })
    setData(updated)
    setSavedNotice(true)
    window.setTimeout(() => setSavedNotice(false), 2000)
  }

  function handleCancelEdit() {
    if (reviewer) {
      setTitle(reviewer.title)
      setStyle(reviewer.style)
      setContent(reviewer.content)
    }
    setActionError(null)
    setIsEditing(false)
  }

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
    return <div className="h-72 animate-pulse rounded-3xl bg-surface/80 border border-line" />
  }

  if (error || !reviewer) {
    return (
      <div className="space-y-4">
        <Link to="/reviewers" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action">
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
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Reviewers</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-success">
              <Check className="h-4 w-4" />
              <span>Saved</span>
            </span>
          )}
          {!isOwner && <Badge tone="blue">Shared ({permission})</Badge>}
          <Badge tone="green">{reviewer.style}</Badge>
          <span className="text-[13px] text-inkFaint">{formatDate(reviewer.createdAt)}</span>

          {isOwner && (
            <>
              <FavoriteButton
                active={isFavorite('REVIEWER', reviewer.id)}
                onClick={() => void toggleFavorite('REVIEWER', reviewer.id)}
              />
              <Link
                to={`/study/flashcards/${reviewer.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surfaceMuted px-4 text-[13px] font-medium text-ink hover:bg-line/70"
              >
                <Layers className="h-3.5 w-3.5 text-action" />
                <span>Practice Deck</span>
              </Link>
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
          tags={getTags('REVIEWER', reviewer.id)}
          allTagNames={allTagNames}
          onUpdateTags={(next) => setResourceTags('REVIEWER', reviewer.id, next)}
          onCreateTag={createTag}
        />
      )}

      {actionError && <ErrorBanner message={actionError} />}

      {reviewer.notes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-medium text-inkSoft">Source Notes:</span>
          {reviewer.notes.map((note) => (
            <Link
              key={note.id}
              to={`/notes/${note.id}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-line px-3 py-1 text-[13px] font-medium text-ink transition-all duration-150 hover:border-action hover:text-action active:scale-[0.97]"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{note.title}</span>
            </Link>
          ))}
        </div>
      )}

      {!isEditing ? (
        <div className="space-y-4">
          <ReadingToolsBar
            title={reviewer.title}
            content={reviewer.content}
            tableView={tableView}
            onToggleTableView={setTableView}
          />
          <Card padding="lg" className="sm:p-10">
            <header className="mb-6 pb-6 border-b border-line">
              <h1 className="font-display text-[30px] sm:text-[34px] font-normal leading-tight tracking-[-0.025em] text-ink">
                {reviewer.title}
              </h1>
            </header>

            <MarkdownViewer content={reviewer.content} tableView={tableView} />
          </Card>
        </div>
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

            <MarkdownEditor
              label="Study Guide Content"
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
        resourceType="REVIEWER"
        resourceId={reviewer.id}
        onClose={() => setHistoryOpen(false)}
        onRestored={() => reload()}
      />

      <ShareDialog
        open={shareOpen}
        resourceType="REVIEWER"
        resourceId={reviewer.id}
        title={reviewer.title}
        onClose={() => setShareOpen(false)}
      />

      <AiRepromptModal
        open={repromptOpen}
        title={reviewer.title}
        content={reviewer.content}
        onClose={() => setRepromptOpen(false)}
        onApply={handleApplyReprompt}
      />
    </div>
  )
}
