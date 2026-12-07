import { useId, useState } from 'react'
import { BarChart3 } from 'lucide-react'

import type { PerformancePoint } from './api'

const SERIES = [
  { key: 'registrations', label: 'Registrations', color: '#2a45e6' },
  { key: 'paid', label: 'Paid', color: '#10b981' },
  { key: 'unpaid', label: 'Unpaid', color: '#d6168f' },
] as const

const W = 640
const H = 230
const PAD = { top: 14, right: 16, bottom: 28, left: 44 }

function niceMax(value: number): number {
  if (value <= 4) return 4
  const pow = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s * 4 >= value) ?? pow * 10
  return step * 4
}

const dayLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })

interface ZonePerformanceChartProps {
  points: PerformancePoint[] | undefined
  loading: boolean
  error: boolean
}

/** Cumulative registrations / paid / unpaid across the chosen range. Plain SVG, no chart library needed. */
export function ZonePerformanceChart({ points, loading, error }: ZonePerformanceChartProps) {
  const gradientId = useId()
  const [hover, setHover] = useState<number | null>(null)

  const data = points ?? []
  const max = niceMax(Math.max(0, ...data.map((p) => p.registrations)))
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (data.length > 1 ? (plotW * i) / (data.length - 1) : plotW / 2)
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i)

  const path = (key: (typeof SERIES)[number]['key']) =>
    data.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')

  const registrationsPath = path('registrations')
  const area = data.length
    ? `${registrationsPath} L${x(data.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`
    : ''

  const active = hover === null ? null : data[hover]

  return (
    <section className="rounded-3xl border border-border bg-card p-5 shadow-[0_8px_32px_rgb(20_23_43/0.05)] sm:p-6" aria-labelledby="zone-perf-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="zone-perf-title" className="flex items-center gap-2.5 text-base font-bold">
          <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
            <BarChart3 size={18} aria-hidden />
          </span>
          Zone performance overview
        </h2>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mt-4">
        {loading ? (
          <div aria-hidden className="h-56 animate-pulse rounded-2xl bg-muted/50" />
        ) : error ? (
          <p role="alert" className="grid h-56 place-items-center text-sm text-destructive">
            The performance chart could not be loaded.
          </p>
        ) : data.length === 0 ? (
          <p className="grid h-56 place-items-center text-sm text-muted-foreground">No registrations in this date range.</p>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${W} ${H}`}
              role="img"
              aria-label="Line chart of cumulative registrations, paid and unpaid across the selected dates"
              className="h-auto w-full"
              onPointerLeave={() => setHover(null)}
              onPointerMove={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                const px = ((event.clientX - rect.left) / rect.width) * W
                let nearest = 0
                data.forEach((_, i) => {
                  if (Math.abs(x(i) - px) < Math.abs(x(nearest) - px)) nearest = i
                })
                setHover(nearest)
              }}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2a45e6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#2a45e6" stopOpacity="0" />
                </linearGradient>
              </defs>

              {ticks.map((t) => (
                <g key={t}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="stroke-border" strokeDasharray={t === 0 ? undefined : '3 4'} />
                  <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
                    {Math.round(t).toLocaleString()}
                  </text>
                </g>
              ))}

              {data.map((p, i) => (
                <text key={p.date.toISOString()} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'} className="fill-muted-foreground text-[11px]">
                  {dayLabel.format(p.date)}
                </text>
              ))}

              <path d={area} fill={`url(#${gradientId})`} />
              {SERIES.map((s) => (
                <path key={s.key} d={path(s.key)} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
              ))}
              {SERIES.map((s) =>
                data.map((p, i) => <circle key={`${s.key}-${i}`} cx={x(i)} cy={y(p[s.key])} r={hover === i ? 5 : 3.5} fill="var(--card)" stroke={s.color} strokeWidth={2} />),
              )}
              {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={y(0)} className="stroke-border" />}
            </svg>

            {active && hover !== null && (
              <div
                className="pointer-events-none absolute top-2 z-10 w-40 rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-lg"
                style={{ left: `clamp(0px, calc(${(x(hover) / W) * 100}% - 5rem), calc(100% - 10rem))` }}
              >
                <p className="font-semibold">{dayLabel.format(active.date)}</p>
                {SERIES.map((s) => (
                  <p key={s.key} className="mt-1 flex items-center justify-between gap-2 text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                      {s.label}
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">{active[s.key].toLocaleString()}</span>
                  </p>
                ))}
              </div>
            )}

            <table className="sr-only">
              <caption>Cumulative registrations by date</caption>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Registrations</th>
                  <th>Paid</th>
                  <th>Unpaid</th>
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.date.toISOString()}>
                    <td>{dayLabel.format(p.date)}</td>
                    <td>{p.registrations}</td>
                    <td>{p.paid}</td>
                    <td>{p.unpaid}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Cumulative count of registered participants created within the selected dates.</p>
    </section>
  )
}
