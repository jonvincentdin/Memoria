/**
 * ============================================================================
 * FILE: src/pages/TermsOfServicePage.jsx
 * PURPOSE:
 *   Public Terms of Service page (`/terms-of-service`).
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Brand } from '@/components/ui/Brand'
import { Card } from '@/components/ui/Card'

/**
 * Renders the Terms of Service at `/terms-of-service`.
 */
export function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-surface/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />
          <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-action hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Card padding="lg" className="space-y-5">
          <h1 className="font-display text-[34px] text-ink">Terms of Service</h1>
          <p className="text-[14px] text-inkSoft">
            Memoria is an academic study workspace built to help students organize notes, create
            reviewers, and practice active recall.
          </p>
          <section className="space-y-2">
            <h2 className="text-[18px] font-semibold text-ink">Your Content</h2>
            <p className="text-[14px] leading-relaxed text-inkSoft">
              You retain ownership of all notes, study guides, quizzes, and flashcards you author or
              import. Ensure you have permission to upload and share any course materials you place
              in public links or shared workspaces.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-[18px] font-semibold text-ink">AI-Assisted Outputs</h2>
            <p className="text-[14px] leading-relaxed text-inkSoft">
              AI-generated reviewers, notes, quizzes, and flashcards are study aids and may contain
              errors. Always verify generated material against your primary course references.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-[18px] font-semibold text-ink">Temporary Workspaces</h2>
            <p className="text-[14px] leading-relaxed text-inkSoft">
              Collaborative Shared Workspaces remain active for 3 days after creation; save
              important notes into your personal Library before expiration.
            </p>
          </section>
        </Card>
      </main>
    </div>
  )
}
