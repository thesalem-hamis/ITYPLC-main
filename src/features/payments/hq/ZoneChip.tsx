import type { ReactNode } from 'react'

import { NAVY } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'

const AVATAR = ['bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700', 'bg-emerald-100 text-emerald-700', 'bg-orange-100 text-orange-700']

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter((word) => word.toUpperCase() !== 'ZONE')
  const letters = words.length > 1 ? `${words[0][0]}${words[1][0]}` : (words[0] ?? name).slice(0, 2)
  return letters.toUpperCase() || '?'
}

/** Coloured initials avatar plus the zone name, the same identity block the Zones and Delegates tables use. */
export function ZoneChip({ id, name, sub, className, wrap }: { id: string; name: string; sub?: ReactNode; className?: string; wrap?: boolean }) {
  const tone = AVATAR[[...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR.length]
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold', tone)}>
        {initialsOf(name)}
      </span>
      <span className="min-w-0">
        <span className={cn('block font-semibold', wrap ? 'leading-tight break-words' : 'truncate')} style={{ color: NAVY }} title={name}>{name}</span>
        {sub ? <span className="mt-0.5 block truncate text-xs text-muted-foreground" title={typeof sub === 'string' ? sub : undefined}>{sub}</span> : null}
      </span>
    </div>
  )
}

