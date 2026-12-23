import { AlertCircle, CheckCircle2, Clock3, Info, Users, type LucideIcon } from 'lucide-react'

import { NAVY } from '@/features/auth/authStyles'
import type { PassStatus } from './status'

const CARDS: { key: 'all' | PassStatus; label: string; note: string; icon: LucideIcon; card: string; tile: string; dot: string; text: string }[] = [
  { key: 'all', label: 'Eligible Delegates', note: 'Paid and registered', icon: Users, card: 'from-blue-50', tile: 'bg-blue-100 text-blue-600', dot: 'bg-blue-400', text: 'text-blue-700/80' },
  { key: 'issued', label: 'Issued', note: 'Kings Pass sent', icon: CheckCircle2, card: 'from-emerald-50', tile: 'bg-emerald-100 text-emerald-600', dot: 'bg-emerald-400', text: 'text-emerald-700/80' },
  { key: 'pending', label: 'Pending', note: 'Waiting to be issued', icon: Clock3, card: 'from-amber-50', tile: 'bg-amber-100 text-amber-600', dot: 'bg-amber-400', text: 'text-amber-700/80' },
  { key: 'failed', label: 'Failed', note: 'Rejected by the API', icon: AlertCircle, card: 'from-rose-50', tile: 'bg-rose-100 text-rose-600', dot: 'bg-rose-400', text: 'text-rose-700/80' },
  { key: 'attention', label: 'Needs Attention', note: 'Details to fix', icon: Info, card: 'from-violet-50', tile: 'bg-violet-100 text-violet-600', dot: 'bg-violet-400', text: 'text-violet-700/80' },
]

export function KingsPassStatStrip({ count }: { count: (key: 'all' | PassStatus) => number | undefined }) {
  return (
    <div className="@container">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border @2xl:grid-cols-3 @5xl:grid-cols-5">
        {CARDS.map(({ key, label, note, icon: Icon, card, tile, dot, text }) => (
          <div key={key} className={`flex min-w-0 items-center gap-2.5 bg-gradient-to-br ${card} to-white px-3 py-3 last:col-span-2 @2xl:gap-3 @2xl:px-4 @2xl:py-4 @5xl:last:col-span-1`}>
            <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-xl @2xl:size-12 @2xl:rounded-2xl ${tile}`}>
              <Icon className="size-5 @2xl:size-6" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <dt className="truncate text-[11px] font-medium text-muted-foreground @2xl:text-sm">{label}</dt>
              <dd className="mt-0.5 font-display text-lg leading-none font-bold tabular-nums @2xl:text-3xl" style={{ color: NAVY }}>{count(key)?.toLocaleString() ?? '—'}</dd>
              <dd className={`mt-1.5 flex items-center gap-1.5 text-[10px] @2xl:text-xs ${text}`}>
                <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${dot}`} />
                <span className="truncate">{note}</span>
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </div>
  )
}