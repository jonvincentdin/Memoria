/**
 * ============================================================================
 * FILE: src/pages/LandingPage.tsx
 * PURPOSE:
 *   Public entry screen for Memoria, styled after Apple's product pages:
 *   clean typography, generous whitespace, soft rounded cards, and clear CTAs.
 *
 * REACT CONCEPTS USED:
 *   - useAuth() (useContext) : Detects if a user is already logged in so the
 *                              primary button opens `/dashboard` directly.
 *   - Link (react-router-dom): Client-side navigation without full page reloads.
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, FileText, HelpCircle, Layers, Sparkles } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Brand } from '@/components/ui/Brand'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

const PILLARS = [
  {
    icon: FileText,
    title: 'Notes',
    description: 'Capture lecture notes or import .md, .txt, and .pdf files into one calm library.',
    color: 'bg-[#E8EEF1] text-[#4A5D74]',
  },
  {
    icon: BookOpen,
    title: 'Reviewers',
    description: 'Distill multiple notes into focused study guides that stay linked to their sources.',
    color: 'bg-[#E9EFD0] text-[#286B44]',
  },
  {
    icon: HelpCircle,
    title: 'Quizzes',
    description: 'Test recall with multiple-choice practice quizzes graded automatically on the server.',
    color: 'bg-[#F2EADA] text-[#8B581A]',
  },
  {
    icon: Layers,
    title: 'Flashcards',
    description: 'Flip cards with spaced-repetition scheduling so you review right before you forget.',
    color: 'bg-[#E6EEDD] text-[#3E694F]',
  },
] as const

/**
 * Renders the public landing page at `/`.
 */
export function LandingPage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-[#F7F7EF] text-[#22312B]">
      {/* Translucent top bar */}
      <header className="sticky top-0 z-20 border-b border-[#DDE0D2] bg-[#FFFFF9]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />

          <div className="flex items-center gap-2">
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
      <main className="mx-auto max-w-5xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFFF9] border border-[#DDE0D2] px-4 py-1.5 text-[13px] font-medium text-[#515F53] shadow-card">
            <Sparkles className="h-3.5 w-3.5 text-[#496327]" />
            <span>Notes, Reviewers, Quizzes & Flashcards</span>
          </p>

          <h1 className="mt-6 font-display text-[42px] sm:text-[56px] font-normal leading-[1.06] tracking-[-0.03em] text-[#22312B]">
            Study with clarity.
            <br />
            <span className="text-[#515F53]">Remember what matters.</span>
          </h1>

          <p className="mt-6 text-[17px] sm:text-[19px] leading-relaxed text-[#515F53]">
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
            {!user && (
              <Link to="/login">
                <Button variant="secondary" size="lg">
                  Sign In
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Four core pillars */}
        <section className="mt-20 grid gap-5 sm:grid-cols-2">
          {PILLARS.map(({ icon: Icon, title, description, color }) => (
            <Card key={title} interactive padding="lg">
              <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-2xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#22312B]">{title}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-[#515F53]">{description}</p>
            </Card>
          ))}
        </section>
      </main>
    </div>
  )
}
