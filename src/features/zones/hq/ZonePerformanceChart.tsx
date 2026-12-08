import { ChartColumn } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { BLUE, NAVY, PINK } from '@/features/auth/authStyles'
import type { DailyPoint, HqSummary } from '@/features/dashboard/hq/hqApi'
import { compact, niceTicks } from '@/features/dashboard/hq/hqMetrics'
import { PanelHeading, panelClass, panelLinkClass } from '@/features/dashboard/hq/PanelHeading'

const W = 640
const H = 240
const L = 44
const R = 16
const T = 14
const B = 30
const PLOT_W = W - L - R
const PLOT_H = H - T - B
const GREEN = '#10b981'

const SERIES = [
  { key: 'registered', label: 'Registrations', color: BLUE },
  { key: 'paid', label: 'Paid', color: GREEN },
  { key: 'unpaid', label: 'Unpaid', color: PINK },
] as const

const dayLabel = (day: string, long = false) =>
  new Date(`${day}T00:00:00`).toLocaleDateString(undefined, long ? { weekday: 'short', day: 'numeric', month: 'short' } : { month: 'short', day: 'numeric' })

function smooth(points: readonly (readonly [number, number])[]) {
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
  summary: HqSummary | undefined
  loading: boolean
  failed: boolean
}

/** Running totals over the last 30 days. Today's totals are exact; earlier days are worked back from the daily changes. */
export function ZonePerformanceChart({ days, summary, loading, failed }: Props) {
  const gradient = `zperf-${useId().replace(/:/g, '')}`
  const svgRef = useRef<SVGSVGElement>(null)
  const [active, setActive] = useState<number | null>(null)

  const data = useMemo(() => {
    if (!days || !summary) return []
    const window = days.slice(-30)
    let registered = Math.max(summary.registered - window.reduce((sum, d) => sum + d.registered, 0), 0)
    let paid = Math.max(summary.paid - window.reduce((sum, d) => sum + d.paid, 0), 0)
    return window.map((d) => {
      registered += d.registered
      paid += d.paid
      return { day: d.day, registered, paid, unpaid: Math.max(registered - paid, 0) }
    })
  }, [days, summary])

  const ready = data.length >= 2
  const ticks = niceTicks(Math.max(...data.map((p) => p.registered), 4))
  const top = ticks.at(-1) ?? 1
  const x = (i: number) => L + (i / Math.max(data.length - 1, 1)) * PLOT_W
  const y = (value: number) => T + PLOT_H - (value / top) * PLOT_H
  const line = (key: (typeof SERIES)[number]['key']) => data.map((p, i) => [x(i), y(p[key])] as const)
  const labelIndexes = [...new Set(Array.from({ length: 5 }, (_, i) => Math.round((i * (data.length - 1)) / 4)))]

  function onMove(clientX: number) {
    const svg = svgRef.current
    if (!svg || !ready) return
    const rect = svg.getBoundingClientRect()
    const index = Math.round(((((clientX - rect.left) / rect.width) * W - L) / PLOT_W) * (data.length - 1))
    setActive(Math.min(Math.max(index, 0), data.length - 1))
  }

  const current = active === null ? null : data[active]

  return (
    <section aria-labelledby="zperf-heading" className={panelClass}>
      <PanelHeading id="zperf-heading" icon={ChartColumn} title="Zone Performance Overview">
        <Link to={paths.admin.root} className={panelLinkClass} style={{ color: BLUE }}>View dashboard →</Link>
      </PanelHeading>

      <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5"><span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: s.color }} />{s.label}</li>
        ))}
        <li className="ml-auto">Last 30 days, all zones</li>
      </ul>

      {failed ? <p role="alert" className="mt-5 text-sm text-destructive">The performance chart could not be loaded.</p> : null}
      {loading ? <p className="mt-5 text-sm text-muted-foreground">Loading chart…</p> : null}

      {ready ? (
        <div className="relative mt-3">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Line chart of total registrations, paid and unpaid delegates over the last 30 days. Today: ${data.at(-1)!.registered.toLocaleString()} registered, ${data.at(-1)!.paid.toLocaleString()} paid, ${data.at(-1)!.unpaid.toLocaleString()} unpaid.`}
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
              <text key={data[i].day} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="fill-muted-foreground text-[11px]">{dayLabel(data[i].day)}</text>
            ))}
            <path d={`${smooth(line('registered'))} L${x(data.length - 1)},${T + PLOT_H} L${x(0)},${T + PLOT_H} Z`} fill={`url(#${gradient})`} />
            {SERIES.map((s) => (
              <path key={s.key} d={smooth(line(s.key))} fill="none" stroke={s.color} strokeWidth="2.25" strokeLinecap="round" />
            ))}
            {active !== null ? (
              <g>
                <line x1={x(active)} x2={x(active)} y1={T} y2={T + PLOT_H} className="stroke-border" />
                {SERIES.map((s) => (
                  <circle key={s.key} cx={x(active)} cy={y(data[active][s.key])} r="4.5" fill="white" stroke={s.color} strokeWidth="2.25" />
                ))}
              </g>
            ) : (
              <g>
                {SERIES.map((s) => (
                  <circle key={s.key} cx={x(data.length - 1)} cy={y(data.at(-1)![s.key])} r="4" fill="white" stroke={s.color} strokeWidth="2.25" />
                ))}
              </g>
            )}
          </svg>

          {current ? (
            <div aria-hidden className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl border border-border bg-white px-3 py-2 text-xs shadow-md" style={{ left: `${Math.min(Math.max((x(active!) / W) * 100, 16), 84)}%` }}>
              <p className="font-semibold" style={{ color: NAVY }}>{dayLabel(current.day, true)}</p>
              {SERIES.map((s) => (
                <p key={s.key} className="flex items-center gap-1.5 tabular-nums"><span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />{current[s.key].toLocaleString()} {s.label.toLowerCase()}</p>
              ))}
            </div>
          ) : null}

          <table className="sr-only">
            <caption>Running totals over the last 30 days</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">Registrations</th><th scope="col">Paid</th><th scope="col">Unpaid</th></tr></thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.day}><th scope="row">{dayLabel(p.day, true)}</th><td>{p.registered}</td><td>{p.paid}</td><td>{p.unpaid}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}
