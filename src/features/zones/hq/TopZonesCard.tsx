import { Trophy } from 'lucide-react'

import { BLUE, NAVY } from '@/features/auth/authStyles'
import { PanelHeading, panelClass, panelLinkClass } from '@/features/dashboard/hq/PanelHeading'
import { cn } from '@/lib/utils'
import type { ZoneSummary } from './zoneData'

const RANK = ['bg-amber-400 text-white', 'bg-slate-400 text-white', 'bg-orange-400 text-white']
const rateTone = (rate: number) => (rate >= 80 ? 'bg-emerald-50 text-emerald-700' : rate >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700')

interface Props {
  rows: ZoneSummary[] | undefined
  loading: boolean
  failed: boolean
  /** Jump the table to the zones with the most registrations */
  onViewAll: () => void
}

export function TopZonesCard({ rows, loading, failed, onViewAll }: Props) {
  const top = [...(rows ?? [])].filter((row) => row.registered > 0).sort((a, b) => b.registered - a.registered).slice(0, 25)

  return (
    <section aria-labelledby="topz-heading" className={panelClass}>
      <PanelHeading id="topz-heading" icon={Trophy} title="Top Performing Zones">
        <button type="button" onClick={onViewAll} className={cn(panelLinkClass)} style={{ color: BLUE }}>
          View All →
        </button>
      </PanelHeading>

      {failed ? <p role="alert" className="mt-5 text-sm text-destructive">Zone performance could not be loaded.</p> : null}
      {loading ? <p className="mt-5 text-sm text-muted-foreground">Loading zones…</p> : null}
      {rows && top.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">No registrations yet.</p> : null}

      {top.length > 0 ? (
        <div className="mt-4 max-h-80 overflow-y-auto">
          <ol className="divide-y divide-border">
            {top.map((row, index) => (
              <li key={row.zone.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3.5 first:pt-1">
                <span aria-hidden className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold', RANK[index] ?? 'bg-muted text-muted-foreground')}>{index + 1}</span>
                <p className="min-w-0 flex-1 basis-32 truncate text-sm font-semibold" style={{ color: NAVY }} title={row.zone.name}>{row.zone.name}</p>
                <div className="flex items-center gap-4 text-sm max-sm:basis-full max-sm:pl-9">
                  <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums', rateTone(row.rate))} title="Share of registered delegates who have paid">{row.rate}%</span>
                  <span className="min-w-12 text-right font-semibold tabular-nums" title="Registrations">{row.registered.toLocaleString()}</span>
                  <span className="min-w-24 text-right tabular-nums text-muted-foreground" title="Espees HQ has confirmed from this zone">{row.espees.toLocaleString()} Espees</span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  )
}
