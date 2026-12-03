import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PortalSkeleton } from '@/components/shared/PortalSkeleton'
import { useAuth } from '@/lib/auth-context'
import type { AppRole } from '@/types/domain'

interface RequireRoleProps {
  /** Roles allowed to view the wrapped routes. */
  allow: AppRole[]
  children: ReactNode
}

/**
 * Guards a subtree by role. While the session is loading it shows a skeleton of the portal
 * (avoids a flash of protected content). Unauthenticated users are sent to the
 * matching login page; authenticated users with the wrong role are sent to
 * their own portal.
 */
export function RequireRole({ allow, children }: RequireRoleProps) {
  const { session, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return <PortalSkeleton tone={allow[0] === 'hq_admin' ? 'blue' : 'pink'} />
  }

  if (!session) {
    const loginPath =
      allow[0] === 'hq_admin' ? paths.admin.login : paths.zone.login
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />
  }
  if (!profile) {
    // Signed in but not linked to a profile: send them back to the matching login
    // rather than the public home page.
    const loginPath = allow[0] === 'hq_admin' ? paths.admin.login : paths.zone.login
    return <Navigate to={loginPath} replace />
  }

  if (!allow.includes(profile.role)) {
    return (
      <Navigate to={profile.role === 'hq_admin' ? paths.admin.root : paths.zone.root} replace />
    )
  }

  return <>{children}</>
}