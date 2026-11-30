import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Navigate, Link } from 'react-router-dom'
import { z } from 'zod'
import { paths } from '@/app/router/paths'
import { FormField } from '@/components/forms/FormField'
import { Input } from '@/components/forms/controls'
import { AuthShell } from './AuthShell'
import { setPassword } from './api'
import { roleHome } from './roleHome'
import { useAuth } from './useAuth'

const schema = z
  .object({
    password: z.string().min(10, 'Use at least 10 characters'),
    confirm: z.string().min(1, 'Confirm your password'),
  })
  .refine((values) => values.password === values.confirm, { path: ['confirm'], message: 'Passwords do not match' })
type Values = z.input<typeof schema>

export function SetPasswordForm() {
  const auth = useAuth()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: '', confirm: '' } })
  const save = useMutation({ mutationFn: (values: Values) => setPassword(values.password) })

  if (auth.status === 'loading') {
    return (
      <AuthShell title="Set your password">
        <p role="status" className="text-muted-foreground">
          One moment…
        </p>
      </AuthShell>
    )
  }
  // The invitation or reset link signs the person in. Without a session the link is invalid or expired.
  if (auth.status === 'signed-out') {
    return (
      <AuthShell title="This link has expired" description="Ask HQ to send a new invitation, or use “Forgot your password?” on the sign-in page.">
        <Link to={paths.zone.login} className="text-sm font-semibold text-primary underline underline-offset-4">
          Go to sign in
        </Link>
      </AuthShell>
    )
  }
  if (save.isSuccess) {
    return auth.status === 'ready' ? <Navigate to={roleHome(auth.profile.role)} replace /> : <Navigate to={paths.zone.login} replace />
  }

  return (
    <AuthShell title="Set your password" description="Choose a password you will use to sign in to the ITYPLC portal.">
      <form noValidate onSubmit={handleSubmit((values) => save.mutate(values))} className="grid gap-5">
        <FormField id="password" label="New password" error={errors.password?.message} hint="At least 10 characters.">
          {(control) => <Input {...control} type="password" autoComplete="new-password" {...register('password')} />}
        </FormField>
        <FormField id="confirm" label="Confirm password" error={errors.confirm?.message}>
          {(control) => <Input {...control} type="password" autoComplete="new-password" {...register('confirm')} />}
        </FormField>
        {save.isError ? (
          <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
            We could not save your password. Choose a different one and try again.
          </p>
        ) : null}
        <button
          type="submit"
          disabled={save.isPending}
          className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {save.isPending ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </AuthShell>
  )
}
