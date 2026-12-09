/**
 * ============================================================================
 * FILE: src/pages/VerifyEmailPage.jsx
 * PURPOSE:
 *   Email verification page (`/verify-email`) checking `GET /api/auth/email-status`
 *   and calling `POST /api/auth/verify-email` or `POST /api/auth/resend-verification`.
 *
 * REACT CONCEPTS USED:
 *   - useSearchParams : Pre-fills `?email=` and `?code=` query params if provided.
 *   - useEffect       : Checks whether SMTP email delivery is configured on the server.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - GET  /api/auth/email-status        -> AccountRecoveryController.status()
 *   - POST /api/auth/verify-email        -> AccountRecoveryController.verify()
 *   - POST /api/auth/resend-verification -> AccountRecoveryController.resend()
 * ============================================================================
 */

import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Info } from 'lucide-react'
import { getEmailStatus, resendVerification, verifyEmail } from '@/api/account.api'
import { Brand } from '@/components/ui/Brand'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'

/**
 * Renders the Email Verification screen at `/verify-email`.
 */
export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [code, setCode] = useState(searchParams.get('code') || '')
  const [emailConfigured, setEmailConfigured] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [verified, setVerified] = useState(false)
  const [notice, setNotice] = useState(null)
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

  async function handleVerify(event) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    try {
      await verifyEmail(email.trim(), code.trim())
      setVerified(true)
    } catch (err) {
      setError(err.message || 'Verification code is invalid or expired.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      setError('Enter your email address first.')
      return
    }
    setError(null)
    setNotice(null)
    setResending(true)
    try {
      await resendVerification(email.trim())
      setNotice('If your account needs verification, a new code has been sent.')
    } catch (err) {
      setError(err.message || 'Could not resend verification code.')
    } finally {
      setResending(false)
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
            Verify your email
          </h1>
          <p className="mt-1 text-[14px] text-inkSoft">
            Enter the verification code sent to your inbox.
          </p>
        </div>

        {!emailConfigured && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-warning/30 bg-bookSoft/70 p-3.5 text-[13px] text-ink">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <span>
              Email delivery isn&apos;t configured on this server right now. Accounts created here can
              sign in without email verification.
            </span>
          </div>
        )}

        {error && <ErrorBanner message={error} />}
        {notice && (
          <div className="rounded-2xl border border-line bg-accentSoft/60 px-4 py-3 text-[13px] text-ink">
            {notice}
          </div>
        )}

        {verified ? (
          <div className="space-y-4 rounded-2xl border border-success/30 bg-accentSoft/60 p-4 text-[14px] text-ink">
            <div className="flex items-center gap-2 font-semibold text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span>Email verified</span>
            </div>
            <Link
              to="/login"
              className="inline-flex rounded-full bg-action px-5 py-2 text-[13px] font-medium text-actionForeground"
            >
              Continue to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <Input
              id="verify-email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              id="verify-code"
              label="Verification Code"
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            <div className="flex flex-col gap-2">
              <Button type="submit" loading={submitting} className="w-full">
                Verify Email
              </Button>
              <Button
                type="button"
                variant="secondary"
                loading={resending}
                onClick={handleResend}
                className="w-full"
              >
                Resend Code
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  )
}
