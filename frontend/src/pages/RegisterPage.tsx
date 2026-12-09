/**
 * ============================================================================
 * FILE: src/pages/RegisterPage.tsx
 * PURPOSE:
 *   Minimalist account creation screen for new Memoria students.
 *
 * REACT CONCEPTS USED:
 *   - useState               : Controlled form fields (`name`, `email`, `password`).
 *   - useAuth() (useContext) : Calls `register()` which hits `POST /api/auth/register`.
 *   - useNavigate            : Navigates to `/dashboard` immediately after signup.
 * ============================================================================
 */

import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBanner } from '@/components/ui/ErrorBanner'
import { Input } from '@/components/ui/Input'

/**
 * Renders the Create Account form at `/register`.
 */
export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  /**
   * Validates password length client-side and calls `POST /api/auth/register`.
   */
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setSubmitting(true)
    try {
      await register({ name: name.trim(), email: email.trim(), password })
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account.')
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
        <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">Create account</h1>
        <p className="mt-1 text-[14px] text-[#6E6E73]">Start organizing your notes and study decks.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <ErrorBanner message={error} />}

          <Input
            id="register-name"
            label="Full Name"
            type="text"
            autoComplete="name"
            placeholder="Alex Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <Input
            id="register-email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            id="register-password"
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <Button type="submit" loading={submitting} className="w-full mt-2">
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] text-[#6E6E73]">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#0071E3] hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  )
}
