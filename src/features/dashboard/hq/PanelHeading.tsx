import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { BLUE, NAVY } from '@/features/auth/authStyles'

/** The white card every HQ panel sits in: one hairline border, no tint, no shadow. */
export const panelClass = 'min-w-0 rounded-2xl border border-border bg-white p-4 sm:p-6'

interface Props {
  id: string
  icon: LucideIcon
  title: string
  /** Right-hand slot: a link or a small control */
  children?: ReactNode
}

export function PanelHeading({ id, icon: Icon, title, children }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 id={id} className="flex items-center gap-2.5 font-display text-base font-bold sm:text-lg" style={{ color: NAVY }}>
        <Icon size={18} strokeWidth={1.8} aria-hidden className="shrink-0" style={{ color: BLUE }} />
        {title}
      </h2>
      {children}
    </div>
  )
}

export const panelLinkClass = 'shrink-0 text-xs font-semibold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
