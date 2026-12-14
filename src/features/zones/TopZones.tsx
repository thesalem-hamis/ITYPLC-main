import { Trophy } from 'lucide-react'

import { cn } from '@/lib/utils'
import { percent, type ZoneOverviewRow } from './zoneUtils'

const rankStyle = [
  'bg-amber-400 text-white',
  'bg-slate-400 text-white',
  'bg-orange-400 text-white',
  'bg-muted text-muted-foreground',
  'bg-muted text-muted-foreground',
]

interface TopZonesProps {
  rows: ZoneOverviewRow[]
  /** Confirmed Espees by zone id, from the existing allocation overview (may still be loading) */
  confirmedByZone: Map<string, number>
  loading: boolean
  onViewAll: () => void
}

/** The five zones with the most registrations, with their paid rate and confirmed Espees. */
export function TopZones({ rows, confirmedByZone, loading, onViewAll }: TopZonesProps) {
  const top = [...rows].filter((r) => r.registrations > 0).sort((a, b) => b.registrations - a.registrations).slice(0, 25)

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-[0_8px_32px_rgb(20_23_43/0.05)] sm:p-6" aria-labelledby="top-zones-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="top-zones-title" className="flex items-center gap-2.5 text-base font-bold">
          <span className="grid size-9 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
            <Trophy size={18} aria-hidden />
          </span>
          Top performing zones
        </h2>
        <button type="button" onClick={onViewAll} className="text-xs font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          View all →
        </button>
      </div>

      {loading ? (
        <div aria-hidden className="mt-4 grid gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-xl bg-muted/50" />
          ))}
        </div>
      ) : top.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No registrations yet.</p>
      ) : (
        <div className="max-h-80 overflow-y-auto">
          <ol className="mt-4 divide-y divide-border">
            {top.map((zone, index) => {
              const rate = percent(zone.paid, zone.registrations)
              const confirmed = confirmedByZone.get(zone.id)
              return (
                <li key={zone.id} className="flex items-center gap-3 py-3">
                  <span className={cn('grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold', rankStyle[index])}>{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{zone.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {zone.zoneIdCode}
                      {confirmed !== undefined ? ` · ${confirmed.toLocaleString()} Espees confirmed` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300" title="Share of registrations that are paid">
                    {rate}% paid
                  </span>
                  <span className="w-14 shrink-0 text-right text-sm font-bold tabular-nums">{zone.registrations.toLocaleString()}</span>
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </section>
  )
}
