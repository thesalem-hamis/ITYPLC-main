/** Pure helpers that turn registration rows into chart data. */
export interface RegistrationRow {
  designation: string | null
  created_at: string
}

export type TrendRange = 7 | 30 | 90

export interface TrendPoint {
  label: string
  registrations: number
}

export interface DesignationSlice {
  name: string
  count: number
}

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** New registrations per day (7D, 30D) or per week (90D), oldest first. */
export function buildTrend(rows: RegistrationRow[], range: TrendRange, now = new Date()): TrendPoint[] {
  const size = range === 90 ? 7 : 1
  const first = startOfDay(now)
  first.setDate(first.getDate() - (range - 1))

  const format = new Intl.DateTimeFormat('en-GB', range === 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' })
  const points = Array.from({ length: Math.ceil(range / size) }, (_, i) => {
    const date = new Date(first)
    date.setDate(first.getDate() + i * size)
    return { label: format.format(date), registrations: 0 }
  })

  for (const row of rows) {
    const day = Math.round((startOfDay(new Date(row.created_at)).getTime() - first.getTime()) / 86_400_000)
    if (day >= 0 && day < range) points[Math.floor(day / size)].registrations += 1
  }
  return points
}

/** The three largest designations, with everything else folded into "Others". */
export function buildDesignations(rows: RegistrationRow[]): DesignationSlice[] {
  const counts = new Map<string, number>()
  for (const row of rows) {
    const name = row.designation ?? 'Uncategorised'
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  const sorted = [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
  if (sorted.length <= 4) return sorted
  const others = sorted.slice(3).reduce((sum, slice) => sum + slice.count, 0)
  return [...sorted.slice(0, 3), { name: 'Others', count: others }]
}
