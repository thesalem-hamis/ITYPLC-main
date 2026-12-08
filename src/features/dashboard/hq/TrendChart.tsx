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

/** Same timing as recharts' default area animation, so this chart draws in like Registration Trends. */
const DRAW_MS = 1500
const DOTS_DELAY_MS = 1250

const RANGES = [
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
  { days: 90, label: '90D' },
] as const

const parseDay = (day: string) => new Date(`${day}T00:00:00`)

/**
 * Monotone cubic curve (what recharts calls type="monotone"): smooth through every point,
 * and never dips or overshoots between them.
 */
function smoothPath(points: readonly (readonly [number, number])[]): string {
  const n = points.length
  if (n === 0) return ''
  if (n === 1) return `M${points[0][0]},${points[0][1]}`

  const dx: number[] = []
  const slope: number[] = []
  for (let i = 0; i < n - 1; i++) {
    dx.push(points[i + 1][0] - points[i][0])
    slope.push((points[i + 1][1] - points[i][1]) / (dx[i] || 1))
  }

  const tangent: number[] = new Array(n)
  tangent[0] = slope[0]
  tangent[n - 1] = slope[n - 2]
  for (let i = 1; i < n - 1; i++) {
    tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2
  }

  // Fritsch–Carlson limiter: keeps each segment monotone.
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      tangent[i] = 0
      tangent[i + 1] = 0
      continue
    }
    const a = tangent[i] / slope[i]
    const b = tangent[i + 1] / slope[i]
    const s = a * a + b * b
    if (s > 9) {
      const k = 3 / Math.sqrt(s)
      tangent[i] = k * a * slope[i]
      tangent[i + 1] = k * b * slope[i]
    }
  }

  let d = `M${points[0][0]},${points[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = points[i]
    const [x1, y1] = points[i + 1]
    const third = dx[i] / 3
    d += ` C${x0 + third},${y0 + tangent[i] * third} ${x1 - third},${y1 - tangent[i + 1] * third} ${x1},${y1}`
  }
  return d
}

interface Props {
  days: DailyPoint[] | undefined
  loading: boolean
  failed: boolean
}

export function TrendChart({ days, loading, failed }: Props) {
  // Letters and digits only, so the id is safe in url(#…) and in a CSS class name whatever React's id format is.
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const gradient = `trend-${uid}`
  const reveal = `trend-reveal-${uid}`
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
              {/* Draw-in: a clip that opens left to right with the same duration and easing as recharts' default area animation. It restarts whenever the range changes. */}
              <style>{`
                @keyframes ${reveal}-wipe { from { width: 0 } to { width: ${W}px } }
                @keyframes ${reveal}-fade { from { opacity: 0 } to { opacity: 1 } }
                .${reveal}-clip { animation: ${reveal}-wipe ${DRAW_MS}ms ease both }
                .${reveal}-dots { animation: ${reveal}-fade 0.3s ease-out ${DOTS_DELAY_MS}ms both }
                @media (prefers-reduced-motion: reduce) { .${reveal}-clip, .${reveal}-dots { animation: none } }
              `}</style>
              <clipPath id={reveal}>
                <rect key={range} className={`${reveal}-clip`} x={0} y={0} width={W} height={H} />
              </clipPath>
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

            <g clipPath={`url(#${reveal})`}>
              <path d={`${smoothPath(registered)} L${x(data.length - 1)},${T + PLOT_H} L${x(0)},${T + PLOT_H} Z`} fill={`url(#${gradient})`} />
              <path d={smoothPath(paid)} fill="none" stroke={PINK} strokeWidth="2" strokeLinecap="round" strokeOpacity="0.85" />
              <path d={smoothPath(registered)} fill="none" stroke={BLUE} strokeWidth="2.25" strokeLinecap="round" />
            </g>

            {markers ? (
              <g key={range} className={`${reveal}-dots`}>
                {data.map((p, i) => (
                  <g key={p.day}>
                    <circle cx={registered[i][0]} cy={registered[i][1]} r="3.5" fill="white" stroke={BLUE} strokeWidth="2" />
                    <circle cx={paid[i][0]} cy={paid[i][1]} r="3" fill="white" stroke={PINK} strokeWidth="1.75" />
                  </g>
                ))}
              </g>
            ) : null}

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