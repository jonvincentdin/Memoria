/**
 * ============================================================================
 * FILE: src/pages/NotesPage.jsx
 * PURPOSE:
 *   Manages the user's study notes at `/notes`.
 *   Supports Active/Archived toggling, debounced search, tag filtering,
 *   favorites, creating notes (manual MarkdownEditor or AI generator),
 *   importing files (.md, .txt, .pdf, .docx, .pptx), archiving, and deleting.
 *
 * REACT CONCEPTS USED:
 *   - useState       : Tracks tab (`showArchived`), search/tag filters, modal & AI state.
 *   - useMemo        : Filters notes client-side based on debounced search and tag.
 *   - useAsyncData   : Calls `GET /api/notes?archived={showArchived}` whenever tab toggles.
 *   - useDebounce    : Smoothly debounces search input by 200ms.
 *   - useWorkbenchMeta : Reads/toggles favorites and tag pills from `/api/workbench/*`.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/notes?archived={boolean}
 *   - POST   /api/notes
 *   - POST   /api/notes/import
 *   - POST   /api/notes/{id}/archive
 *   - POST   /api/notes/{id}/restore
 *   - DELETE /api/notes/{id}
 *   - POST   /api/ai/general (via AiNoteModal)
 * ============================================================================
 */

import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  FileText,
  Plus,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  archiveNote,
  createNote,
  deleteNote,
  importNoteFile,
  listNotes,
  restoreNote,
} from '@/api/notes.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useDebounce } from '@/hooks/useDebounce'
import { useWorkbenchMeta } from '@/hooks/useWorkbenchMeta'
import { SubNav, LIBRARY_TABS } from '@/components/layout/SubNav'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { MarkdownEditor } from '@/components/editor/MarkdownEditor'
import { FavoriteButton } from '@/components/library/FavoriteButton'
import { AiNoteModal } from '@/components/ai/AiNoteModal'
import { cn, excerpt, formatDate } from '@/lib/format'

/**
 * Renders the Notes library page at `/notes`.
 */
export function NotesPage() {
  const navigate = useNavigate()
  const [showArchived, setShowArchived] = useState(false)
  const [searchText, setSearchText] = useState('')
  const [selectedTag, setSelectedTag] = useState('')
  const debouncedSearch = useDebounce(searchText, 200)

  const [modalOpen, setModalOpen] = useState(false)
  const [aiModalOpen, setAiModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [actionError, setActionError] = useState(null)

  const fileInputRef = useRef(null)
  const { allTagNames, isFavorite, toggleFavorite, getTags } = useWorkbenchMeta()

  const { data: notes, loading, error, reload } = useAsyncData(
    (signal) => listNotes(showArchived, signal),
    [showArchived],
  )

  const filteredNotes = useMemo(() => {
    const list = notes ?? []
    const query = debouncedSearch.trim().toLowerCase()
    return list.filter((n) => {
      if (selectedTag && !getTags('NOTE', n.id).includes(selectedTag)) return false
      if (!query) return true
      return n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query)
    })
  }, [notes, debouncedSearch, selectedTag, getTags])

  async function handleCreateNote(event) {
    event.preventDefault()
    if (!content.trim()) {
      setActionError('Content cannot be empty.')
      return
    }
    setActionError(null)
    setSaving(true)

    try {
      await createNote({ title: title.trim(), content: content.trim() })
      setTitle('')
      setContent('')
      setModalOpen(false)
      setShowArchived(false)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save note.')
    } finally {
      setSaving(false)
    }
  }

  async function handleFileImport(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setActionError(null)
    setImporting(true)
    try {
      await importNoteFile(file)
      setShowArchived(false)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not import file.')
    } finally {
      setImporting(false)
    }
  }

  async function handleToggleArchive(id, currentlyArchived) {
    setActionError(null)
    try {
      if (currentlyArchived) {
        await restoreNote(id)
      } else {
        await archiveNote(id)
      }
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update note status.')
    }
  }

  async function handleDeleteNote(id) {
    if (!window.confirm('Delete this note permanently?')) return
    setActionError(null)
    try {
      await deleteNote(id)
      reload()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete note.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-inkSoft">Library</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-ink">
            Notes
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.txt,.pdf,.docx,.pptx"
            className="hidden"
            onChange={handleFileImport}
          />
          <Button
            variant="secondary"
            size="sm"
            loading={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            <span>Import File</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAiModalOpen(true)}>
            <Sparkles className="h-4 w-4 text-accentDark" />
            <span>Generate with AI</span>
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>New Note</span>
          </Button>
        </div>
      </div>

      <SubNav items={LIBRARY_TABS} />

      {/* Controls bar: segmented control + search */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-full bg-surfaceMuted p-1 self-start">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={cn(
                'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 active:scale-[0.96]',
                !showArchived ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
              )}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={cn(
                'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 active:scale-[0.96]',
                showArchived ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
              )}
            >
              Archived
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-inkFaint" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search notes…"
              className="h-10 w-full rounded-full bg-surface border border-line pl-10 pr-4 text-[14px] text-ink placeholder:text-inkFaint shadow-card focus:border-accentDark focus:outline-none focus:ring-4 focus:ring-accentDark/15"
            />
          </div>
        </div>

        {allTagNames.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-inkFaint mr-1">
              <Tag className="h-3.5 w-3.5" />
              Tags:
            </span>
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className={cn(
                'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                selectedTag === ''
                  ? 'bg-accentSoft text-ink'
                  : 'bg-surfaceMuted text-inkSoft hover:text-ink',
              )}
            >
              All
            </button>
            {allTagNames.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag((prev) => (prev === tag ? '' : tag))}
                className={cn(
                  'rounded-full px-3 py-1 text-[12px] font-medium transition-colors',
                  selectedTag === tag
                    ? 'bg-action text-actionForeground'
                    : 'bg-surfaceMuted text-inkSoft hover:text-ink',
                )}
              >
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {(error || actionError) && <ErrorBanner message={actionError || error} onRetry={reload} />}

      {/* Notes grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-3xl bg-surface/80 border border-line" />
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={showArchived ? 'No archived notes' : 'No notes yet'}
          description={
            searchText || selectedTag
              ? 'No notes match your current filter.'
              : showArchived
                ? 'Notes you archive will appear here.'
                : 'Capture your lecture notes, import a file, or draft one with AI.'
          }
          action={
            !showArchived && !searchText && !selectedTag ? (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>Create First Note</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredNotes.map((note) => {
            const tags = getTags('NOTE', note.id)
            return (
              <Card
                key={note.id}
                interactive
                padding="md"
                onClick={() => navigate(`/notes/${note.id}`)}
                className="flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/notes/${note.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[18px] font-semibold tracking-[-0.02em] text-ink hover:text-action transition-colors line-clamp-1"
                    >
                      {note.title}
                    </Link>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {note.sourceFilename && <Badge tone="blue">Imported</Badge>}
                      <FavoriteButton
                        active={isFavorite('NOTE', note.id)}
                        onClick={() => void toggleFavorite('NOTE', note.id)}
                      />
                    </div>
                  </div>
                  <p className="mt-2 text-[14px] leading-relaxed text-inkSoft line-clamp-3">
                    {excerpt(note.content, 160)}
                  </p>
                  {tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-full bg-surfaceMuted px-2.5 py-0.5 text-[11px] font-medium text-inkSoft"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-line">
                  <span className="text-[12px] text-inkFaint">{formatDate(note.createdAt)}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleToggleArchive(note.id, note.archived)
                      }}
                      title={note.archived ? 'Restore' : 'Archive'}
                    >
                      {note.archived ? (
                        <ArchiveRestore className="h-4 w-4" />
                      ) : (
                        <Archive className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleDeleteNote(note.id)
                      }}
                      title="Delete"
                      className="text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create Note Modal */}
      <Modal
        open={modalOpen}
        size="lg"
        title="New Note"
        subtitle="Write in Markdown or insert structured Memoria study blocks."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleCreateNote} className="space-y-4">
          <Input
            id="note-title"
            label="Title"
            placeholder="e.g. React Hooks & Lifecycle"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={150}
            required
          />
          <MarkdownEditor
            label="Content"
            value={content}
            onChange={setContent}
            minHeightClass="min-h-[220px]"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Note
            </Button>
          </div>
        </form>
      </Modal>

      <AiNoteModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onCreated={(created) => {
          reload()
          if (created?.id) navigate(`/notes/${created.id}`)
        }}
      />
    </div>
  )
}
