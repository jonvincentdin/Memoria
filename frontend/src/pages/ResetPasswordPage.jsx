/**
 * ============================================================================
 * FILE: src/pages/ResetPasswordPage.jsx
 * PURPOSE:
 *   Completes password recovery using `?token=...` (or manual token entry)
 *   via `POST /api/auth/reset-password`.
 *
 * REACT CONCEPTS USED:
 *   - useSearchParams : Pre-fills recovery `token` from the URL query string.
 *   - useState        : Validates matching passwords and tracks submission state.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - POST /api/auth/reset-password -> AccountRecoveryController.reset()
 * ============================================================================
 */

import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { resetPassword } from '@/api/account.api'
import { Brand } from '@/components/ui/Brand'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'

/**
 * Renders the Reset Password form at `/reset-password`.
 */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const [token, setToken] = useState(searchParams.get('token') || '')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await resetPassword(token.trim(), password)
      setDone(true)
    } catch (err) {
      setError(err.message || 'Could not reset password.')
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
            Choose a new password
          </h1>
          <p className="mt-1 text-[14px] text-inkSoft">
            Enter your recovery token and a new password of at least 8 characters.
          </p>
        </div>

        {error && <ErrorBanner message={error} />}

        {done ? (
          <div className="space-y-4 rounded-2xl border border-success/30 bg-accentSoft/60 p-4 text-[14px] text-ink">
            <div className="flex items-center gap-2 font-semibold text-success">
              <CheckCircle2 className="h-4 w-4" />
              <span>Password updated</span>
            </div>
            <p className="text-inkSoft">You can now sign in with your new password.</p>
            <Link
              to="/login"
              className="inline-flex rounded-full bg-action px-5 py-2 text-[13px] font-medium text-actionForeground"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="reset-token"
              label="Reset Token"
              placeholder="Paste token from email"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
            <Input
              id="reset-password"
              label="New Password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Input
              id="reset-confirm"
              label="Confirm Password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
            <Button type="submit" loading={submitting} className="w-full">
              Update Password
            </Button>
          </form>
        )}
      </Card>
    </div>
  )
}
