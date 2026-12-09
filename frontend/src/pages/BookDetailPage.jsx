/**
 * ============================================================================
 * FILE: src/pages/BookDetailPage.jsx
 * PURPOSE:
 *   Interactive multi-chapter reader & compiler for a Book (`/books/:id`) or
 *   Notebook (`/notebooks/:id`), with chapter add/remove/reorder, subject tabs
 *   for Notebooks, ReadingToolsBar, and full Book publishing/member sharing
 *   (`/api/share/books/{bookId}` -> `/c/:slug`).
 *
 * REACT CONCEPTS USED:
 *   - useParams / useAsyncData : Loads Book collection + owned Notes/Reviewers/Quizzes.
 *   - useMemo / useEffect      : Resolves chapter references and keeps active selection valid.
 *   - useState                 : Manages chapter picker modal and Book publishing modal.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET/PUT /api/workbench/shareCollection/{id}
 *   - GET     /api/notes, /api/reviewers, /api/quizzes
 *   - GET/PATCH /api/share/books/{bookId}
 *   - POST/DELETE /api/share/books/{bookId}/members
 * ============================================================================
 */

import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  FileText,
  Globe,
  HelpCircle,
  Lock,
  Plus,
  Share2,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { listNotes } from '@/api/notes.api'
import { listReviewers } from '@/api/reviewers.api'
import { listQuizzes } from '@/api/quizzes.api'
import { listWorkbench, updateWorkbench } from '@/api/workbench.api'
import {
  addBookMember,
  getBookSharing,
  removeBookMember,
  updateBookSharing,
} from '@/api/sharing.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useTheme } from '@/context/ThemeContext'
import { useToast } from '@/context/ToastContext'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { ReadingToolsBar } from '@/components/reading/ReadingToolsBar'
import { cn } from '@/lib/format'

async function fetchBookBundle(signal) {
  const [collections, notes, reviewers, quizzes] = await Promise.all([
    listWorkbench('shareCollection', signal),
    listNotes(false, signal),
    listReviewers(signal),
    listQuizzes(signal),
  ])
  return { collections, notes, reviewers, quizzes }
}

/**
 * Renders the Book / Notebook reader, chapter compiler, and publishing dialog.
 */
export function BookDetailPage({ isNotebook = false }) {
  const { id } = useParams()
  const { tableView, setTableView } = useTheme()
  const { showToast } = useToast()
  const { data, loading, error, reload } = useAsyncData(fetchBookBundle, [])

  const collection = useMemo(
    () => (data?.collections || []).find((c) => c.id === id) || null,
    [data, id],
  )

  const [activeItemId, setActiveItemId] = useState(null)
  const [activeSubjectId, setActiveSubjectId] = useState('ALL')
  const [newSubjectName, setNewSubjectName] = useState('')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [savingItems, setSavingItems] = useState(false)

  // Book publishing state
  const [shareState, setShareState] = useState(null)
  const [shareLoading, setShareLoading] = useState(false)
  const [shareError, setShareError] = useState(null)
  const [bookPassword, setBookPassword] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [memberEmail, setMemberEmail] = useState('')
  const [copiedUrl, setCopiedUrl] = useState(false)

  const resourceMap = useMemo(() => {
    const map = new Map()
    for (const n of data?.notes || []) map.set(`NOTE:${n.id}`, { ...n, resourceType: 'NOTE' })
    for (const r of data?.reviewers || [])
      map.set(`REVIEWER:${r.id}`, { ...r, resourceType: 'REVIEWER' })
    for (const q of data?.quizzes || []) map.set(`QUIZ:${q.id}`, { ...q, resourceType: 'QUIZ' })
    return map
  }, [data])

  const chapters = useMemo(() => {
    if (!collection) return []
    return (collection.items || [])
      .map((item) => {
        const res = resourceMap.get(`${item.resourceType}:${item.resourceId}`)
        return res ? { ...item, resource: res } : null
      })
      .filter(Boolean)
  }, [collection, resourceMap])

  const visibleChapters = useMemo(() => {
    if (!isNotebook || activeSubjectId === 'ALL') return chapters
    return chapters.filter((ch) => ch.subjectId === activeSubjectId)
  }, [chapters, isNotebook, activeSubjectId])

  useEffect(() => {
    if (!visibleChapters.length) {
      setActiveItemId(null)
      return
    }
    if (!activeItemId || !visibleChapters.some((c) => c.id === activeItemId)) {
      setActiveItemId(visibleChapters[0].id)
    }
  }, [visibleChapters, activeItemId])

  const activeChapter = visibleChapters.find((c) => c.id === activeItemId) || null

  async function persistCollection(patch) {
    if (!collection) return
    setSavingItems(true)
    try {
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = collection
      await updateWorkbench('shareCollection', collection.id, { ...rest, ...patch })
      reload()
    } finally {
      setSavingItems(false)
    }
  }

  async function handleAddResource(resourceType, resourceId) {
    if (!collection) return
    const already = (collection.items || []).some(
      (i) => i.resourceType === resourceType && i.resourceId === resourceId,
    )
    if (already) return
    const nextItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      resourceType,
      resourceId,
      subjectId:
        isNotebook && activeSubjectId !== 'ALL'
          ? activeSubjectId
          : collection.subjects?.[0]?.id || null,
    }
    await persistCollection({ items: [...(collection.items || []), nextItem] })
    setActiveItemId(nextItem.id)
    showToast('Added chapter.', 'success')
  }

  async function handleRemoveChapter(itemId) {
    if (!collection) return
    await persistCollection({
      items: (collection.items || []).filter((i) => i.id !== itemId),
    })
  }

  async function handleAddSubject(event) {
    event.preventDefault()
    if (!newSubjectName.trim() || !collection) return
    const subj = { id: `subj-${Date.now()}`, title: newSubjectName.trim() }
    await persistCollection({ subjects: [...(collection.subjects || []), subj] })
    setNewSubjectName('')
    setActiveSubjectId(subj.id)
  }

  async function openShareModal() {
    if (!collection) return
    setShareModalOpen(true)
    setShareLoading(true)
    setShareError(null)
    try {
      const state = await getBookSharing(collection.id)
      setShareState(state)
    } catch (err) {
      setShareError(err.message || 'Could not load sharing settings.')
    } finally {
      setShareLoading(false)
    }
  }

  async function handleUpdateShare(changes) {
    if (!collection) return
    setShareError(null)
    setShareLoading(true)
    try {
      const updated = await updateBookSharing(collection.id, changes)
      setShareState(updated)
      showToast('Book sharing updated.', 'success')
    } catch (err) {
      setShareError(err.message || 'Could not update Book sharing.')
    } finally {
      setShareLoading(false)
    }
  }

  async function handleInviteMember(event) {
    event.preventDefault()
    if (!collection || !memberEmail.trim()) return
    setShareError(null)
    setShareLoading(true)
    try {
      const res = await addBookMember(collection.id, {
        email: memberEmail.trim(),
        permission: 'VIEW',
        allowExport: false,
      })
      if (res?.member) {
        setShareState((prev) => ({
          ...prev,
          members: [...(prev?.members || []).filter((m) => m.id !== res.member.id), res.member],
        }))
      }
      setMemberEmail('')
      showToast('Member added.', 'success')
    } catch (err) {
      setShareError(err.message || 'Could not invite member.')
    } finally {
      setShareLoading(false)
    }
  }

  async function handleRemoveMember(memberId) {
    if (!collection) return
    setShareError(null)
    try {
      await removeBookMember(collection.id, memberId)
      setShareState((prev) => ({
        ...prev,
        members: (prev?.members || []).filter((m) => m.id !== memberId),
      }))
    } catch (err) {
      setShareError(err.message || 'Could not remove member.')
    }
  }

  const publicUrl =
    collection?.slug && typeof window !== 'undefined'
      ? `${window.location.origin}/c/${collection.slug}`
      : ''

  if (loading) {
    return <div className="h-72 animate-pulse rounded-3xl bg-surfaceMuted" />
  }

  if (error || !collection) {
    return (
      <div className="space-y-4">
        <Link
          to={isNotebook ? '/notebooks' : '/books'}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Link>
        <ErrorBanner message={error || 'Collection not found.'} onRetry={reload} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={isNotebook ? '/notebooks' : '/books'}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {isNotebook ? 'Notebooks' : 'Books'}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setAddModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>Add Chapters</span>
          </Button>
          <Button size="sm" onClick={() => void openShareModal()}>
            <Share2 className="h-3.5 w-3.5" />
            <span>Publish & Share</span>
          </Button>
        </div>
      </div>

      {/* Notebook Subject Tabs */}
      {isNotebook && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface p-3">
          <button
            type="button"
            onClick={() => setActiveSubjectId('ALL')}
            className={cn(
              'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
              activeSubjectId === 'ALL'
                ? 'bg-action text-actionForeground'
                : 'bg-surfaceMuted text-inkSoft hover:text-ink',
            )}
          >
            All Subjects
          </button>
          {(collection.subjects || []).map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setActiveSubjectId(subj.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
                activeSubjectId === subj.id
                  ? 'bg-action text-actionForeground'
                  : 'bg-surfaceMuted text-inkSoft hover:text-ink',
              )}
            >
              {subj.title}
            </button>
          ))}
          <form onSubmit={handleAddSubject} className="ml-auto flex items-center gap-1.5">
            <input
              type="text"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="New subject…"
              className="h-8 w-36 rounded-full border border-line bg-surfaceMuted/60 px-3 text-[12px] text-ink focus:border-accentDark focus:outline-none"
            />
            <Button type="submit" variant="secondary" size="sm" loading={savingItems}>
              Add
            </Button>
          </form>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Chapter Sidebar */}
        <Card padding="sm" className="h-fit space-y-3">
          <div className="border-b border-line pb-3">
            <h1 className="font-display text-[22px] leading-snug text-ink">{collection.title}</h1>
            {collection.subtitle && (
              <p className="text-[12px] font-medium text-accentDark">{collection.subtitle}</p>
            )}
          </div>

          {visibleChapters.length === 0 ? (
            <p className="py-4 text-[13px] text-inkSoft">
              No chapters yet. Click &ldquo;Add Chapters&rdquo; to compile notes, reviewers, or quizzes.
            </p>
          ) : (
            <ul className="space-y-1">
              {visibleChapters.map((ch, idx) => {
                const Icon =
                  ch.resourceType === 'REVIEWER'
                    ? BookOpen
                    : ch.resourceType === 'QUIZ'
                      ? HelpCircle
                      : FileText
                const selected = activeChapter?.id === ch.id
                return (
                  <li key={ch.id} className="group flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveItemId(ch.id)}
                      className={cn(
                        'flex flex-1 min-w-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors',
                        selected
                          ? 'bg-accentSoft text-ink'
                          : 'text-inkSoft hover:bg-surfaceMuted hover:text-ink',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-action" />
                      <span className="truncate">
                        {idx + 1}. {ch.resource.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveChapter(ch.id)}
                      aria-label="Remove chapter"
                      className="rounded-lg p-1.5 text-inkFaint opacity-0 transition-opacity hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* Active Chapter Content */}
        <div className="space-y-4">
          {!activeChapter ? (
            <Card padding="lg" className="text-center py-16">
              <p className="text-[15px] text-inkSoft">Select or add a chapter to start reading.</p>
            </Card>
          ) : activeChapter.resourceType === 'QUIZ' ? (
            <Card padding="lg" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <div>
                  <Badge tone="orange">Quiz Chapter</Badge>
                  <h2 className="mt-2 font-display text-[28px] text-ink">
                    {activeChapter.resource.title}
                  </h2>
                </div>
                <Link
                  to={`/quizzes/${activeChapter.resource.id}/take`}
                  className="rounded-full bg-action px-5 py-2.5 text-[14px] font-medium text-actionForeground"
                >
                  Take Quiz
                </Link>
              </div>
              <p className="text-[14px] text-inkSoft">
                Contains {(activeChapter.resource.questions || []).length} questions.
              </p>
            </Card>
          ) : (
            <>
              <ReadingToolsBar
                title={activeChapter.resource.title}
                content={activeChapter.resource.content || ''}
                tableView={tableView}
                onToggleTableView={setTableView}
              />
              <Card padding="lg" className="sm:p-10">
                <div className="mb-6 border-b border-line pb-5">
                  <Badge tone={activeChapter.resourceType === 'REVIEWER' ? 'green' : 'blue'}>
                    {activeChapter.resourceType}
                  </Badge>
                  <h2 className="mt-2 font-display text-[30px] text-ink">
                    {activeChapter.resource.title}
                  </h2>
                </div>
                <MarkdownViewer
                  content={activeChapter.resource.content || ''}
                  tableView={tableView}
                />
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Add Chapters Modal */}
      <Modal
        open={addModalOpen}
        size="lg"
        title="Add Chapters"
        subtitle="Pick notes, reviewers, or quizzes from your library."
        onClose={() => setAddModalOpen(false)}
      >
        <div className="max-h-[60vh] space-y-5 overflow-y-auto pr-1">
          {[
            { label: 'Notes', type: 'NOTE', list: data?.notes || [] },
            { label: 'Reviewers', type: 'REVIEWER', list: data?.reviewers || [] },
            { label: 'Quizzes', type: 'QUIZ', list: data?.quizzes || [] },
          ].map((group) => (
            <div key={group.type} className="space-y-2">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-inkFaint">
                {group.label}
              </p>
              {group.list.length === 0 ? (
                <p className="text-[13px] text-inkSoft">No {group.label.toLowerCase()} found.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {group.list.map((entry) => {
                    const added = (collection.items || []).some(
                      (i) => i.resourceType === group.type && i.resourceId === entry.id,
                    )
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        disabled={added || savingItems}
                        onClick={() => void handleAddResource(group.type, entry.id)}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surfaceMuted/50 px-3.5 py-2.5 text-left text-[13px] font-medium text-ink transition-colors hover:bg-accentSoft disabled:opacity-50"
                      >
                        <span className="truncate">{entry.title}</span>
                        <span className="shrink-0 text-[11px] text-action">
                          {added ? 'Added' : '+ Add'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </Modal>

      {/* Publish & Share Book Modal */}
      <Modal
        open={shareModalOpen}
        size="lg"
        title="Publish & Share Book"
        subtitle="Publish a public reader link (with optional password & expiry) or invite viewers."
        onClose={() => setShareModalOpen(false)}
      >
        <div className="space-y-5">
          {shareError && <ErrorBanner message={shareError} />}

          {shareLoading && !shareState ? (
            <div className="h-32 animate-pulse rounded-2xl bg-surfaceMuted" />
          ) : (
            <>
              <section className="rounded-2xl border border-line bg-surfaceMuted/50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-action" />
                    <span className="text-[14px] font-semibold text-ink">Public Book Link</span>
                  </div>
                  <Button
                    size="sm"
                    variant={shareState?.isPublished ? 'secondary' : 'primary'}
                    loading={shareLoading}
                    onClick={() =>
                      void handleUpdateShare({ isPublished: !shareState?.isPublished })
                    }
                  >
                    {shareState?.isPublished ? 'Unpublish' : 'Publish Link'}
                  </Button>
                </div>

                {shareState?.isPublished && publicUrl && (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={publicUrl}
                      className="h-9 flex-1 rounded-xl border border-line bg-surface px-3 text-[13px] text-ink"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        navigator.clipboard?.writeText(publicUrl)
                        setCopiedUrl(true)
                        setTimeout(() => setCopiedUrl(false), 1600)
                      }}
                    >
                      {copiedUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedUrl ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                )}

                <div className="grid gap-3 sm:grid-cols-2 pt-2">
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input
                        id="book-pass"
                        label={
                          shareState?.passwordProtected
                            ? 'Password protected (enter to replace)'
                            : 'Optional password (4+ chars)'
                        }
                        type="password"
                        value={bookPassword}
                        onChange={(e) => setBookPassword(e.target.value)}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        void handleUpdateShare({ password: bookPassword })
                        setBookPassword('')
                      }}
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {bookPassword ? 'Set' : 'Clear'}
                    </Button>
                  </div>

                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Input
                        id="book-expires"
                        label="Optional expiry"
                        type="datetime-local"
                        value={expiresAt}
                        onChange={(e) => setExpiresAt(e.target.value)}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        void handleUpdateShare({
                          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
                        })
                      }
                    >
                      Save
                    </Button>
                  </div>
                </div>
              </section>

              <section className="space-y-3">
                <p className="text-[14px] font-semibold text-ink">Invite Viewers</p>
                <form onSubmit={handleInviteMember} className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      id="book-member-email"
                      type="email"
                      placeholder="classmate@example.com"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" loading={shareLoading}>
                    <UserPlus className="h-4 w-4" />
                    Invite
                  </Button>
                </form>

                {(shareState?.members || []).length > 0 && (
                  <div className="space-y-2">
                    {shareState.members.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-2xl border border-line bg-surface px-3.5 py-2"
                      >
                        <div>
                          <p className="text-[14px] font-medium text-ink">{m.user?.name}</p>
                          <p className="text-[12px] text-inkSoft">{m.user?.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveMember(m.id)}
                          className="rounded-full p-1.5 text-inkFaint hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </Modal>
    </div>
  )
}
