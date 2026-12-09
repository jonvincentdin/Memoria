/**
 * ============================================================================
 * FILE: src/pages/LandingPage.jsx
 * PURPOSE:
 *   Public entry screen for Memoria with theme support, Guest Mode CTA,
 *   Walkthrough link, and footer legal links.
 *
 * REACT CONCEPTS USED:
 *   - useAuth() (useContext)  : Detects if a user is already logged in so the
 *                               primary button opens `/dashboard` directly.
 *   - useTheme() (useContext) : Switches between Light warm-paper and Dark forest themes.
 *   - Link (react-router-dom) : Client-side navigation without full page reloads.
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  FileText,
  HelpCircle,
  Layers,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { Brand } from '@/components/ui/Brand'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

const PILLARS = [
  {
    icon: FileText,
    title: 'Notes',
    description: 'Capture lecture notes or import .md, .txt, .pdf, .docx, and .pptx files into one calm library.',
    color: 'bg-memorySoft text-memory',
  },
  {
    icon: BookOpen,
    title: 'Reviewers',
    description: 'Distill multiple notes into focused study guides that stay linked to their sources.',
    color: 'bg-accentSoft text-success',
  },
  {
    icon: HelpCircle,
    title: 'Quizzes',
    description: 'Test recall with 7 question types, timed exams, and automatic server grading.',
    color: 'bg-bookSoft text-warning',
  },
  {
    icon: Layers,
    title: 'Flashcards',
    description: 'Flip cards with spaced-repetition scheduling so you review right before you forget.',
    color: 'bg-studySoft text-study',
  },
]

/**
 * Renders the public landing page at `/`.
 */
export function LandingPage() {
  const { user } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Translucent top bar */}
      <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />

          <div className="flex items-center gap-2">
            <Link to="/walkthrough" className="hidden sm:inline-block">
              <Button variant="ghost" size="sm">
                Walkthrough
              </Button>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full text-inkSoft hover:bg-surfaceMuted hover:text-ink"
            >
              {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link to="/dashboard">
                <Button size="sm">Open Workspace</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero section */}
      <main className="mx-auto max-w-5xl flex-1 px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-line px-4 py-1.5 text-[13px] font-medium text-inkSoft shadow-card">
            <Sparkles className="h-3.5 w-3.5 text-accentDark" />
            <span>Notes, Reviewers, Quizzes & Flashcards</span>
          </p>

          <h1 className="mt-6 font-display text-[42px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.03em] text-ink">
            Study with clarity.
            <br />
            <span className="text-inkSoft">Remember what matters.</span>
          </h1>

          <p className="mt-6 text-[17px] sm:text-[19px] leading-relaxed text-inkSoft">
            Memoria connects your lecture notes to reviewers, practice quizzes, and spaced-repetition
            flashcards—designed to feel effortless.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link to={user ? '/dashboard' : '/register'}>
              <Button size="lg">
                <span>{user ? 'Go to Dashboard' : 'Start Studying Free'}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/guest">
              <Button variant="secondary" size="lg">
                Try Guest Mode
              </Button>
            </Link>
          </div>
        </div>

        {/* Four core pillars */}
        <section className="mt-20 grid gap-5 sm:grid-cols-2">
          {PILLARS.map(({ icon: Icon, title, description, color }) => (
            <Card key={title} interactive padding="lg">
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-inkSoft">{description}</p>
            </Card>
          ))}
        </section>
      </main>

      <footer className="border-t border-line bg-surface/60">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-[13px] text-inkSoft sm:px-6">
          <span>Memoria · A home for what you learn</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/guest" className="hover:text-ink hover:underline">
              Guest Mode
            </Link>
            <Link to="/walkthrough" className="hover:text-ink hover:underline">
              Walkthrough
            </Link>
            <Link to="/privacy-policy" className="hover:text-ink hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-ink hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
