/**
 * ============================================================================
 * FILE: src/pages/GuestPage.jsx
 * PURPOSE:
 *   Account-free Guest Sandbox (`/guest`) powered by `POST /api/guest/extract`.
 *   Lets visitors upload a file or paste/load sample study notes and explore
 *   Memoria's Reviewer reader (with ReadingToolsBar), interactive 3D Flashcards,
 *   and Practice Quiz entirely client-side without creating an account.
 *
 * REACT CONCEPTS USED:
 *   - useState / useMemo / useRef : Manages extracted text, tabs, and 3D card flip.
 *   - useTheme()                  : Supports Light/Dark toggle and table view mode.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - POST /api/guest/extract -> GuestController.extract() (stateless)
 * ============================================================================
 */

import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Layers,
  Moon,
  RotateCw,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react'
import { extractGuestFile } from '@/api/guest.api'
import { useTheme } from '@/context/ThemeContext'
import { Brand } from '@/components/ui/Brand'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input, TextArea } from '@/components/ui/Input'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'
import { ReadingToolsBar } from '@/components/reading/ReadingToolsBar'
import { cn } from '@/lib/format'

const SAMPLE_NOTE = `# Operating Systems — Process Scheduling

## Key Concepts

:::definition{term="Process Control Block (PCB)"}
Data structure maintained by the OS kernel storing process state, program counter, CPU registers, and scheduling info.
:::

:::key-concept{title="Preemptive vs Non-Preemptive"}
Preemptive scheduling allows the kernel to interrupt a running process (e.g., Round Robin), improving responsiveness at the cost of context-switch overhead.
:::

## Algorithm Comparison

| Algorithm | Preemptive | Main Advantage | Potential Risk |
| --- | --- | --- | --- |
| FCFS | No | Simple queue | Convoy effect |
| SJF | Optional | Minimum avg wait | Starvation of long jobs |
| Round Robin | Yes | Fair time quantum | Context switch overhead |

:::details{title="Quick Check: What causes the Convoy Effect?"}
Short CPU bursts waiting behind one very long CPU-bound process in First-Come, First-Served (FCFS).
:::
`

function buildGuestFlashcards(text) {
  const cards = []
  const lines = String(text || '').split('\n')
  for (const raw of lines) {
    const line = raw.trim()
    const colonMatch = /^[-*]?\s*\*\*([^*]+)\*\*\s*[:—-]\s*(.+)$/.exec(line)
    if (colonMatch) {
      cards.push({ front: colonMatch[1].trim(), back: colonMatch[2].trim() })
      continue
    }
    const qaMatch = /^([^:]{4,60}):\s+(.{8,})$/.exec(line)
    if (qaMatch && !line.startsWith('http')) {
      cards.push({ front: qaMatch[1].trim(), back: qaMatch[2].trim() })
    }
  }
  if (cards.length >= 2) return cards.slice(0, 10)
  return [
    {
      front: 'Process Control Block (PCB)',
      back: 'Kernel structure holding process state, program counter, registers, and scheduling details.',
    },
    {
      front: 'Convoy Effect',
      back: 'Short processes stuck waiting behind one long CPU-bound job in FCFS scheduling.',
    },
    {
      front: 'Round Robin Time Quantum',
      back: 'Fixed CPU slice given to each ready process before preempting to keep response times fair.',
    },
  ]
}

const SAMPLE_QUIZ = [
  {
    text: 'Which scheduling algorithm can suffer from the convoy effect when a long job arrives first?',
    choices: ['Round Robin', 'First-Come, First-Served (FCFS)', 'Shortest Remaining Time First', 'Multilevel Feedback Queue'],
    correctIndex: 1,
  },
  {
    text: 'What is the trade-off of choosing a very small time quantum in Round Robin?',
    choices: ['Higher context-switching overhead', 'Infinite starvation', 'No preemption occurs', 'Zero memory usage'],
    correctIndex: 0,
  },
  {
    text: 'Which kernel structure stores a process state and program counter during a context switch?',
    choices: ['Page Directory', 'Process Control Block (PCB)', 'Interrupt Vector', 'Swap Table'],
    correctIndex: 1,
  },
]

/**
 * Renders the public Guest Mode sandbox at `/guest`.
 */
export function GuestPage() {
  const { resolvedTheme, toggleTheme, tableView, setTableView } = useTheme()
  const fileInputRef = useRef(null)

  const [title, setTitle] = useState('Operating Systems — Process Scheduling')
  const [content, setContent] = useState(SAMPLE_NOTE)
  const [notice, setNotice] = useState(null)
  const [extracting, setExtracting] = useState(false)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('reviewer') // 'reviewer' | 'flashcards' | 'quiz'

  // Flashcards state
  const flashcards = useMemo(() => buildGuestFlashcards(content), [content])
  const [cardIdx, setCardIdx] = useState(0)
  const [flipped, setFlipped] = useState(false)

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)

  async function handleFileUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    setNotice(null)
    setExtracting(true)
    try {
      const res = await extractGuestFile(file)
      setTitle(res.title || file.name)
      setContent(res.text || '')
      setNotice(res.notice || null)
      setCardIdx(0)
      setFlipped(false)
      setTab('reviewer')
    } catch (err) {
      setError(err.message || 'Could not extract text from this file.')
    } finally {
      setExtracting(false)
    }
  }

  const activeCard = flashcards[cardIdx % flashcards.length]
  const quizScore = SAMPLE_QUIZ.reduce(
    (sum, q, i) => sum + (quizAnswers[i] === q.correctIndex ? 1 : 0),
    0,
  )

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Brand to="/" />
            <Badge tone="green">Guest Sandbox</Badge>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full text-inkSoft hover:bg-surfaceMuted hover:text-ink"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/register">
              <Button size="sm">Create Free Account</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[32px] leading-tight text-ink">
              Try Memoria without signing in
            </h1>
            <p className="mt-1 text-[15px] text-inkSoft">
              Extract text from .md, .txt, .pdf, .docx, or .pptx files locally — nothing is saved to an account.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".md,.txt,.pdf,.docx,.pptx,.json"
              className="hidden"
              onChange={handleFileUpload}
            />
            <Button
              variant="secondary"
              size="sm"
              loading={extracting}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              <span>Upload File to Extract</span>
            </Button>
          </div>
        </div>

        {error && <ErrorBanner message={error} />}
        {notice && (
          <div className="rounded-2xl border border-warning/30 bg-bookSoft/70 px-4 py-3 text-[13px] text-ink">
            {notice}
          </div>
        )}

        {/* Source Input + Mode Tabs */}
        <Card padding="md" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full bg-surfaceMuted p-1">
              {[
                { id: 'reviewer', label: 'Formatted Reader', icon: BookOpen },
                { id: 'flashcards', label: 'Flashcards', icon: Layers },
                { id: 'quiz', label: 'Practice Quiz', icon: HelpCircle },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
                    tab === id ? 'bg-surface text-ink shadow-sm' : 'text-inkSoft hover:text-ink',
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setTitle('Operating Systems — Process Scheduling')
                setContent(SAMPLE_NOTE)
                setNotice(null)
              }}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-action hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Reset to Sample Note</span>
            </button>
          </div>

          <details className="rounded-2xl border border-line bg-surfaceMuted/40 p-3">
            <summary className="cursor-pointer text-[13px] font-medium text-ink">
              Edit or paste study text directly
            </summary>
            <div className="mt-3 space-y-3">
              <Input
                id="guest-title"
                label="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <TextArea
                id="guest-content"
                label="Markdown Content"
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
          </details>
        </Card>

        {tab === 'reviewer' && (
          <div className="space-y-4">
            <ReadingToolsBar
              title={title}
              content={content}
              tableView={tableView}
              onToggleTableView={setTableView}
            />
            <Card padding="lg" className="sm:p-10">
              <h2 className="mb-6 border-b border-line pb-5 font-display text-[30px] text-ink">
                {title}
              </h2>
              <MarkdownViewer content={content} tableView={tableView} />
            </Card>
          </div>
        )}

        {tab === 'flashcards' && activeCard && (
          <div className="mx-auto max-w-xl space-y-5 py-2">
            <div className="flex items-center justify-between text-[13px] text-inkSoft">
              <span>
                Card {(cardIdx % flashcards.length) + 1} of {flashcards.length}
              </span>
              <span>Click card to flip</span>
            </div>

            <div
              onClick={() => setFlipped((f) => !f)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault()
                  setFlipped((f) => !f)
                }
              }}
              className="perspective-1000 cursor-pointer select-none"
            >
              <div
                className={cn(
                  'relative min-h-[260px] w-full transition-transform duration-500 preserve-3d',
                  flipped && 'rotate-y-180',
                )}
              >
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] border border-line bg-surface p-8 text-center shadow-card backface-hidden">
                  <p className="text-[20px] font-semibold text-ink">{activeCard.front}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-action">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Show Answer</span>
                  </span>
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-[32px] bg-panel p-8 text-center text-panelForeground shadow-sheet backface-hidden rotate-y-180">
                  <p className="text-[17px] leading-relaxed">{activeCard.back}</p>
                </div>
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setFlipped(false)
                  setCardIdx((i) => (i - 1 + flashcards.length) % flashcards.length)
                }}
              >
                Previous
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setFlipped(false)
                  setCardIdx((i) => (i + 1) % flashcards.length)
                }}
              >
                Next Card
              </Button>
            </div>
          </div>
        )}

        {tab === 'quiz' && (
          <div className="space-y-4">
            {SAMPLE_QUIZ.map((q, qIdx) => (
              <Card key={qIdx} padding="md" className="space-y-3">
                <p className="text-[16px] font-semibold text-ink">
                  {qIdx + 1}. {q.text}
                </p>
                <div className="grid gap-2">
                  {q.choices.map((c, cIdx) => {
                    const selected = quizAnswers[qIdx] === cIdx
                    const isRight = quizSubmitted && cIdx === q.correctIndex
                    const isWrong = quizSubmitted && selected && cIdx !== q.correctIndex
                    return (
                      <button
                        key={cIdx}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: cIdx }))}
                        className={cn(
                          'flex items-center gap-2.5 rounded-2xl border px-4 py-2.5 text-left text-[14px] transition-colors',
                          isRight
                            ? 'border-success bg-accentSoft text-ink font-medium'
                            : isWrong
                              ? 'border-danger bg-danger/10 text-danger'
                              : selected
                                ? 'border-action bg-action/[0.08] text-ink font-medium'
                                : 'border-line bg-surfaceMuted/50 text-inkSoft hover:text-ink',
                        )}
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{c}</span>
                      </button>
                    )
                  })}
                </div>
              </Card>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {quizSubmitted ? (
                <p className="text-[16px] font-semibold text-ink">
                  Score: {quizScore} / {SAMPLE_QUIZ.length}
                </p>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                {quizSubmitted && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuizAnswers({})
                      setQuizSubmitted(false)
                    }}
                  >
                    Reset Quiz
                  </Button>
                )}
                {!quizSubmitted && (
                  <Button onClick={() => setQuizSubmitted(true)}>Check Score</Button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
