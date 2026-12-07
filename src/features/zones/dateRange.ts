export interface DateRange {
  from: Date
  to: Date
}

const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const fmtYear = new Intl.DateTimeFormat(undefined, { year: 'numeric' })

export function formatRange({ from, to }: DateRange): string {
  return `${fmt.format(from)} – ${fmt.format(to)}, ${fmtYear.format(to)}`
}

export function lastDays(days: number): DateRange {
  const to = new Date()
  const from = new Date()
  from.setDate(to.getDate() - (days - 1))
  return { from, to }
}
