interface BarListProps {
  items: readonly { label: string; value: number }[]
}

// The numbers are always printed next to each bar, so the chart never relies on the bar alone.
export function BarList({ items }: BarListProps) {
  const total = items.reduce((sum, item) => sum + item.value, 0)
  return (
    <ul className="grid gap-3">
      {items.map((item) => {
        const percent = total > 0 ? Math.round((item.value / total) * 100) : 0
        return (
          <li key={item.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{item.label}</span>
              <span className="text-muted-foreground">
                {item.value} ({percent}%)
              </span>
            </div>
            <div aria-hidden className="mt-1 h-2 overflow-hidden rounded-full bg-primary/10">
              <div className="h-full rounded-full bg-primary/80" style={{ width: `${percent}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
