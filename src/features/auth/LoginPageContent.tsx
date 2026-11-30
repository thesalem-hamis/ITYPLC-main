// import { Navigate, useLocation } from 'react-router-dom'
// import { AuthShell } from './AuthShell'
// import { LoginForm } from './LoginForm'
// import { roleHome } from './roleHome'
// import { useAuth } from './useAuth'

// interface LoginPageContentProps {
//   title: string
//   description: string
// }

// export function LoginPageContent({ title, description }: LoginPageContentProps) {
//   const auth = useAuth()
//   const location = useLocation()

//   if (auth.status === 'ready') {
//     const home = roleHome(auth.profile.role)
//     const from = (location.state as { from?: string } | null)?.from
//     // Only return to where the user came from if it is inside their own portal.
//     return <Navigate to={from && from.startsWith(home) ? from : home} replace />
//   }

//   if (auth.status === 'no-access') {
//     return (
//       <AuthShell title="No access" description="You are signed in, but this account has not been set up for the ITYPLC portal. Ask HQ to provision it.">
//         <button type="button" onClick={() => void auth.signOut()} className="rounded-full border border-white/70 bg-white/50 px-6 py-3 text-sm font-semibold">
//           Sign out
//         </button>
//       </AuthShell>
//     )
//   }

//   return (
//     <AuthShell title={title} description={description}>
//       <LoginForm />
//     </AuthShell>
//   )
// }
import { Navigate, useLocation } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import type { AuthVariant } from './authVariants'
import { LoginForm } from './LoginForm'
import { roleHome } from './roleHome'
import { useAuth } from './useAuth'

interface LoginPageContentProps {
  title: string
  description: string
  variant: AuthVariant
}

export function LoginPageContent({ title, description, variant }: LoginPageContentProps) {
  const auth = useAuth()
  const location = useLocation()

  if (auth.status === 'ready') {
    const home = roleHome(auth.profile.role)
    const from = (location.state as { from?: string } | null)?.from
    // Only return to where the user came from if it is inside their own portal.
    return <Navigate to={from && from.startsWith(home) ? from : home} replace />
  }

  if (auth.status === 'no-access') {
    return (
      <AuthShell
        variant={variant}
        title="No access"
        description="You are signed in, but this account has not been set up for the ITYPLC portal. Ask HQ to provision it."
      >
        <button
          type="button"
          onClick={() => void auth.signOut()}
          className="rounded-full border border-border bg-white px-6 py-3 text-sm font-semibold transition-colors hover:bg-muted"
        >
          Sign out
        </button>
      </AuthShell>
    )
  }

  return (
    <AuthShell variant={variant} title={title} description={description}>
      <LoginForm />
    </AuthShell>
  )
}