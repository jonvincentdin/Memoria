/**
 * ============================================================================
 * FILE: src/pages/WorkspaceDetailPage.jsx
 * PURPOSE:
 *   Collaborative 3-day Workspace editor (`/workspaces/:id`) with:
 *   - ETag `304 Not Modified` polling every 5 seconds
 *   - Collaborative notes with optimistic version locking (`409` conflict banner)
 *   - Owner controls: rename workspace, add/delete notes, invite/revoke members
 *
 * REACT CONCEPTS USED:
 *   - useRef / useEffect / useCallback : Runs 5s ETag polling without resetting unsaved edits.
 *   - useState                         : Manages active note draft, version, and 409 conflicts.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET   /api/workspaces/{id} -> WorkspaceController.read() (with If-None-Match)
 *   - PATCH /api/workspaces/{id} -> WorkspaceController.change()
 * ============================================================================
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  FilePlus,
  Save,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { getWorkspace, patchWorkspace } from '@/api/workspaces.api'
import { useTheme } from '@/context/ThemeContext'
import { useToast } from '@/context/ToastContext'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownEditor } from '@/components/editor/MarkdownEditor'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { cn } from '@/lib/format'

/**
 * Renders the live collaborative Workspace room at `/workspaces/:id`.
 */
export function WorkspaceDetailPage() {
  const { id } = useParams()
  const { tableView } = useTheme()
  const { showToast } = useToast()

  const etagRef = useRef(null)
  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [selectedNoteId, setSelectedNoteId] = useState(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftContent, setDraftContent] = useState('')
  const [draftVersion, setDraftVersion] = useState(1)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [conflictNote, setConflictNote] = useState(null)

  const [addNoteOpen, setAddNoteOpen] = useState(false)
  const [newNoteTitle, setNewNoteTitle] = useState('')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePerm, setInvitePerm] = useState('EDIT')
  const [actionError, setActionError] = useState(null)

  const syncNoteSelection = useCallback(
    (ws, forceSelectId = null) => {
      const notes = ws?.notes || []
      const targetId = forceSelectId || selectedNoteId
      const found = notes.find((n) => n.id === targetId) || notes[0] || null
      if (!found) {
        setSelectedNoteId(null)
        return
      }
      if (found.id !== selectedNoteId || forceSelectId || !dirty) {
        setSelectedNoteId(found.id)
        setDraftTitle(found.title)
        setDraftContent(found.content || '')
        setDraftVersion(found.version)
        setDirty(false)
      }
    },
    [selectedNoteId, dirty],
  )

  const fetchLatest = useCallback(
    async ({ forceFull = false, selectId = null, signal } = {}) => {
      try {
        const res = await getWorkspace(id, {
          etag: forceFull ? null : etagRef.current,
          signal,
        })
        if (signal?.aborted || res.notModified) return
        etagRef.current = res.etag
        setWorkspace(res.data)
        setError(null)
        syncNoteSelection(res.data, selectId)
      } catch (err) {
        if (!signal?.aborted) {
          setError(err.message || 'Workspace unavailable.')
        }
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [id, syncNoteSelection],
  )

  useEffect(() => {
    const controller = new AbortController()
    etagRef.current = null
    setLoading(true)
    void fetchLatest({ forceFull: true, signal: controller.signal })

    const interval = setInterval(() => {
      void fetchLatest({ signal: controller.signal })
    }, 5000)

    return () => {
      clearInterval(interval)
      controller.abort()
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleSelectNote(note) {
    if (dirty && !window.confirm('Discard unsaved edits on the current note?')) return
    setConflictNote(null)
    setSelectedNoteId(note.id)
    setDraftTitle(note.title)
    setDraftContent(note.content || '')
    setDraftVersion(note.version)
    setDirty(false)
  }

  async function handleSaveNote(event) {
    event?.preventDefault()
    if (!selectedNoteId) return
    setActionError(null)
    setConflictNote(null)
    setSaving(true)
    try {
      const saved = await patchWorkspace(id, {
        action: 'save-note',
        noteId: selectedNoteId,
        title: draftTitle.trim(),
        content: draftContent,
        version: draftVersion,
      })
      setDraftVersion(saved.version)
      setDirty(false)
      showToast('Note saved for everyone.', 'success')
      await fetchLatest({ forceFull: true, selectId: selectedNoteId })
    } catch (err) {
      if (err.status === 409 && err.data?.currentNote) {
        setConflictNote(err.data.currentNote)
      } else {
        setActionError(err.message || 'Could not save note.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleAddNote(event) {
    event.preventDefault()
    if (!newNoteTitle.trim()) return
    setActionError(null)
    try {
      const created = await patchWorkspace(id, {
        action: 'add-note',
        title: newNoteTitle.trim(),
      })
      setNewNoteTitle('')
      setAddNoteOpen(false)
      await fetchLatest({ forceFull: true, selectId: created?.id || null })
    } catch (err) {
      setActionError(err.message || 'Could not add note.')
    }
  }

  async function handleDeleteNote(note) {
    if (!window.confirm(`Delete "${note.title}" from this workspace?`)) return
    setActionError(null)
    try {
      await patchWorkspace(id, {
        action: 'delete-note',
        noteId: note.id,
        version: note.version,
      })
      setDirty(false)
      await fetchLatest({ forceFull: true })
    } catch (err) {
      setActionError(err.message || 'Could not delete note.')
    }
  }

  async function handleInvite(event) {
    event.preventDefault()
    if (!inviteEmail.trim()) return
    setActionError(null)
    try {
      await patchWorkspace(id, {
        action: 'invite',
        email: inviteEmail.trim(),
        permission: invitePerm,
      })
      setInviteEmail('')
      showToast('Collaborator invited.', 'success')
      await fetchLatest({ forceFull: true })
    } catch (err) {
      setActionError(err.message || 'Could not invite collaborator.')
    }
  }

  async function handleRevoke(userId) {
    setActionError(null)
    try {
      await patchWorkspace(id, { action: 'revoke', userId })
      await fetchLatest({ forceFull: true })
    } catch (err) {
      setActionError(err.message || 'Could not remove collaborator.')
    }
  }

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-surfaceMuted" />
  }

  if (error || !workspace) {
    return (
      <div className="space-y-4">
        <Link
          to="/workspaces"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Workspaces</span>
        </Link>
        <ErrorBanner
          message={error || 'Workspace not found.'}
          onRetry={() => void fetchLatest({ forceFull: true })}
        />
      </div>
    )
  }

  const canEdit = workspace.permission === 'OWNER' || workspace.permission === 'EDIT'
  const isOwner = workspace.permission === 'OWNER'
  const notes = workspace.notes || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/workspaces"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Workspaces</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-[28px] text-ink">{workspace.title}</h1>
            <Badge tone={canEdit ? 'green' : 'neutral'}>{workspace.permission}</Badge>
            <Badge tone="neutral">
              <Clock className="h-3 w-3" />
              Expires {new Date(workspace.expiresAt).toLocaleDateString()}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEdit && (
            <Button variant="secondary" size="sm" onClick={() => setAddNoteOpen(true)}>
              <FilePlus className="h-4 w-4" />
              <span>Add Note</span>
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => setInviteOpen(true)}>
            <Users className="h-4 w-4" />
            <span>Collaborators ({(workspace.members || []).length})</span>
          </Button>
        </div>
      </div>

      {actionError && <ErrorBanner message={actionError} />}

      {conflictNote && (
        <div className="rounded-2xl border border-warning/40 bg-bookSoft/70 p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-warning text-[14px]">
            <AlertTriangle className="h-4 w-4" />
            <span>Save conflict detected</span>
          </div>
          <p className="text-[13px] text-ink">
            Someone else saved version {conflictNote.version} while you were editing. You can load
            their version or overwrite it with your draft.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setDraftTitle(conflictNote.title)
                setDraftContent(conflictNote.content || '')
                setDraftVersion(conflictNote.version)
                setDirty(false)
                setConflictNote(null)
              }}
            >
              Load Their Version
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setDraftVersion(conflictNote.version)
                setConflictNote(null)
                void handleSaveNote()
              }}
            >
              Overwrite with My Draft
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Notes list sidebar */}
        <Card padding="sm" className="h-fit space-y-2">
          <p className="px-2 text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
            Workspace Notes ({notes.length})
          </p>
          <ul className="space-y-1">
            {notes.map((n) => (
              <li key={n.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectNote(n)}
                  className={cn(
                    'flex-1 truncate rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors',
                    selectedNoteId === n.id
                      ? 'bg-accentSoft text-ink'
                      : 'text-inkSoft hover:bg-surfaceMuted hover:text-ink',
                  )}
                >
                  {n.title}
                </button>
                {canEdit && notes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteNote(n)}
                    aria-label={`Delete ${n.title}`}
                    className="rounded-lg p-1.5 text-inkFaint opacity-0 hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>

        {/* Note editor / viewer */}
        {!selectedNoteId ? (
          <Card padding="lg">
            <p className="text-[14px] text-inkSoft">Select a note to begin.</p>
          </Card>
        ) : canEdit ? (
          <Card padding="md" className="space-y-4">
            <form onSubmit={handleSaveNote} className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex-1 min-w-[200px]">
                  <Input
                    id="ws-note-title"
                    label="Note Title"
                    value={draftTitle}
                    onChange={(e) => {
                      setDraftTitle(e.target.value)
                      setDirty(true)
                    }}
                    maxLength={150}
                    required
                  />
                </div>
                <Button type="submit" loading={saving} disabled={!dirty && !conflictNote}>
                  <Save className="h-4 w-4" />
                  <span>{dirty ? 'Save Changes' : 'Saved'}</span>
                </Button>
              </div>

              <MarkdownEditor
                value={draftContent}
                onChange={(next) => {
                  setDraftContent(next)
                  setDirty(true)
                }}
                defaultMode="split"
                tableView={tableView}
                minHeightClass="min-h-[360px]"
              />
            </form>
          </Card>
        ) : (
          <Card padding="lg">
            <h2 className="mb-5 border-b border-line pb-4 font-display text-[28px] text-ink">
              {draftTitle}
            </h2>
            <MarkdownViewer content={draftContent} tableView={tableView} />
          </Card>
        )}
      </div>

      {/* Add Note Modal */}
      <Modal
        open={addNoteOpen}
        title="Add Workspace Note"
        onClose={() => setAddNoteOpen(false)}
      >
        <form onSubmit={handleAddNote} className="space-y-4">
          <Input
            id="new-ws-note"
            label="Note Title"
            placeholder="e.g. Lecture 4 Summary"
            value={newNoteTitle}
            onChange={(e) => setNewNoteTitle(e.target.value)}
            maxLength={150}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAddNoteOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Note</Button>
          </div>
        </form>
      </Modal>

      {/* Collaborators Modal */}
      <Modal
        open={inviteOpen}
        title="Workspace Collaborators"
        subtitle="Only the workspace owner can invite or remove members."
        onClose={() => setInviteOpen(false)}
      >
        <div className="space-y-5">
          {isOwner && (
            <form onSubmit={handleInvite} className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <Input
                  id="ws-invite-email"
                  type="email"
                  placeholder="classmate@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>
              <select
                aria-label="Permission"
                value={invitePerm}
                onChange={(e) => setInvitePerm(e.target.value)}
                className="h-11 rounded-2xl border border-line bg-surfaceMuted/70 px-3 text-[14px] text-ink"
              >
                <option value="EDIT">Can edit</option>
                <option value="VIEW">Can view</option>
              </select>
              <Button type="submit">
                <UserPlus className="h-4 w-4" />
                Invite
              </Button>
            </form>
          )}

          <div className="space-y-2">
            {(workspace.members || []).length === 0 ? (
              <p className="text-[13px] text-inkSoft">No collaborators invited yet.</p>
            ) : (
              workspace.members.map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between rounded-2xl border border-line bg-surfaceMuted/40 px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-[14px] font-medium text-ink">{m.user?.name}</p>
                    <p className="text-[12px] text-inkSoft">{m.user?.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={m.permission === 'EDIT' ? 'green' : 'neutral'}>
                      {m.permission}
                    </Badge>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => void handleRevoke(m.userId)}
                        aria-label="Remove collaborator"
                        className="rounded-full p-1.5 text-inkFaint hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
