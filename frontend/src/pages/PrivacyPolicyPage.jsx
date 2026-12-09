/**
 * ============================================================================
 * FILE: src/pages/PrivacyPolicyPage.jsx
 * PURPOSE:
 *   Public Privacy Policy page (`/privacy-policy`).
 * ============================================================================
 */

import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { Brand } from '@/components/ui/Brand'
import { Card } from '@/components/ui/Card'

/**
 * Renders the Privacy Policy at `/privacy-policy`.
 */
export function PrivacyPolicyPage() {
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
          <h1 className="font-display text-[34px] text-ink">Privacy Policy</h1>
          <p className="text-[14px] text-inkSoft">
            Memoria stores only the information required to run your personal study workspace: your
            name, email address, securely hashed password, and the notes, reviewers, quizzes,
            flashcards, and preferences you create.
          </p>
          <section className="space-y-2">
            <h2 className="text-[18px] font-semibold text-ink">Data Ownership & Access</h2>
            <p className="text-[14px] leading-relaxed text-inkSoft">
              Your study materials are private by default and protected by server-side session
              authentication and ownership checks. Content is shared only when you explicitly invite
              a collaborator or publish a view-only link.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-[18px] font-semibold text-ink">Personal AI Keys</h2>
            <p className="text-[14px] leading-relaxed text-inkSoft">
              Optional personal API keys saved in Settings are encrypted on the server before storage
              and can be removed at any time.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-[18px] font-semibold text-ink">Account Deletion</h2>
            <p className="text-[14px] leading-relaxed text-inkSoft">
              You may permanently delete your account and all associated notes, study guides,
              quizzes, flashcards, and shares from the Settings page.
            </p>
          </section>
        </Card>
      </main>
    </div>
  )
}
