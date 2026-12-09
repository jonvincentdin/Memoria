/**
 * ============================================================================
 * FILE: src/pages/DashboardPage.tsx
 * PURPOSE:
 *   Live study overview at `/dashboard`. Displays real-time counts and recent
 *   activity pulled directly from the Spring Boot backend & PostgreSQL database.
 *
 * REACT CONCEPTS USED:
 *   - useAuth() (useContext)   : Displays the signed-in student's name.
 *   - useAsyncData (custom)    : Runs 5 parallel REST calls via `Promise.all`
 *                                on mount and provides loading/error/reload states.
 *   - Link (react-router-dom)  : Navigates to Notes, Reviewers, Quizzes, Flashcards.
 *
 * BACKEND ENDPOINTS CALLED (all in parallel on mount):
 *   1. GET /api/notes?archived=false  -> NoteController.list()
 *   2. GET /api/reviewers             -> ReviewerController.list()
 *   3. GET /api/quizzes               -> QuizController.list()
 *   4. GET /api/attempts              -> QuizAttemptController.list()
 *   5. GET /api/flashcards/progress   -> FlashcardController.progress()
 * ============================================================================
 */

import { useRef, useState, type ChangeEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  RefreshCw,
  Upload,
} from 'lucide-react'
import { importNoteFile, listNotes } from '@/api/notes.api'
import { listReviewers } from '@/api/reviewers.api'
import { listAttempts, listQuizzes } from '@/api/quizzes.api'
import { getFlashcardProgress } from '@/api/flashcards.api'
import { useAuth } from '@/context/AuthContext'
import { useAsyncData } from '@/hooks/useAsyncData'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { formatDate } from '@/lib/format'

/**
 * Fetches all live dashboard metrics in a single parallel batch.
 */
async function fetchDashboardSnapshot(signal: AbortSignal) {
  const [notes, reviewers, quizzes, attempts, progress] = await Promise.all([
    listNotes(false, signal),
    listReviewers(signal),
    listQuizzes(signal),
    listAttempts(signal),
    getFlashcardProgress(signal),
  ])
  return { notes, reviewers, quizzes, attempts, progress }
}

/**
 * Renders the main Dashboard page at `/dashboard`.
 */
export function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useAsyncData(fetchDashboardSnapshot, [])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState<string | null>(null)

  const firstName = (user?.name || 'Student').split(' ')[0]

  /**
   * Uploads a study document (.md, .txt, .pdf, .docx, .pptx) via `POST /api/notes/import`
   * and navigates directly to the newly imported note.
   */
  async function handleFileImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setImportError(null)
    setImporting(true)
    try {
      const imported = await importNoteFile(file)
      navigate(`/notes/${imported.id}`)
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Could not import file.')
    } finally {
      setImporting(false)
    }
  }

  const stats = [
    {
      label: 'Notes',
      value: data?.notes.length ?? 0,
      sub: 'Active documents',
      to: '/notes',
      icon: FileText,
      color: 'bg-[#E8EEF1] text-[#4A5D74]',
    },
    {
      label: 'Reviewers',
      value: data?.reviewers.length ?? 0,
      sub: 'Study guides',
      to: '/reviewers',
      icon: BookOpen,
      color: 'bg-[#E9EFD0] text-[#286B44]',
    },
    {
      label: 'Quizzes',
      value: data?.quizzes.length ?? 0,
      sub: `${data?.attempts.length ?? 0} attempts`,
      to: '/quizzes',
      icon: HelpCircle,
      color: 'bg-[#F2EADA] text-[#8B581A]',
    },
    {
      label: 'Due Cards',
      value: data?.progress.dueCards ?? 0,
      sub: `${data?.progress.masteredCards ?? 0} mastered`,
      to: '/flashcards',
      icon: Layers,
      color: 'bg-[#E6EEDD] text-[#3E694F]',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Greeting header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#515F53]">Overview</p>
          <h1 className="mt-1 font-display text-[34px] font-normal tracking-[-0.03em] text-[#22312B]">
            Welcome back, {firstName}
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
            size="sm"
            loading={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import File</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={reload} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {(error || importError) && <ErrorBanner message={importError || error!} onRetry={reload} />}

      {/* Live summary cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map(({ label, value, sub, to, icon: Icon, color }) => (
          <Link key={label} to={to} className="block">
            <Card interactive padding="md" className="h-full">
              <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-[32px] font-semibold leading-none tracking-[-0.03em] text-[#22312B]">
                {loading ? '—' : value}
              </p>
              <p className="mt-2 text-[14px] font-medium text-[#22312B]">{label}</p>
              <p className="text-[12px] text-[#515F53]">{sub}</p>
            </Card>
          </Link>
        ))}
      </section>

      {/* Two-column recent activity */}
      <section className="grid gap-6 md:grid-cols-2">
        {/* Recent Notes */}
        <Card padding="md">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#22312B]">Recent Notes</h2>
            <Link
              to="/notes"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2B4837] hover:underline"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#DDE0D2]">
            {loading ? (
              <p className="py-6 text-[14px] text-[#515F53]">Loading notes…</p>
            ) : !data?.notes.length ? (
              <p className="py-6 text-[14px] text-[#515F53]">
                No notes yet. Create your first note to start building study guides.
              </p>
            ) : (
              data.notes.slice(0, 4).map((note) => (
                <Link
                  key={note.id}
                  to={`/notes/${note.id}`}
                  className="flex items-center justify-between gap-3 py-3.5 group"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-[#22312B] group-hover:text-[#496327] transition-colors">
                      {note.title}
                    </p>
                    <p className="text-[12px] text-[#636E5E]">{formatDate(note.createdAt)}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#636E5E] group-hover:text-[#496327] transition-colors" />
                </Link>
              ))
            )}
          </div>
        </Card>

        {/* Recent Quiz Results */}
        <Card padding="md">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[#22312B]">Recent Quiz Scores</h2>
            <Link
              to="/quizzes"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#2B4837] hover:underline"
            >
              <span>All quizzes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#DDE0D2]">
            {loading ? (
              <p className="py-6 text-[14px] text-[#515F53]">Loading results…</p>
            ) : !data?.attempts.length ? (
              <p className="py-6 text-[14px] text-[#515F53]">
                No quiz attempts yet. Take a practice quiz to track your score.
              </p>
            ) : (
              data.attempts.slice(0, 4).map((attempt) => {
                const pct = Math.round(attempt.percentage)
                return (
                  <Link
                    key={attempt.id}
                    to={`/attempts/${attempt.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 group"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-medium text-[#22312B] group-hover:text-[#496327] transition-colors">
                        {attempt.quizTitle}
                      </p>
                      <p className="text-[12px] text-[#636E5E]">
                        {attempt.score} / {attempt.totalQuestions} correct · {formatDate(attempt.completedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={pct >= 75 ? 'green' : pct >= 50 ? 'orange' : 'red'}>{pct}%</Badge>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#636E5E] group-hover:text-[#496327] transition-colors" />
                    </div>
                  </Link>
                )
              })
            )}
          </div>
        </Card>
      </section>
    </div>
  )
}
