import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

import { GlassCard } from '@/components/shared/GlassCard'
import { Input } from '@/components/forms/controls'
import { paths } from '@/app/router/paths'
import { useAuth } from '@/lib/auth-context'
import { fetchProfile } from '@/lib/profile'
import { supabase } from '@/lib/supabase'

interface ZoneLookup {
  exists: boolean
  zoneId?: string
  zoneName?: string
  zoneIdCode?: string
  activated?: boolean
  activatedAt?: string | null
  hasPendingActivation?: boolean
}

type Step = 'zone' | 'activate' | 'credentials' | 'forgot' | 'reset'

const inputClassName =
  'h-13 w-full rounded-xl border border-border bg-background px-4 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground/65 hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/15 dark:bg-white/[0.045] dark:text-white dark:placeholder:text-white/40 disabled:cursor-not-allowed disabled:opacity-60'

const primaryButton =
  'mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

const linkButton =
  'text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message
  return fallback
}

async function invoke<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (!error) return data as T

  // Functions errors carry the HTTP response; surface the server's message when present.
  const context = (error as { context?: Response }).context
  if (context && typeof context.json === 'function') {
    try {
      const payload = (await context.json()) as { error?: string }
      if (payload?.error) throw new Error(payload.error)
    } catch (err) {
      if (err instanceof Error && err.message) throw err
    }
  }
  throw new Error('Request failed. Please try again.')
}

export function ZoneLoginFlow() {
  const { session, loading, recovery, setRecovery, signIn, signOut, resetPassword, completePasswordReset } = useAuth()
  const navigate = useNavigate()

  const [stepState, setStepState] = useState<Step>('zone')
  // A recovery link always lands on the reset form, whatever the previous step was.
  const step: Step = recovery ? 'reset' : stepState
  const [zone, setZone] = useState<ZoneLookup | null>(null)
  const [zoneCode, setZoneCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Already signed in (and not mid-recovery or mid-verification): skip the flow.
  if (!loading && session && !recovery && stepState !== 'credentials') {
    return <Navigate to={paths.zone.root} replace />
  }

  const resetFeedback = () => {
    setError(null)
    setInfo(null)
  }

  const goToZoneStep = () => {
    resetFeedback()
    setStepState('zone')
    setPassword('')
    setConfirm('')
  }

  const onLookup = async (e: FormEvent) => {
    e.preventDefault()
    resetFeedback()
    setBusy(true)
    try {
      const result = await invoke<ZoneLookup>('zone-lookup', { zone_id_code: zoneCode.trim().toUpperCase() })
      if (!result.exists) {
        setError('Invalid Zone ID. We could not find a zone with that ID — please check it and try again.')
        return
      }
      setZone(result)
      if (result.activated) {
        setStepState('credentials')
        setEmail('')
        setPassword('')
      } else {
        // Valid but not activated: first-time activation.
        setStepState('activate')
        setEmail('')
        setPassword('')
        setConfirm('')
      }
    } catch (err) {
      setError(errorMessage(err, 'We could not check that Zone ID. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const onActivate = async (e: FormEvent) => {
    e.preventDefault()
    resetFeedback()
    if (email.trim().length < 5 || !email.includes('@')) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const result = await invoke<{ ok: boolean; email: string }>('zone-activate', {
        zone_id_code: zoneCode.trim().toUpperCase(),
        email: email.trim(),
        password,
        display_name: displayName.trim(),
      })
      await signIn(result.email, password)
      navigate(paths.zone.root, { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Activation failed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const onCredentials = async (e: FormEvent) => {
    e.preventDefault()
    resetFeedback()
    setBusy(true)
    try {
      await signIn(email.trim(), password)
      const { data } = await supabase.auth.getUser()
      const uid = data.user?.id
      if (!uid || !zone?.zoneId) throw new Error('We could not verify your account.')
      const profile = await fetchProfile(uid)
      if (!profile) {
        await signOut()
        setError('Your staff account is not linked to a zone. Contact HQ.')
        return
      }
      if (!profile.is_active) {
        await signOut()
        setError('This staff account has been deactivated. Contact HQ.')
        return
      }
      if (profile.zone_id !== zone.zoneId) {
        await signOut()
        setError(`This account does not belong to ${zone.zoneIdCode}. Check the Zone ID.`)
        return
      }
      navigate(paths.zone.root, { replace: true })
    } catch (err) {
      await signOut()
      setError(errorMessage(err, 'Sign in failed. Check your details and try again.'))
    } finally {
      setBusy(false)
    }
  }

  const onForgot = async (e: FormEvent) => {
    e.preventDefault()
    resetFeedback()
    setBusy(true)
    try {
      await resetPassword(email.trim())
      setInfo('If that email exists, a password reset link is on its way.')
    } catch (err) {
      setError(errorMessage(err, 'Could not send the reset email. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const onReset = async (e: FormEvent) => {
    e.preventDefault()
    resetFeedback()
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirm) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await completePasswordReset(password)
      setRecovery(false)
      setPassword('')
      setConfirm('')
      setInfo('Password updated. Sign in with your Zone ID.')
      setStepState('zone')
    } catch (err) {
      setError(errorMessage(err, 'Could not update the password. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const feedback = (
    <>
      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      {info && (
        <p role="status" className="rounded-xl border border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          {info}
        </p>
      )}
    </>
  )

  const title =
    step === 'activate'
      ? 'Activate your zone'
      : step === 'credentials'
        ? 'Staff sign in'
        : step === 'forgot'
          ? 'Reset your password'
          : step === 'reset'
            ? 'Choose a new password'
            : 'Zone sign in'

  const intro =
    step === 'activate'
      ? `First-time activation for ${zone?.zoneIdCode ?? zoneCode}. Create the sign-in account for this zone.`
      : step === 'credentials'
        ? `Sign in with your individual staff account for ${zone?.zoneIdCode ?? zoneCode}.`
        : step === 'forgot'
          ? 'Enter the email registered with your individual staff account.'
          : step === 'reset'
            ? 'Set a new password, then sign in with your Zone ID.'
            : 'Enter your permanent Zone ID to begin.'

  return (
    <div className="flex min-h-svh items-center justify-center px-4 py-12">
      <GlassCard className="w-full max-w-md rounded-3xl border border-border/70 bg-card p-7 shadow-xl dark:border-white/10 dark:bg-[#11141c] sm:p-9">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{intro}</p>

        {step === 'zone' && (
          <form onSubmit={onLookup} className="mt-7 grid gap-5">
            <div>
              <label htmlFor="zone-code" className="mb-1.5 block text-sm font-semibold">
                Zone ID
              </label>
              <Input
                id="zone-code"
                value={zoneCode}
                onChange={(e) => setZoneCode(e.target.value.toUpperCase())}
                className={inputClassName}
                placeholder="ITY-Z001"
                autoComplete="off"
                required
              />
            </div>
            {feedback}
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {busy ? 'Checking…' : 'Continue'}
            </button>
          </form>
        )}

        {step === 'activate' && (
          <form onSubmit={onActivate} className="mt-7 grid gap-5">
            <div>
              <label htmlFor="activate-email" className="mb-1.5 block text-sm font-semibold">
                Email
              </label>
              <Input
                id="activate-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
              <p className="mt-2 text-xs text-muted-foreground">
                This email becomes the sign-in account for this zone.
              </p>
            </div>
            <div>
              <label htmlFor="activate-name" className="mb-1.5 block text-sm font-semibold">
                Your name <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="activate-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClassName}
                placeholder="e.g. John"
                autoComplete="name"
              />
            </div>
            <div>
              <label htmlFor="activate-password" className="mb-1.5 block text-sm font-semibold">
                Create Password
              </label>
              <Input
                id="activate-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClassName}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                required
              />
            </div>
            <div>
              <label htmlFor="activate-confirm" className="mb-1.5 block text-sm font-semibold">
                Confirm Password
              </label>
              <Input
                id="activate-confirm"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClassName}
                placeholder="Repeat the password"
                autoComplete="new-password"
                required
              />
            </div>
            {feedback}
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {busy ? 'Activating…' : 'Activate zone'}
            </button>
            <button type="button" onClick={goToZoneStep} className={linkButton}>
              Use a different Zone ID
            </button>
          </form>
        )}

        {step === 'credentials' && (
          <form onSubmit={onCredentials} className="mt-7 grid gap-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
                placeholder="you@example.com"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-semibold">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClassName}
                placeholder="Your password"
              />
            </div>
            {feedback}
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={() => { resetFeedback(); setStepState('forgot') }} className={linkButton}>
                Forgot password?
              </button>
              <button type="button" onClick={goToZoneStep} className={linkButton}>
                Use a different Zone ID
              </button>
            </div>
          </form>
        )}

        {step === 'forgot' && (
          <form onSubmit={onForgot} className="mt-7 grid gap-5">
            <div>
              <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-semibold">
                Email
              </label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClassName}
                placeholder="you@example.com"
              />
            </div>
            {feedback}
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {busy ? 'Sending…' : 'Send reset link'}
            </button>
            <button type="button" onClick={() => { resetFeedback(); setStepState('credentials') }} className={linkButton}>
              Back to sign in
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={onReset} className="mt-7 grid gap-5">
            <div>
              <label htmlFor="reset-password" className="mb-1.5 block text-sm font-semibold">
                New Password
              </label>
              <Input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClassName}
                placeholder="At least 8 characters"
              />
            </div>
            <div>
              <label htmlFor="reset-confirm" className="mb-1.5 block text-sm font-semibold">
                Confirm New Password
              </label>
              <Input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={inputClassName}
                placeholder="Repeat the password"
              />
            </div>
            {feedback}
            <button type="submit" disabled={busy} className={primaryButton}>
              {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
              {busy ? 'Saving…' : 'Save password'}
            </button>
          </form>
        )}
      </GlassCard>
    </div>
  )
}