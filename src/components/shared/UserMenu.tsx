import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'

import { useAuth } from '@/lib/auth-context'

/**
 * Shows the signed-in user and a sign-out button. Rendered in the admin and
 * zone portal headers.
 */
export function UserMenu() {
  const { session, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const onSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const email = session?.user?.email ?? 'Signed in'
  const roleLabel = profile?.role === 'hq_admin' ? 'HQ Admin' : 'Zone Admin'
  const name = profile?.display_name?.trim()

  return (
    <div className="flex items-center gap-3 border-t border-border pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-4">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{name || email}</p>
        <p className="truncate text-xs text-muted-foreground">{name ? email : roleLabel}</p>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-accent hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut size={16} strokeWidth={1.8} aria-hidden />
      </button>
    </div>
  )
}