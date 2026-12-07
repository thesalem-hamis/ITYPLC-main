import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type BadgeTone = 'green' | 'amber' | 'blue' | 'red'

const badgeTones: Record<BadgeTone, string> = {
  green: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  amber: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  blue: 'bg-sky-500/15 text-sky-800 dark:text-sky-300',
  red: 'bg-red-500/15 text-red-700 dark:text-red-300',
}

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap', badgeTones[tone])}>{children}</span>
}

export function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'rounded-2xl border px-4 py-3 text-sm',
        tone === 'success'
          ? 'border-emerald-600/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
          : 'border-destructive/30 bg-destructive/5 text-destructive',
      )}
    >
      {children}
    </p>
  )
}

export function PanelHeader({ title, description, children }: { title: string; description?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
      <div>
        <h2 className="font-semibold">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </div>
  )
}