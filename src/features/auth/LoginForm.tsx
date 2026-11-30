// import { zodResolver } from '@hookform/resolvers/zod'
// import { useMutation } from '@tanstack/react-query'
// import { useState } from 'react'
// import { useForm } from 'react-hook-form'
// import { z } from 'zod'
// import { FormField } from '@/components/forms/FormField'
// import { Input } from '@/components/forms/controls'
// import { requestPasswordReset, signInWithPassword } from './api'

// const loginSchema = z.object({
//   email: z.string().trim().min(1, 'Email address is required').pipe(z.email('Enter a valid email address')),
//   password: z.string().min(1, 'Password is required'),
// })
// type LoginValues = z.input<typeof loginSchema>

// const buttonStyles =
//   'inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60'

// export function LoginForm() {
//   const [mode, setMode] = useState<'sign-in' | 'reset'>('sign-in')
//   const {
//     register,
//     handleSubmit,
//     formState: { errors },
//   } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

//   const signIn = useMutation({ mutationFn: (values: LoginValues) => signInWithPassword(values.email.trim(), values.password) })
//   const reset = useMutation({ mutationFn: (email: string) => requestPasswordReset(email.trim()) })

//   if (mode === 'reset') {
//     return (
//       <form noValidate onSubmit={handleSubmit((values) => reset.mutate(values.email))} className="grid gap-5">
//         <FormField id="email" label="Email address" error={errors.email?.message}>
//           {(control) => <Input {...control} type="email" autoComplete="email" {...register('email')} />}
//         </FormField>
//         {reset.isSuccess ? (
//           <p role="status" className="text-sm text-muted-foreground">
//             If that email belongs to an account, a link to set a new password is on its way.
//           </p>
//         ) : null}
//         <button type="submit" disabled={reset.isPending} className={buttonStyles}>
//           {reset.isPending ? 'Sending…' : 'Send reset link'}
//         </button>
//         <button type="button" onClick={() => setMode('sign-in')} className="text-sm font-semibold text-primary underline underline-offset-4">
//           Back to sign in
//         </button>
//       </form>
//     )
//   }

//   return (
//     <form noValidate onSubmit={handleSubmit((values) => signIn.mutate(values))} className="grid gap-5">
//       <FormField id="email" label="Email address" error={errors.email?.message}>
//         {(control) => <Input {...control} type="email" autoComplete="email" {...register('email')} />}
//       </FormField>
//       <FormField id="password" label="Password" error={errors.password?.message}>
//         {(control) => <Input {...control} type="password" autoComplete="current-password" {...register('password')} />}
//       </FormField>
//       {signIn.isError ? (
//         <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           Incorrect email or password.
//         </p>
//       ) : null}
//       <button type="submit" disabled={signIn.isPending} className={buttonStyles}>
//         {signIn.isPending ? 'Signing in…' : 'Sign in'}
//       </button>
//       <button type="button" onClick={() => setMode('reset')} className="text-sm font-semibold text-primary underline underline-offset-4">
//         Forgot your password?
//       </button>
//     </form>
//   )
// }

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { FormField } from '@/components/forms/FormField'
import { Input } from '@/components/forms/controls'
import { requestPasswordReset, signInWithPassword } from './api'

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email address is required').pipe(z.email('Enter a valid email address')),
  password: z.string().min(1, 'Password is required'),
})
type LoginValues = z.input<typeof loginSchema>

const buttonStyles =
  'inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60'

export function LoginForm() {
  const [mode, setMode] = useState<'sign-in' | 'reset'>('sign-in')
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  const signIn = useMutation({ mutationFn: (values: LoginValues) => signInWithPassword(values.email.trim(), values.password) })
  const reset = useMutation({ mutationFn: (email: string) => requestPasswordReset(email.trim()) })

  if (mode === 'reset') {
    return (
      <form noValidate onSubmit={handleSubmit((values) => reset.mutate(values.email))} className="grid gap-5">
        <FormField id="email" label="Email address" error={errors.email?.message}>
          {(control) => (
            <Input {...control} type="email" autoComplete="email" placeholder="Enter your email address" {...register('email')} />
          )}
        </FormField>
        {reset.isSuccess ? (
          <p role="status" className="text-sm text-muted-foreground">
            If that email belongs to an account, a link to set a new password is on its way.
          </p>
        ) : null}
        <button type="submit" disabled={reset.isPending} className={buttonStyles}>
          {reset.isPending ? 'Sending…' : 'Send reset link'}
        </button>
        <button type="button" onClick={() => setMode('sign-in')} className="text-sm font-semibold text-primary underline underline-offset-4">
          Back to sign in
        </button>
      </form>
    )
  }

  return (
    <form noValidate onSubmit={handleSubmit((values) => signIn.mutate(values))} className="grid gap-5">
      <FormField id="email" label="Email address" error={errors.email?.message}>
        {(control) => (
          <Input {...control} type="email" autoComplete="email" placeholder="Enter your email address" {...register('email')} />
        )}
      </FormField>

      <div className="grid gap-2">
        <FormField id="password" label="Password" error={errors.password?.message}>
          {(control) => (
            <div className="relative">
              <Input
                {...control}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="pr-12"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-4 flex items-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            </div>
          )}
        </FormField>
        <button
          type="button"
          onClick={() => setMode('reset')}
          className="justify-self-end text-sm font-semibold text-primary underline underline-offset-4"
        >
          Forgot your password?
        </button>
      </div>

      {signIn.isError ? (
        <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          Incorrect email or password.
        </p>
      ) : null}

      <button type="submit" disabled={signIn.isPending} className={buttonStyles}>
        {signIn.isPending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}