/**
 * ============================================================================
 * FILE: src/pages/ArchivePage.jsx
 * PURPOSE:
 *   Dedicated Archive view (`/archive`) listing archived notes with one-click
 *   Restore (`POST /api/notes/{id}/restore`) and permanent Delete (`DELETE /api/notes/{id}`).
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData : Loads archived notes via `GET /api/notes?archived=true`.
 *   - useState     : Tracks per-card `busyId` and `actionError` states.
 *   - useToast()   : Displays restore/delete feedback.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/notes?archived=true
 *   - POST   /api/notes/{id}/restore
 *   - DELETE /api/notes/{id}
 * ============================================================================
 */

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, RotateCcw, Trash2 } from 'lucide-react'
import { deleteNote, listNotes, restoreNote } from '@/api/notes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useToast } from '@/context/ToastContext'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { formatDate, excerpt } from '@/lib/format'

/**
 * Renders the Archive management page for archived notes.
 */
export function ArchivePage() {
  const { showToast } = useToast()
  const { data: notes, loading, error, reload } = useAsyncData(
    (signal) => listNotes(true, signal),
    [],
  )
  const [actionError, setActionError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  async function handleRestore(note) {
    setActionError(null)
    setBusyId(note.id)
    try {
      await restoreNote(note.id)
      showToast(`Restored "${note.title}".`, 'success')
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not restore note.')
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(note) {
    if (!window.confirm(`Permanently delete "${note.title}"? This cannot be undone.`)) return
    setActionError(null)
    setBusyId(note.id)
    try {
      await deleteNote(note.id)
      showToast(`Deleted "${note.title}".`, 'info')
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not delete note.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] leading-tight tracking-[-0.03em] text-ink">
          Archive
        </h1>
        <p className="mt-1 text-[15px] text-inkSoft">
          Archived notes are tucked away from your active list. Restore or delete them permanently.
        </p>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-36 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : !notes || notes.length === 0 ? (
        <EmptyState
          icon={<Archive className="h-6 w-6" />}
          title="Your archive is empty"
          description="Notes you archive from the Notes page appear here safely until you restore or delete them."
          action={
            <Link
              to="/notes"
              className="rounded-full bg-action px-5 py-2.5 text-[14px] font-medium text-actionForeground"
            >
              Go to Notes
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {notes.map((note) => (
            <Card key={note.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="orange">Archived</Badge>
                  <span className="text-[12px] text-inkFaint">{formatDate(note.createdAt)}</span>
                </div>
                <Link
                  to={`/notes/${note.id}`}
                  className="block text-[18px] font-semibold text-ink hover:underline"
                >
                  {note.title}
                </Link>
                <p className="line-clamp-3 text-[14px] text-inkSoft">
                  {excerpt(note.content, 160)}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busyId === note.id}
                  onClick={() => void handleRestore(note)}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={busyId === note.id}
                  onClick={() => void handleDelete(note)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
