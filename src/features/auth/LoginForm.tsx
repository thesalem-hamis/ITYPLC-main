import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, Loader2 } from 'lucide-react'

import { Input } from '@/components/forms/controls'
import { useAuth } from '@/lib/auth-context'
import { AuthLayout, PasswordInput, type AuthTone } from './AuthLayout'
import { authBlueButtonStyle, authInputClass, authPrimaryButton } from './authStyles'

interface LoginFormProps {
  /** Where to send the user after a successful sign-in. */
  redirectTo: string
  title: string
  intro: string
  /** Colour of the brand panel */
  tone?: AuthTone
  /** Highlighted line on the brand panel */
  accent?: string
  /** Paragraph on the brand panel */
  description?: string
  protectedNote?: string
}

export function LoginForm({
  redirectTo,
  title,
  intro,
  tone = 'blue',
  accent = 'HQ Admin',
  description = 'Sign in to oversee zones, delegates, payments and exports for ITYPLC 2027.',
  protectedNote = 'Protected administrative access',
}: LoginFormProps) {
  const { session, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Already signed in: skip the form.
  if (!loading && session) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from.startsWith('/') ? from : redirectTo} replace />
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      const message =
        err instanceof Error && err.message ? err.message : 'Sign in failed. Check your details and try again.'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      flip
      tone={tone}
      accent={accent}
      description={description}
      title={title}
      intro={intro}
      protectedNote={protectedNote}
    >
      <form onSubmit={onSubmit} className="grid gap-5">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
            Email address
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={authInputClass}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={authInputClass}
            placeholder="Your password"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
          >
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting} className={authPrimaryButton} style={authBlueButtonStyle}>
          {submitting ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
          {submitting ? 'Signing in…' : 'Sign in'}
          {!submitting && <ArrowUpRight size={16} aria-hidden />}
        </button>
      </form>
    </AuthLayout>
  )
}