import { LogOut } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { fetchZoneName } from './api'
import { useAuth } from './useAuth'

export function AccountMenu() {
  const auth = useAuth()
  const zoneId = auth.status === 'ready' ? auth.profile.zone_id : null
  const zone = useQuery({ queryKey: ['zone-name', zoneId], queryFn: () => fetchZoneName(zoneId as number), enabled: zoneId !== null, staleTime: Infinity })

  if (auth.status !== 'ready') return null
  const subtitle = auth.profile.role === 'hq_admin' ? 'HQ administrator' : (zone.data ?? 'Zone staff')

  return (
    <div className="mt-6 border-t border-border pt-4 md:mt-auto">
      <p className="text-sm font-semibold">{auth.profile.full_name}</p>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
      <button
        type="button"
        onClick={() => void auth.signOut()}
        className="mt-3 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <LogOut aria-hidden className="size-4" />
        Sign out
      </button>
    </div>
  )
}