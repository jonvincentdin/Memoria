/**
 * ============================================================================
 * FILE: src/pages/BooksPage.jsx
 * PURPOSE:
 *   Lists, creates, and deletes Study Books (`/books`) stored in Spring's
 *   `workbench/shareCollection` with valid URL slugs compatible with `/api/share/books/*`.
 *
 * REACT CONCEPTS USED:
 *   - useAsyncData / useMemo : Loads `shareCollection` rows and filters by Book vs Notebook.
 *   - useNavigate / useState : Opens newly created Books directly in the chapter reader.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET/POST/DELETE /api/workbench/shareCollection -> WorkbenchController
 *   - DELETE          /api/share/books/{bookId}      -> SharingController.deleteBook()
 * ============================================================================
 */

import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BookMarked, Plus, Trash2 } from 'lucide-react'
import { createWorkbench, deleteWorkbench, listWorkbench } from '@/api/workbench.api'
import { deleteBookSharing } from '@/api/sharing.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { SubNav, COLLECTIONS_TABS } from '@/components/layout/SubNav'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { formatDate } from '@/lib/format'

export function generateSlug(title) {
  const base = String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  const suffix = Math.random().toString(36).slice(2, 8)
  const slug = `${base || 'book'}-${suffix}`
  return slug.length >= 6 ? slug : `memoria-${suffix}`
}

/**
 * Renders the Books collection page at `/books`.
 */
export function BooksPage({ kindFilter = 'BOOK' }) {
  const navigate = useNavigate()
  const isNotebook = kindFilter === 'NOTEBOOK'
  const { data: rows, loading, error, reload } = useAsyncData(
    (signal) => listWorkbench('shareCollection', signal),
    [],
  )

  const [modalOpen, setModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [actionError, setActionError] = useState(null)

  const collections = useMemo(() => {
    return (Array.isArray(rows) ? rows : []).filter((row) =>
      isNotebook ? row.kind === 'NOTEBOOK' : row.kind !== 'NOTEBOOK',
    )
  }, [rows, isNotebook])

  async function handleCreate(event) {
    event.preventDefault()
    if (!title.trim()) return
    setActionError(null)
    setSaving(true)
    try {
      const created = await createWorkbench('shareCollection', {
        kind: isNotebook ? 'NOTEBOOK' : 'BOOK',
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        description: description.trim() || null,
        slug: generateSlug(title.trim()),
        tocTitle: 'Contents',
        subjects: isNotebook ? [{ id: 'subj-1', title: 'General' }] : [],
        items: [],
      })
      setTitle('')
      setSubtitle('')
      setDescription('')
      setModalOpen(false)
      navigate(isNotebook ? `/notebooks/${created.id}` : `/books/${created.id}`)
    } catch (err) {
      setActionError(err.message || 'Could not create collection.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"? Your source notes and reviewers stay intact.`)) {
      return
    }
    setActionError(null)
    try {
      await deleteBookSharing(item.id).catch(() => {})
      await deleteWorkbench('shareCollection', item.id)
      reload()
    } catch (err) {
      setActionError(err.message || 'Could not delete.')
    }
  }

  const labelSingular = isNotebook ? 'Notebook' : 'Book'
  const labelPlural = isNotebook ? 'Notebooks' : 'Books'
  const basePath = isNotebook ? '/notebooks' : '/books'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-inkSoft">Collections</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            {labelPlural}
          </h1>
          <p className="mt-1 text-[15px] text-inkSoft">
            {isNotebook
              ? 'Organize notes, reviewers, and quizzes into subject-tabbed notebooks.'
              : 'Compile notes, study guides, and quizzes into shareable multi-chapter books.'}
          </p>
        </div>

        <Button size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>New {labelSingular}</span>
        </Button>
      </div>

      <SubNav items={COLLECTIONS_TABS} />

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[...Array(4)].map((_, idx) => (
            <div key={idx} className="h-40 animate-pulse rounded-3xl bg-surfaceMuted" />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <EmptyState
          icon={<BookMarked className="h-6 w-6" />}
          title={`No ${labelPlural.toLowerCase()} yet`}
          description={`Bundle your notes, reviewers, and quizzes into a single ${labelSingular.toLowerCase()} you can read and share.`}
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Create First {labelSingular}</span>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {collections.map((item) => (
            <Card
              key={item.id}
              interactive
              onClick={() => navigate(`${basePath}/${item.id}`)}
              className="flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`${basePath}/${item.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[18px] font-semibold text-ink hover:text-action"
                  >
                    {item.title}
                  </Link>
                  <Badge tone="neutral">{(item.items || []).length} chapters</Badge>
                </div>
                {item.subtitle && <p className="text-[13px] font-medium text-accentDark">{item.subtitle}</p>}
                {item.description && (
                  <p className="line-clamp-2 text-[14px] text-inkSoft">{item.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="text-[12px] text-inkFaint">{formatDate(item.updatedAt)}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleDelete(item)
                  }}
                  className="text-danger hover:bg-danger/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={`New ${labelSingular}`}
        subtitle={`Give your ${labelSingular.toLowerCase()} a title and optional description.`}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            id="book-title"
            label="Title"
            placeholder={isNotebook ? 'e.g. CSIT340 Midterm Notebook' : 'e.g. Distributed Systems Handbook'}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            required
          />
          <Input
            id="book-subtitle"
            label="Subtitle (optional)"
            placeholder="Course code or term"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            maxLength={120}
          />
          <TextArea
            id="book-description"
            label="Description (optional)"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Create {labelSingular}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
