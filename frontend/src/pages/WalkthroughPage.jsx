/**
 * ============================================================================
 * FILE: src/pages/WalkthroughPage.jsx
 * PURPOSE:
 *   Interactive product walkthrough & Markdown syntax guide (`/walkthrough`
 *   and `/walkthrough/:slug`) accessible both publicly and while signed in.
 * ============================================================================
 */

import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Compass, FileText, GraduationCap, Users } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Brand } from '@/components/ui/Brand'
import { Card } from '@/components/ui/Card'
import { MarkdownViewer } from '@/components/ui/MarkdownViewer'

const TOPICS = [
  {
    slug: 'notes-and-markdown',
    title: 'Notes & Memoria Markdown',
    summary: 'Import .md, .txt, .pdf, .docx, or .pptx files and enrich them with Memoria directives.',
    icon: FileText,
    body: `## Writing Structured Study Notes

Memoria supports standard Markdown plus interactive study blocks:

:::definition{term="Memoria Directives"}
Use \`:::definition\`, \`:::card\`, \`:::columns\`, \`:::details\`, and \`:::warning\` inside any note or reviewer.
:::

### Reading Tools
- **Contents**: Jump directly to any heading.
- **Listen**: Read notes aloud using your browser's speech synthesis.
- **Focus Mode**: Full-viewport distraction-free reading.
`,
  },
  {
    slug: 'reviewers-and-ai',
    title: 'Reviewers & AI Generation',
    summary: 'Distill notes into clean study guides, refine with AI reprompt, or save revision snapshots.',
    icon: BookOpen,
    body: `## Synthesizing Study Guides

1. Select one or more active Notes when creating a Reviewer.
2. Choose a style (**Summary**, **Outline**, **Key Concepts**, or **Q&A**).
3. Use **AI Refine** anytime to simplify concepts or add practice Q&A blocks.
4. Open **History** to compare and restore previous revision snapshots.
`,
  },
  {
    slug: 'quizzes-and-study',
    title: 'Quizzes, Flashcards & Pomodoro',
    summary: 'Practice with 7 question formats, timed exam autosave, spaced repetition, and focus timers.',
    icon: GraduationCap,
    body: `## Active Recall Tools

- **7 Question Types**: Multiple Choice, Multiple Select, True/False, Identification, Fill in the Blank, Short Answer, and Matching.
- **Practice vs Timed Exam**: Practice mode offers instant answer checks; Timed Exam enforces a server deadline and autosaves drafts.
- **Spaced Repetition**: Rate flashcards Again, Hard, Good, or Easy to schedule optimal review dates.
- **Pomodoro Timer**: Log focus blocks directly to your Learning Progress page.
`,
  },
  {
    slug: 'books-and-workspaces',
    title: 'Sharing, Books & Workspaces',
    summary: 'Publish multi-chapter Books with passwords, invite viewers, or collaborate in 3-day workspaces.',
    icon: Users,
    body: `## Studying Together

- **Direct & Public Sharing**: Invite classmates by email (View or Edit) or generate a view-only public link.
- **Books & Notebooks**: Bundle Notes, Reviewers, and Quizzes into chapters and optionally protect public links with a password or expiry date.
- **Shared Workspaces**: Temporary 3-day collaborative rooms with live polling and conflict-safe note saves.
`,
  },
]

/**
 * Renders the Walkthrough index or topic page at `/walkthrough` and `/walkthrough/:slug`.
 */
export function WalkthroughPage() {
  const { slug } = useParams()
  const { user } = useAuth()
  const activeTopic = slug ? TOPICS.find((t) => t.slug === slug) : null

  const content = (
    <div className="mx-auto max-w-4xl space-y-6">
      {activeTopic ? (
        <>
          <Link
            to="/walkthrough"
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-action hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>All Walkthrough Guides</span>
          </Link>
          <Card padding="lg" className="sm:p-10 space-y-4">
            <h1 className="font-display text-[32px] text-ink">{activeTopic.title}</h1>
            <p className="text-[15px] text-inkSoft border-b border-line pb-5">{activeTopic.summary}</p>
            <MarkdownViewer content={activeTopic.body} />
          </Card>
        </>
      ) : (
        <>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[13px] font-medium text-inkSoft">
              <Compass className="h-4 w-4 text-action" />
              <span>Guide</span>
            </div>
            <h1 className="mt-1 font-display text-[34px] text-ink">Memoria Walkthrough</h1>
            <p className="mt-1 text-[15px] text-inkSoft">
              Learn how notes, reviewers, quizzes, spaced repetition, and collaborative books fit together.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {TOPICS.map((topic) => {
              const Icon = topic.icon
              return (
                <Link key={topic.slug} to={`/walkthrough/${topic.slug}`}>
                  <Card interactive padding="lg" className="h-full flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accentSoft text-action">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h2 className="text-[19px] font-semibold text-ink">{topic.title}</h2>
                      <p className="text-[14px] text-inkSoft leading-relaxed">{topic.summary}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[13px] font-medium text-action">
                      <span>Read guide</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Card>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </div>
  )

  if (user) {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <header className="border-b border-line bg-surface/85 backdrop-blur-xl">
          <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
            <Brand to="/dashboard" />
            <Link
              to="/dashboard"
              className="rounded-full bg-action px-4 py-2 text-[13px] font-medium text-actionForeground"
            >
              Back to Workspace
            </Link>
          </div>
        </header>
        <main className="px-4 py-10 sm:px-6">{content}</main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />
          <div className="flex items-center gap-2">
            <Link to="/guest" className="rounded-full bg-surfaceMuted px-4 py-2 text-[13px] font-medium text-ink">
              Guest Mode
            </Link>
            <Link to="/register" className="rounded-full bg-action px-4 py-2 text-[13px] font-medium text-actionForeground">
              Get Started
            </Link>
          </div>
        </div>
      </header>
      <main className="px-4 py-10 sm:px-6">{content}</main>
    </div>
  )
}
