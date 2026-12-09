/**
 * ============================================================================
 * FILE: src/pages/PublicBookPage.jsx
 * PURPOSE:
 *   Public Book/Notebook reader (`/c/:slug`) supporting password-protected unlock
 *   (`POST /api/public/books/{slug}/unlock`) and chapter navigation.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useAsyncData : Loads public Book or `passwordRequired` gate by `:slug`.
 *   - useState / useMemo       : Handles password unlock form and chapter switching.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/public/books/{slug}        -> SharingController.publicBook()
 *   - POST /api/public/books/{slug}/unlock -> SharingController.unlock()
 * ============================================================================
 */

import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, FileText, HelpCircle, Lock } from 'lucide-react'
import { getPublicBook, unlockPublicBook } from '@/api/sharing.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useTheme } from '@/context/ThemeContext'
import { Brand } from '@/components/ui/Brand'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { ReadingToolsBar } from '@/components/reading/ReadingToolsBar'
import { cn } from '@/lib/format'

/**
 * Renders a published Book or Notebook at `/c/:slug`.
 */
export function PublicBookPage() {
  const { slug } = useParams()
  const { tableView, setTableView } = useTheme()
  const { data: book, loading, error, reload } = useAsyncData(
    (signal) => getPublicBook(slug, signal),
    [slug],
  )

  const [password, setPassword] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const [unlockError, setUnlockError] = useState(null)
  const [activeItemId, setActiveItemId] = useState(null)

  const chapters = useMemo(() => {
    if (!book || book.passwordRequired) return []
    const resourceMap = new Map()
    for (const n of book.notes || []) resourceMap.set(`NOTE:${n.id}`, { ...n, resourceType: 'NOTE' })
    for (const r of book.reviewers || [])
      resourceMap.set(`REVIEWER:${r.id}`, { ...r, resourceType: 'REVIEWER' })
    for (const q of book.quizzes || []) resourceMap.set(`QUIZ:${q.id}`, { ...q, resourceType: 'QUIZ' })

    return (book.items || [])
      .map((item) => {
        const res = resourceMap.get(`${item.resourceType}:${item.resourceId}`)
        return res ? { ...item, resource: res } : null
      })
      .filter(Boolean)
  }, [book])

  useEffect(() => {
    if (chapters.length > 0 && (!activeItemId || !chapters.some((c) => c.id === activeItemId))) {
      setActiveItemId(chapters[0].id)
    }
  }, [chapters, activeItemId])

  async function handleUnlock(event) {
    event.preventDefault()
    setUnlockError(null)
    setUnlocking(true)
    try {
      await unlockPublicBook(slug, password)
      setPassword('')
      reload()
    } catch (err) {
      setUnlockError(err.message || 'Incorrect password.')
    } finally {
      setUnlocking(false)
    }
  }

  const activeChapter = chapters.find((c) => c.id === activeItemId) || null

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />
          <Link
            to="/register"
            className="rounded-full bg-action px-4 py-2 text-[13px] font-medium text-actionForeground"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl bg-surfaceMuted" />
        ) : error || !book ? (
          <ErrorBanner message={error || 'This Book is unavailable.'} onRetry={reload} />
        ) : book.passwordRequired ? (
          <Card padding="lg" className="mx-auto max-w-md space-y-5">
            <div className="flex items-center gap-2.5 text-action">
              <Lock className="h-5 w-5" />
              <h1 className="font-display text-[26px] text-ink">{book.title}</h1>
            </div>
            <p className="text-[14px] text-inkSoft">
              This Book is password protected. Enter the password shared with you to read it.
            </p>
            {unlockError && <ErrorBanner message={unlockError} />}
            <form onSubmit={handleUnlock} className="space-y-4">
              <Input
                id="unlock-password"
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button type="submit" loading={unlocking} className="w-full">
                Unlock Book
              </Button>
            </form>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            <Card padding="sm" className="h-fit space-y-3">
              <div className="border-b border-line pb-3">
                <Badge tone="neutral">{book.kind}</Badge>
                <h1 className="mt-2 font-display text-[22px] text-ink">{book.title}</h1>
                <p className="text-[12px] text-inkSoft">By {book.ownerName}</p>
              </div>
              <ul className="space-y-1">
                {chapters.map((ch, idx) => {
                  const Icon =
                    ch.resourceType === 'REVIEWER'
                      ? BookOpen
                      : ch.resourceType === 'QUIZ'
                        ? HelpCircle
                        : FileText
                  return (
                    <li key={ch.id}>
                      <button
                        type="button"
                        onClick={() => setActiveItemId(ch.id)}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors',
                          activeChapter?.id === ch.id
                            ? 'bg-accentSoft text-ink'
                            : 'text-inkSoft hover:bg-surfaceMuted hover:text-ink',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0 text-action" />
                        <span className="truncate">
                          {idx + 1}. {ch.resource.title}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </Card>

            <div className="space-y-4">
              {!activeChapter ? (
                <Card padding="lg">
                  <p className="text-[14px] text-inkSoft">This Book has no chapters yet.</p>
                </Card>
              ) : activeChapter.resourceType === 'QUIZ' ? (
                <Card padding="lg" className="space-y-4">
                  <h2 className="font-display text-[28px] text-ink">
                    {activeChapter.resource.title}
                  </h2>
                  {(activeChapter.resource.questions || []).map((q, idx) => (
                    <div key={idx} className="rounded-2xl border border-line bg-surfaceMuted/40 p-4">
                      <p className="font-medium text-ink">
                        {idx + 1}. {q.text}
                      </p>
                    </div>
                  ))}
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
                    <h2 className="mb-6 border-b border-line pb-5 font-display text-[30px] text-ink">
                      {activeChapter.resource.title}
                    </h2>
                    <MarkdownViewer
                      content={activeChapter.resource.content || ''}
                      tableView={tableView}
                    />
                  </Card>
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
