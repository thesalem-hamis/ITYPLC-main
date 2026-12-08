import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { NAVY } from '@/features/auth/authStyles'

export const cardClass = 'min-w-0 rounded-2xl border border-border bg-white'

/** Icon tile, title and a one-line explanation, with an optional link or button on the right. */
export function CardHeading({ id,  title, subtitle, children }: { id: string; icon: LucideIcon; title: string; subtitle: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="flex items-start gap-3">
        {/* <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <Icon className="size-[22px]" strokeWidth={1.9} />
        </span> */}
        <div>
          <h2 id={id} className="font-display text-base font-bold sm:text-lg" style={{ color: NAVY }}>
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-[13px]">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  )
}
