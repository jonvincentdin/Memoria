/**
 * ============================================================================
 * FILE: src/components/sharing/ShareDialog.jsx
 * PURPOSE:
 *   Unified sharing modal for an owned Note, Reviewer, or Quiz:
 *   - Invite specific Memoria users by exact email with VIEW or EDIT access
 *   - Revoke existing collaborator shares
 *   - Create, copy, or disable a view-only public link (`/s/:token`)
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { Check, Copy, Globe, Link2Off, Trash2, UserPlus } from 'lucide-react'
import {
  createPublicLink,
  deletePublicLink,
  getPublicLink,
  grantShare,
  listShares,
  revokeShare,
  searchUserByEmail,
} from '@/api/sharing.api'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { useToast } from '@/context/ToastContext'

function toClientPublicUrl(serverUrl) {
  if (!serverUrl) return null
  const match = /\/s\/([^/?#]+)/.exec(serverUrl)
  if (match && typeof window !== 'undefined') {
    return `${window.location.origin}/s/${match[1]}`
  }
  return serverUrl
}

/**
 * Renders the direct-share & public-link management dialog.
 */
export function ShareDialog({ open, resourceType, resourceId, title, onClose }) {
  const { showToast } = useToast()
  const [shares, setShares] = useState([])
  const [publicUrl, setPublicUrl] = useState(null)
  const [email, setEmail] = useState('')
  const [permission, setPermission] = useState('VIEW')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [linkLoading, setLinkLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [foundUser, setFoundUser] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!open || !resourceId) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    Promise.all([
      listShares(resourceType, resourceId, controller.signal),
      getPublicLink(resourceType, resourceId, controller.signal),
    ])
      .then(([shareRes, linkRes]) => {
        if (controller.signal.aborted) return
        setShares(Array.isArray(shareRes?.shares) ? shareRes.shares : [])
        setPublicUrl(toClientPublicUrl(linkRes?.url))
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'Could not load sharing settings.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [open, resourceType, resourceId])

  useEffect(() => {
    const trimmed = email.trim()
    if (!trimmed.includes('@') || !trimmed.includes('.')) {
      setFoundUser(null)
      return
    }
    const controller = new AbortController()
    const timer = setTimeout(() => {
      searchUserByEmail(trimmed, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setFoundUser(res?.users?.[0] || null)
          }
        })
        .catch(() => {})
    }, 250)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [email])

  async function handleGrant(event) {
    event.preventDefault()
    if (!email.trim()) return
    setError(null)
    setSubmitting(true)
    try {
      const res = await grantShare({
        resourceType,
        resourceId,
        granteeEmail: email.trim(),
        permission,
      })
      const created = res?.share
      if (created) {
        setShares((prev) => {
          const exists = prev.some((s) => s.id === created.id)
          return exists ? prev.map((s) => (s.id === created.id ? created : s)) : [...prev, created]
        })
      }
      setEmail('')
      setFoundUser(null)
      showToast('Access granted.', 'success')
    } catch (err) {
      setError(err.message || 'Could not share with that user.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRevoke(shareId) {
    setError(null)
    try {
      await revokeShare({ resourceType, resourceId, shareId })
      setShares((prev) => prev.filter((s) => s.id !== shareId))
      showToast('Access revoked.', 'info')
    } catch (err) {
      setError(err.message || 'Could not revoke access.')
    }
  }

  async function handleEnablePublicLink() {
    setError(null)
    setLinkLoading(true)
    try {
      const res = await createPublicLink({ resourceType, resourceId })
      setPublicUrl(toClientPublicUrl(res?.url))
      showToast('Public view-only link created.', 'success')
    } catch (err) {
      setError(err.message || 'Could not create public link.')
    } finally {
      setLinkLoading(false)
    }
  }

  async function handleDisablePublicLink() {
    setError(null)
    setLinkLoading(true)
    try {
      await deletePublicLink({ resourceType, resourceId })
      setPublicUrl(null)
      showToast('Public link disabled.', 'info')
    } catch (err) {
      setError(err.message || 'Could not disable public link.')
    } finally {
      setLinkLoading(false)
    }
  }

  function copyLink() {
    if (!publicUrl || typeof navigator === 'undefined' || !navigator.clipboard) return
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true)
      showToast('Link copied to clipboard.', 'success')
      setTimeout(() => setCopied(false), 1800)
    }).catch(() => {})
  }

  return (
    <Modal
      open={open}
      title="Share Item"
      subtitle={`Manage collaborators and public link for "${title || 'this item'}".`}
      onClose={onClose}
    >
      <div className="space-y-6">
        {error && <ErrorBanner message={error} />}

        {/* Public view-only link */}
        <section className="rounded-2xl border border-line bg-surfaceMuted/50 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-action" />
              <p className="text-[14px] font-semibold text-ink">Public view-only link</p>
            </div>
            {publicUrl ? (
              <Button variant="danger" size="sm" onClick={handleDisablePublicLink} loading={linkLoading}>
                <Link2Off className="h-3.5 w-3.5" />
                Disable
              </Button>
            ) : (
              <Button size="sm" onClick={handleEnablePublicLink} loading={linkLoading}>
                Create Link
              </Button>
            )}
          </div>

          {publicUrl ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={publicUrl}
                aria-label="Public share link"
                className="h-9 flex-1 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink focus:outline-none"
              />
              <Button variant="secondary" size="sm" onClick={copyLink}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
          ) : (
            <p className="text-[13px] text-inkSoft">
              Anyone with the link can read this item without signing in.
            </p>
          )}
        </section>

        {/* Direct invite by email */}
        <section className="space-y-3">
          <p className="text-[14px] font-semibold text-ink">Invite by email</p>
          <form onSubmit={handleGrant} className="space-y-2.5">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1">
                <Input
                  id="share-email"
                  type="email"
                  placeholder="classmate@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <select
                aria-label="Permission level"
                value={permission}
                onChange={(e) => setPermission(e.target.value)}
                className="h-11 rounded-2xl border border-line bg-surfaceMuted/70 px-3 text-[14px] text-ink focus:border-accentDark focus:outline-none"
              >
                <option value="VIEW">Can view</option>
                <option value="EDIT">Can edit</option>
              </select>
              <Button type="submit" loading={submitting}>
                <UserPlus className="h-4 w-4" />
                Share
              </Button>
            </div>
            {foundUser && (
              <p className="text-[12px] text-success">
                Account found: {foundUser.name} ({foundUser.email})
              </p>
            )}
          </form>
        </section>

        {/* Collaborators list */}
        <section className="space-y-2">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-inkFaint">
            People with access ({shares.length})
          </p>
          {loading ? (
            <div className="h-16 animate-pulse rounded-2xl bg-surfaceMuted" />
          ) : shares.length === 0 ? (
            <p className="text-[13px] text-inkSoft">Only you can access this item right now.</p>
          ) : (
            <div className="space-y-2">
              {shares.map((share) => (
                <div
                  key={share.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-medium text-ink">
                      {share.user?.name || 'Memoria User'}
                    </p>
                    <p className="truncate text-[12px] text-inkSoft">{share.user?.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={share.permission === 'EDIT' ? 'green' : 'neutral'}>
                      {share.permission}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => void handleRevoke(share.id)}
                      aria-label={`Revoke access for ${share.user?.email}`}
                      className="rounded-full p-1.5 text-inkFaint hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Modal>
  )
}
