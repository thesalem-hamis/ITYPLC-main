import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { AuthShell } from './AuthShell'
import { useAuth } from './useAuth'
import { roleHome } from './roleHome'
import type { AppRole } from '@/types/domain'

interface ProtectedRouteProps {
  role: AppRole
  loginPath: string
}

// UX guard only. The real enforcement is Row Level Security in the database: a user who
// bypasses this component still cannot read or change anything they are not entitled to.
export function ProtectedRoute({ role, loginPath }: ProtectedRouteProps) {
  const auth = useAuth()
  const location = useLocation()

  switch (auth.status) {
    case 'loading':
      return (
        <AuthShell title="Checking your session">
          <p role="status" className="text-muted-foreground">
            One moment…
          </p>
        </AuthShell>
      )
    case 'signed-out':
      return <Navigate to={loginPath} replace state={{ from: location.pathname }} />
    case 'error':
      return (
        <AuthShell title="We could not load your account">
          <button type="button" onClick={auth.retryProfile} className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
            Try again
          </button>
        </AuthShell>
      )
    case 'no-access':
      return (
        <AuthShell title="No access" description="You are signed in, but this account has not been set up for the ITYPLC portal. Ask HQ to provision it.">
          <button type="button" onClick={() => void auth.signOut()} className="rounded-full border border-white/70 bg-white/50 px-6 py-3 text-sm font-semibold">
            Sign out
          </button>
        </AuthShell>
      )
    case 'ready':
      return auth.profile.role === role ? <Outlet /> : <Navigate to={roleHome(auth.profile.role)} replace />
  }
}