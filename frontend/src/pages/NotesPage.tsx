/**
 * ============================================================================
 * FILE: src/pages/NotesPage.tsx
 * PURPOSE:
 *   Manages the user's study notes at `/notes`.
 *   Supports Active/Archived toggling, instant debounced search, creating new
 *   notes, importing document files (.md, .txt, .pdf, .docx), archiving, and deleting.
 *
 * REACT CONCEPTS USED:
 *   - useState       : Tracks tab (`archived`), search input, modal state, form inputs.
 *   - useMemo        : Filters notes client-side based on the debounced search query.
 *   - useAsyncData   : Calls `GET /api/notes?archived={archived}` whenever the tab changes.
 *   - useDebounce    : Smoothly debounces search input by 200ms.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET    /api/notes?archived={boolean}
 *   - POST   /api/notes
 *   - POST   /api/notes/import
 *   - POST   /api/notes/{id}/archive
 *   - POST   /api/notes/{id}/restore
 *   - DELETE /api/notes/{id}
 * ============================================================================
 */

import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Archive,
  ArchiveRestore,
  FileText,
  Plus,
  Search,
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
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { cn, excerpt, formatDate } from '@/lib/format'

/**
 * Renders the Notes library page at `/notes`.
 */
export function NotesPage() {
  const navigate = useNavigate()
  const [showArchived, setShowArchived] = useState(false)
  const [searchText, setSearchText] = useState('')
  const debouncedSearch = useDebounce(searchText, 200)

  // Modal & form state for creating a new note
  const [modalOpen, setModalOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [importing, setImporting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Fetch notes from Spring Boot whenever `showArchived` toggles
  const { data: notes, loading, error, reload } = useAsyncData(
    (signal) => listNotes(showArchived, signal),
    [showArchived],
  )

  // Filter fetched notes by title or content using the debounced search query
  const filteredNotes = useMemo(() => {
    const list = notes ?? []
    const query = debouncedSearch.trim().toLowerCase()
    if (!query) return list
    return list.filter(
      (n) => n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query),
    )
  }, [notes, debouncedSearch])

  /**
   * Creates a new note via `POST /api/notes` and refreshes the list.
   */
  async function handleCreateNote(event: FormEvent) {
    event.preventDefault()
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

  /**
   * Imports a selected file (.md, .txt, .pdf, .docx, .pptx) via `POST /api/notes/import`.
   */
  async function handleFileImport(event: ChangeEvent<HTMLInputElement>) {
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

  /**
   * Archives or restores a note and refreshes the current view.
   */
  async function handleToggleArchive(id: string, currentlyArchived: boolean) {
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

  /**
   * Permanently deletes a note via `DELETE /api/notes/{id}`.
   */
  async function handleDeleteNote(id: string) {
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
          <p className="text-[13px] font-medium text-[#515F53]">Library</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-[#22312B]">Notes</h1>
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
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            <span>New Note</span>
          </Button>
        </div>
      </div>

      {/* Controls bar: iOS segmented control + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full bg-[#EFF0E4] p-1 self-start">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={cn(
              'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 active:scale-[0.96]',
              !showArchived ? 'bg-[#FFFFF9] text-[#22312B] shadow-sm' : 'text-[#515F53] hover:text-[#22312B]',
            )}
          >
            Active
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={cn(
              'rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-200 active:scale-[0.96]',
              showArchived ? 'bg-[#FFFFF9] text-[#22312B] shadow-sm' : 'text-[#515F53] hover:text-[#22312B]',
            )}
          >
            Archived
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#636E5E]" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search notes…"
            className="h-10 w-full rounded-full bg-[#FFFFF9] border border-[#DDE0D2] pl-10 pr-4 text-[14px] text-[#22312B] placeholder:text-[#636E5E] shadow-card focus:border-[#2B4837] focus:outline-none focus:ring-4 focus:ring-[#2B4837]/15"
          />
        </div>
      </div>

      {(error || actionError) && <ErrorBanner message={actionError || error!} onRetry={reload} />}

      {/* Notes grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-40 animate-pulse rounded-3xl bg-[#FFFFF9]/80 border border-[#DDE0D2]" />
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={showArchived ? 'No archived notes' : 'No notes yet'}
          description={
            searchText
              ? 'No notes match your search.'
              : showArchived
                ? 'Notes you archive will appear here.'
                : 'Capture your lecture notes or import a file to get started.'
          }
          action={
            !showArchived && !searchText ? (
              <Button onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                <span>Create First Note</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredNotes.map((note) => (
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
                    className="text-[18px] font-semibold tracking-[-0.02em] text-[#22312B] hover:text-[#2B4837] transition-colors line-clamp-1"
                  >
                    {note.title}
                  </Link>
                  {note.sourceFilename && <Badge tone="blue">Imported</Badge>}
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-[#515F53] line-clamp-3">
                  {excerpt(note.content, 160)}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#DDE0D2]">
                <span className="text-[12px] text-[#636E5E]">{formatDate(note.createdAt)}</span>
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
                    className="text-[#A83730] hover:bg-[#A83730]/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Note Modal */}
      <Modal
        open={modalOpen}
        title="New Note"
        subtitle="Write or paste your lecture material."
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
          <TextArea
            id="note-content"
            label="Content"
            rows={7}
            placeholder="Write your notes here…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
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
    </div>
  )
}
