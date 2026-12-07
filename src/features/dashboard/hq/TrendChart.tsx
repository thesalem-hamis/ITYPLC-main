import { ChartColumn } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'

import { BLUE, PINK } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import type { DailyPoint } from './hqApi'
import { compact, niceTicks } from './hqMetrics'
import { PanelHeading, panelClass } from './PanelHeading'

const W = 640
const H = 250
const L = 40
const R = 16
const T = 14
const B = 30
const PLOT_W = W - L - R
const PLOT_H = H - T - B

const RANGES = [
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
  { days: 90, label: '90D' },
] as const

const parseDay = (day: string) => new Date(`${day}T00:00:00`)

function smoothPath(points: readonly (readonly [number, number])[]): string {
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${x},${y}`
      const [px, py] = points[i - 1]
      const mid = (px + x) / 2
      return `C${mid},${py} ${mid},${y} ${x},${y}`
    })
    .join(' ')
}

interface Props {
  days: DailyPoint[] | undefined
  loading: boolean
  failed: boolean
}

export function TrendChart({ days, loading, failed }: Props) {
  const gradient = `trend-${useId().replace(/:/g, '')}`
  const svgRef = useRef<SVGSVGElement>(null)
  const [range, setRange] = useState<(typeof RANGES)[number]['days']>(30)
  const [active, setActive] = useState<number | null>(null)

  const data = useMemo(() => (days ?? []).slice(-range), [days, range])
  const ready = data.length >= 2
  const markers = data.length <= 8
  const label = (day: string, long = false) =>
    parseDay(day).toLocaleDateString(undefined, long ? { weekday: 'short', day: 'numeric', month: 'short' } : range === 7 ? { weekday: 'short' } : { month: 'short', day: 'numeric' })

  const ticks = niceTicks(Math.max(...data.map((p) => Math.max(p.registered, p.paid)), 4))
  const top = ticks.at(-1) ?? 1
  const x = (i: number) => L + (i / Math.max(data.length - 1, 1)) * PLOT_W
  const y = (value: number) => T + PLOT_H - (value / top) * PLOT_H
  const registered = data.map((p, i) => [x(i), y(p.registered)] as const)
  const paid = data.map((p, i) => [x(i), y(p.paid)] as const)

  // About six evenly spaced labels, or every day on the short range.
  const labelIndexes = markers ? data.map((_, i) => i) : [...new Set(Array.from({ length: 6 }, (_, i) => Math.round((i * (data.length - 1)) / 5)))]

  const totals = data.reduce((sum, p) => ({ registered: sum.registered + p.registered, paid: sum.paid + p.paid }), { registered: 0, paid: 0 })

  function onMove(clientX: number) {
    const svg = svgRef.current
    if (!svg || !ready) return
    const rect = svg.getBoundingClientRect()
    const index = Math.round((((clientX - rect.left) / rect.width) * W - L) / PLOT_W * (data.length - 1))
    setActive(Math.min(Math.max(index, 0), data.length - 1))
  }

  const current = active === null ? null : data[active]
  const tooltipLeft = active === null ? 0 : Math.min(Math.max((x(active) / W) * 100, 15), 85)

  return (
    <section aria-labelledby="trend-heading" className={panelClass}>
      <PanelHeading id="trend-heading" icon={ChartColumn} title="Registration Trends">
        <div role="group" aria-label="Date range" className="inline-flex rounded-full bg-muted/60 p-1">
          {RANGES.map((item) => (
            <button
              key={item.days}
              type="button"
              aria-pressed={range === item.days}
              onClick={() => { setRange(item.days); setActive(null) }}
              className={cn(
                'rounded-full px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                range === item.days ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </PanelHeading>

      {ready ? (
        <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: BLUE }} />{totals.registered.toLocaleString()} registered</span>
          <span className="flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: PINK }} />{totals.paid.toLocaleString()} paid</span>
        </p>
      ) : null}

      {failed ? <p role="alert" className="mt-6 text-sm text-destructive">The registration trend could not be loaded.</p> : null}
      {loading ? <p className="mt-6 text-sm text-muted-foreground">Loading trend…</p> : null}

      {ready ? (
        <div className="relative mt-3">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Line chart of new registrations and payments per day over the last ${range} days. ${totals.registered} registered and ${totals.paid} paid in this period. A table of the values follows.`}
            className="h-auto w-full touch-pan-y select-none"
            onPointerMove={(event) => onMove(event.clientX)}
            onPointerLeave={() => setActive(null)}
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={BLUE} stopOpacity="0.12" />
                <stop offset="100%" stopColor={BLUE} stopOpacity="0" />
              </linearGradient>
            </defs>

            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={L} x2={W - R} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeOpacity={tick === 0 ? 1 : 0.6} />
                <text x={L - 10} y={y(tick) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">{compact(tick)}</text>
              </g>
            ))}
            {labelIndexes.map((i) => (
              <text key={data[i].day} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="fill-muted-foreground text-[11px]">
                {label(data[i].day)}
              </text>
            ))}

            <path d={`${smoothPath(registered)} L${x(data.length - 1)},${T + PLOT_H} L${x(0)},${T + PLOT_H} Z`} fill={`url(#${gradient})`} />
            <path d={smoothPath(paid)} fill="none" stroke={PINK} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
            <path d={smoothPath(registered)} fill="none" stroke={BLUE} strokeWidth="2.25" strokeLinecap="round" />

            {markers
              ? data.map((p, i) => (
                  <g key={p.day}>
                    <circle cx={registered[i][0]} cy={registered[i][1]} r="3.5" fill="white" stroke={BLUE} strokeWidth="2" />
                    <circle cx={paid[i][0]} cy={paid[i][1]} r="3" fill="white" stroke={PINK} strokeWidth="1.75" />
                  </g>
                ))
              : null}

            {active !== null ? (
              <g>
                <line x1={x(active)} x2={x(active)} y1={T} y2={T + PLOT_H} className="stroke-border" />
                <circle cx={registered[active][0]} cy={registered[active][1]} r="4.5" fill="white" stroke={BLUE} strokeWidth="2.25" />
                <circle cx={paid[active][0]} cy={paid[active][1]} r="4" fill="white" stroke={PINK} strokeWidth="2" />
              </g>
            ) : null}
          </svg>

          {current ? (
            <div aria-hidden className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl border border-border bg-white px-3 py-2 text-xs shadow-md" style={{ left: `${tooltipLeft}%` }}>
              <p className="font-semibold">{label(current.day, true)}</p>
              <p className="mt-0.5 flex items-center gap-1.5 tabular-nums"><span className="size-2 rounded-full" style={{ backgroundColor: BLUE }} />{current.registered.toLocaleString()} registered</p>
              <p className="flex items-center gap-1.5 tabular-nums"><span className="size-2 rounded-full" style={{ backgroundColor: PINK }} />{current.paid.toLocaleString()} paid</p>
            </div>
          ) : null}

          <table className="sr-only">
            <caption>New registrations and payments per day</caption>
            <thead>
              <tr><th scope="col">Date</th><th scope="col">Registered</th><th scope="col">Paid</th></tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.day}><th scope="row">{label(p.day, true)}</th><td>{p.registered}</td><td>{p.paid}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}