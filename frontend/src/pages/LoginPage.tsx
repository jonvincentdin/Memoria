/**
 * ============================================================================
 * FILE: src/pages/LoginPage.tsx
 * PURPOSE:
 *   Minimalist sign-in screen for existing Memoria users.
 *
 * REACT CONCEPTS USED:
 *   - useState                  : Controlled inputs (`email`, `password`), `submitting`, `error`.
 *   - useAuth() (useContext)    : Calls `login()` which invokes `POST /api/auth/login`.
 *   - useNavigate / useLocation : Redirects to `/dashboard` (or previous route) after sign-in.
 * ============================================================================
 */

import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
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
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Already signed in? Go straight to the workspace
  if (user) {
    return <Navigate to={redirectTo} replace />
  }

  /**
   * Submits credentials to `POST /api/auth/login` via `AuthContext.login`.
   */
  async function handleSubmit(event: FormEvent) {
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] px-4 py-12">
      <Link to="/" className="mb-8 flex items-center gap-2 text-[19px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D1D1F] text-white">
          <Sparkles className="h-4 w-4" />
        </span>
        <span>Memoria</span>
      </Link>

      <Card padding="lg" className="w-full max-w-[400px]">
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">Sign in</h1>
        <p className="mt-1 text-[14px] text-[#6E6E73]">Welcome back to your study workspace.</p>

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

          <Button type="submit" loading={submitting} className="w-full mt-2">
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[#6E6E73]">
          New to Memoria?{' '}
          <Link to="/register" className="font-medium text-[#0071E3] hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  )
}
