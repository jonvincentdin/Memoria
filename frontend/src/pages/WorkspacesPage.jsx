/**
 * ============================================================================
 * FILE: src/pages/WorkspacesPage.jsx
 * PURPOSE:
 *   Lists and creates temporary 3-day collaborative Shared Workspaces
 *   (`/workspaces`) backed by `/api/workspaces`.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData / useAuth : Lists active workspaces and detects ownership.
 *   - useNavigate / useState : Creates new 3-day rooms and navigates directly inside.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/workspaces      -> WorkspaceController.list()
 *   - POST   /api/workspaces      -> WorkspaceController.create()
 *   - DELETE /api/workspaces/{id} -> WorkspaceController.delete()
 * ============================================================================
 */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Clock, Plus, Trash2, Users } from 'lucide-react'
import { createWorkspace, deleteWorkspace, listWorkspaces } from '@/api/workspaces.api'
import { useAuth } from '@/context/AuthContext'
import { useAsyncData } from '@/hooks/useAsyncData'
import { SubNav, COLLABORATE_TABS } from '@/components/layout/SubNav'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

function formatTimeRemaining(expiresAt) {
  const diffMs = new Date(expiresAt).getTime() - Date.now()
  if (Number.isNaN(diffMs) || diffMs <= 0) return 'Expired'
  const hours = Math.floor(diffMs / 3_600_000)
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h left`
  }
  return `${Math.max(1, hours)}h left`
}

/**
 * Renders the Shared Workspaces index at `/workspaces`.
 */
export function WorkspacesPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsyncData(
    (signal) => listWorkspaces(signal),
    [],
  )

  const [modalOpen, setModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [actionError, setActionError] = useState(null)

  const workspaces = Array.isArray(data?.workspaces) ? data.workspaces : []

  async function handleCreate(event) {
    event.preventDefault()
    if (!title.trim()) return
    setActionError(null)
    setCreating(true)
    try {
      const res = await createWorkspace(title.trim())
      setTitle('')
      setModalOpen(false)
      if (res?.id) navigate(`/workspaces/${res.id}`)
      else reload()
    } catch (err) {
      setActionError(err.message || 'Could not create workspace.')
    } finally {
      setCreating(false)
    }
  }

  async function handleDelete(ws) {
    if (!window.confirm(`Delete "${ws.title}" for all collaborators?`)) return
    setActionError(null)
    try {
      await deleteWorkspace(ws.id)
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not delete workspace.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-inkSoft">Collaborate</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            Shared Workspaces
          </h1>
          <p className="mt-1 text-[15px] text-inkSoft">
            Three-day collaborative study rooms with live sync and versioned notes.
          </p>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New Workspace</span>
        </Button>
      </div>

      <SubNav items={COLLABORATE_TABS} />

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[...Array(2)].map((_, idx) => (
            <div key={idx} className="h-36 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No active workspaces"
          description="Create a 3-day shared workspace to draft group study notes with classmates."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Start a Workspace</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {workspaces.map((ws) => {
            const isOwner = ws.ownerId === user?.id
            return (
              <Card
                key={ws.id}
                interactive
                onClick={() => navigate(`/workspaces/${ws.id}`)}
                className="flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/workspaces/${ws.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[18px] font-semibold text-ink hover:text-action"
                    >
                      {ws.title}
                    </Link>
                    <Badge tone="green">
                      <Clock className="h-3 w-3" />
                      {formatTimeRemaining(ws.expiresAt)}
                    </Badge>
                  </div>
                  <p className="text-[13px] text-inkSoft">
                    {ws._count?.notes || 0} note{ws._count?.notes === 1 ? '' : 's'} ·{' '}
                    {ws._count?.members || 0} invited collaborator
                    {ws._count?.members === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-line pt-3">
                  <Badge tone="neutral">{isOwner ? 'Owner' : 'Collaborator'}</Badge>
                  {isOwner && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleDelete(ws)
                      }}
                      className="text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title="New Shared Workspace"
        subtitle="Workspaces stay active for 3 days and hold up to 20 collaborative notes."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {actionError && <ErrorBanner message={actionError} />}
          <Input
            id="ws-title"
            label="Workspace Title"
            placeholder="e.g. Finals Week Study Group"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating}>
              Create Workspace
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
