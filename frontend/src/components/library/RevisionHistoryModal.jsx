/**
 * ============================================================================
 * FILE: src/components/library/RevisionHistoryModal.jsx
 * PURPOSE:
 *   Displays saved revision snapshots for an owned Note or Reviewer
 *   (`GET /api/revisions`) and allows previewing and restoring a snapshot
 *   (`POST /api/revisions`).
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import { listRevisions, restoreRevision } from '@/api/revisions.api'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { formatDate } from '@/lib/format'

/**
 * Modal displaying revision snapshots with side preview and restore.
 */
export function RevisionHistoryModal({ open, resourceType, resourceId, onClose, onRestored }) {
  const [revisions, setRevisions] = useState([])
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open || !resourceId) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    listRevisions(resourceType, resourceId, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return
        const items = Array.isArray(res?.revisions) ? res.revisions : []
        setRevisions(items)
        setSelected(items[0] || null)
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'Could not load revision history.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [open, resourceType, resourceId])

  async function handleRestore() {
    if (!selected) return
    if (!window.confirm('Restore this revision? Your current version will be saved as a new snapshot first.')) {
      return
    }
    setRestoring(true)
    setError(null)
    try {
      const restored = await restoreRevision(selected.id)
      onRestored?.(restored)
      onClose()
    } catch (err) {
      setError(err.message || 'Could not restore revision.')
    } finally {
      setRestoring(false)
    }
  }

  return (
    <Modal
      open={open}
      size="lg"
      title="Revision History"
      subtitle="Snapshots are saved automatically whenever you edit content."
      onClose={onClose}
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-surfaceMuted" />
        ) : revisions.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surfaceMuted/40 px-5 py-10 text-center">
            <History className="mx-auto mb-2 h-6 w-6 text-inkFaint" />
            <p className="text-[14px] font-medium text-ink">No saved revisions yet</p>
            <p className="mt-1 text-[13px] text-inkSoft">
              Previous versions appear here automatically after you update this document.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <div className="max-h-[50vh] space-y-1.5 overflow-y-auto pr-1">
              {revisions.map((rev) => (
                <button
                  key={rev.id}
                  type="button"
                  onClick={() => setSelected(rev)}
                  className={`w-full rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                    selected?.id === rev.id
                      ? 'border-action bg-accentSoft text-ink'
                      : 'border-line bg-surfaceMuted/50 text-inkSoft hover:text-ink'
                  }`}
                >
                  <p className="truncate text-[13px] font-semibold text-ink">
                    {rev.snapshot?.title || 'Untitled snapshot'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-inkFaint">
                    {formatDate(rev.createdAt)}
                  </p>
                </button>
              ))}
            </div>

            {selected && (
              <div className="flex flex-col rounded-2xl border border-line bg-paper/60 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                  <div>
                    <p className="text-[15px] font-semibold text-ink">
                      {selected.snapshot?.title}
                    </p>
                    <p className="text-[12px] text-inkFaint">
                      Saved {formatDate(selected.createdAt)}
                    </p>
                  </div>
                  <Button size="sm" onClick={handleRestore} loading={restoring}>
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore Snapshot
                  </Button>
                </div>
                <div className="max-h-[40vh] overflow-y-auto">
                  <MarkdownViewer content={selected.snapshot?.content || ''} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
