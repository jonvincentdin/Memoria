/**
 * ============================================================================
 * FILE: src/pages/LoginPage.jsx
 * PURPOSE:
 *   Minimalist sign-in screen for existing Memoria users with links to
 *   account registration, email verification, and password recovery.
 *
 * REACT CONCEPTS USED:
 *   - useState                  : Controlled inputs (`email`, `password`), `submitting`, `error`.
 *   - useAuth() (useContext)    : Calls `login()` which invokes `POST /api/auth/login`.
 *   - useNavigate / useLocation : Redirects to `/dashboard` (or previous route) after sign-in.
 *
 * BACKEND ENDPOINTS CALLED:
 *   - POST /api/auth/login -> AuthController.login()
 * ============================================================================
 */

import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { Brand } from '@/components/ui/Brand'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'

/**
 * Renders the Sign In form at `/login`.
 */
export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  if (user) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      await login({ email: email.trim(), password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-12">
      <div className="mb-8">
        <Brand to="/" />
      </div>

      <Card padding="lg" className="w-full max-w-[400px]">
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-ink">Sign in</h1>
        <p className="mt-1 text-[14px] text-inkSoft">Welcome back to your study workspace.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <ErrorBanner message={error} />}

          <Input
            id="login-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="space-y-1.5">
            <Input
              id="login-password"
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-[12px] font-medium text-action hover:underline">
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" loading={submitting} className="w-full mt-2">
            Sign In
          </Button>
        </form>

        <div className="mt-6 space-y-2 text-center text-[13px] text-inkSoft">
          <p>
            New to Memoria?{' '}
            <Link to="/register" className="font-medium text-action hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            Need to confirm an email?{' '}
            <Link to="/verify-email" className="font-medium text-action hover:underline">
              Verify email
            </Link>
          </p>
        </div>
      </Card>
    </div>
  )
}
