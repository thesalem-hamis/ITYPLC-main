/** Pure helpers for the HQ dashboard. */

const trim = (value: number) => String(Math.round(value * 10) / 10)

/** 1200 -> "1.2k", 10245 -> "10.2k", 2_500_000 -> "2.5M" */
export function compact(value: number): string {
  if (value >= 1_000_000) return `${trim(value / 1_000_000)}M`
  if (value >= 1_000) return `${trim(value / 1_000)}k`
  return String(Math.round(value))
}

/** Evenly spaced axis ticks from 0 up to a "nice" ceiling. */
export function niceTicks(max: number, count = 4): number[] {
  const safe = Math.max(max, 1)
  const rawStep = safe / count
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const step = ([1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= rawStep) ?? 10 * magnitude)
  const ticks: number[] = []
  for (let value = 0; value < safe + step; value += step) {
    ticks.push(Math.round(value * 100) / 100)
    if (value >= safe) break
  }
  return ticks
}

/** Percent change from `from` to `to`. Null when there is no meaningful baseline. */
export function percentChange(from: number, to: number): number | null {
  if (!Number.isFinite(from) || from <= 0) return null
  return Math.round(((to - from) / from) * 100)
}

export const paymentRate = (paid: number, total: number): number => (total > 0 ? Math.round((paid / total) * 100) : 0)

export function relativeTime(iso: string, now = Date.now()): string {
  const seconds = Math.round((Date.parse(iso) - now) / 1000)
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  const steps: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
  ]
  for (const [unit, size] of steps) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit)
  }
  return 'just now'
}
