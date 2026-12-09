/**
 * ============================================================================
 * FILE: src/pages/PublicSharePage.jsx
 * PURPOSE:
 *   Anonymous public reader (`/s/:token`) for shared Notes, Reviewers, or Quizzes
 *   loaded via `GET /api/public/s/{token}`.
 *
 * REACT CONCEPTS USED:
 *   - useParams / useAsyncData : Reads `:token` and loads public content without auth.
 *   - useState                 : Tracks interactive preview selections on shared Quizzes.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET /api/public/s/{token} -> SharingController.publicResource()
 * ============================================================================
 */

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Globe } from 'lucide-react'
import { getPublicResource } from '@/api/sharing.api'
import { useAsyncData } from '@/hooks/useAsyncData'
import { useTheme } from '@/context/ThemeContext'
import { Brand } from '@/components/ui/Brand'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { ReadingToolsBar } from '@/components/reading/ReadingToolsBar'

/**
 * Renders a view-only public resource at `/s/:token`.
 */
export function PublicSharePage() {
  const { token } = useParams()
  const { tableView, setTableView } = useTheme()
  const { data, loading, error, reload } = useAsyncData(
    (signal) => getPublicResource(token, signal),
    [token],
  )
  const [selectedAnswers, setSelectedAnswers] = useState({})

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />
          <Link
            to="/register"
            className="rounded-full bg-action px-4 py-2 text-[13px] font-medium text-actionForeground"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {loading ? (
          <div className="h-64 animate-pulse rounded-3xl bg-surfaceMuted" />
        ) : error || !data ? (
          <ErrorBanner message={error || 'This shared item is unavailable.'} onRetry={reload} />
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="green">
                <Globe className="h-3 w-3" />
                Public {data.kind}
              </Badge>
              <span className="text-[13px] text-inkSoft">Shared by {data.ownerName}</span>
            </div>

            {data.kind === 'QUIZ' ? (
              <div className="space-y-4">
                <Card padding="lg">
                  <h1 className="font-display text-[32px] text-ink">{data.title}</h1>
                  <p className="mt-1 text-[14px] text-inkSoft">
                    {(data.questions || []).length} questions (interactive preview)
                  </p>
                </Card>

                {(data.questions || []).map((q, idx) => {
                  const choices = q.structured?.choices || q.choices || []
                  const picked = selectedAnswers[idx]
                  return (
                    <Card key={idx} className="space-y-3">
                      <p className="text-[16px] font-semibold text-ink">
                        {idx + 1}. {q.text}
                      </p>
                      {choices.length > 0 && (
                        <div className="grid gap-2">
                          {choices.map((c, cIdx) => (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() => setSelectedAnswers((prev) => ({ ...prev, [idx]: cIdx }))}
                              className={`flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-left text-[14px] transition-colors ${
                                picked === cIdx
                                  ? 'border-action bg-accentSoft text-ink'
                                  : 'border-line bg-surfaceMuted/40 text-inkSoft hover:text-ink'
                              }`}
                            >
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              <span>{c}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </Card>
                  )
                })}
              </div>
            ) : (
              <div className="space-y-4">
                <ReadingToolsBar
                  title={data.title}
                  content={data.content || ''}
                  tableView={tableView}
                  onToggleTableView={setTableView}
                />
                <Card padding="lg" className="sm:p-10">
                  <h1 className="mb-6 border-b border-line pb-5 font-display text-[32px] text-ink">
                    {data.title}
                  </h1>
                  <MarkdownViewer content={data.content || ''} tableView={tableView} />
                </Card>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
