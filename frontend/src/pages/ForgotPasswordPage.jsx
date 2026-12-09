/**
 * ============================================================================
 * FILE: src/pages/ForgotPasswordPage.jsx
 * PURPOSE:
 *   Public password reset request page (`/forgot-password`) checking
 *   `GET /api/auth/email-status` and calling `POST /api/auth/forgot-password`.
 *
 * REACT CONCEPTS USED:
 *   - useEffect : Queries server email configuration status on mount.
 *   - useState  : Controls email input, submission state, and confirmation banner.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/auth/email-status    -> AccountRecoveryController.status()
 *   - POST /api/auth/forgot-password -> AccountRecoveryController.forgot()
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Info } from 'lucide-react'
import { getEmailStatus, requestPasswordReset } from '@/api/account.api'
import { Brand } from '@/components/ui/Brand'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'

/**
 * Renders the Forgot Password form at `/forgot-password`.
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailConfigured, setEmailConfigured] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    getEmailStatus(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setEmailConfigured(Boolean(res?.configured))
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
    } catch (err) {
      setError(err.message || 'Could not request password reset.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8">
        <Brand to="/" />
      </div>

      <Card padding="lg" className="w-full max-w-[420px] space-y-5">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">
            Reset your password
          </h1>
          <p className="mt-1 text-[14px] text-inkSoft">
            Enter your account email and we&apos;ll send a recovery link.
          </p>
        </div>

        {!emailConfigured && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-bookSoft/70 p-3.5 text-[13px] text-ink">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              Email delivery isn&apos;t configured on this server right now. Ask an administrator to
              enable SMTP mail settings to send reset links.
            </span>
          </div>
        )}

        {error && <ErrorBanner message={error} />}

        {sent ? (
          <div className="space-y-4 rounded-2xl border border-success/30 bg-accentSoft/60 p-4 text-[14px] text-ink">
            <div className="flex items-center gap-2 font-semibold text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span>Check your inbox</span>
            </div>
            <p className="text-inkSoft">
              If an account exists for <strong>{email}</strong>, a reset link has been sent. Already
              have a token?{' '}
              <Link to="/reset-password" className="font-medium text-action underline">
                Enter reset token
              </Link>
              .
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="forgot-email"
              label="Account Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Button type="submit" loading={submitting} className="w-full">
              Send Reset Link
            </Button>
          </form>
        )}

        <div className="pt-2 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-action hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </Card>
    </div>
  )
}
