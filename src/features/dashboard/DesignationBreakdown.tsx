import { ChartPie } from 'lucide-react'
import { Cell, Pie, PieChart } from 'recharts'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BLUE, NAVY, PINK, YELLOW } from '@/features/auth/authStyles'
import type { DesignationSlice } from './stats'

const colors = [PINK, BLUE, YELLOW, NAVY]

export function DesignationBreakdown({ data, className }: { data: DesignationSlice[]; className?: string }) {
  const total = data.reduce((sum, slice) => sum + slice.count, 0)

  return (
    <Card className={`gap-3 rounded-2xl py-4 shadow-none ${className ?? ''}`}>
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2 font-display text-base">
          <ChartPie size={17} aria-hidden style={{ color: PINK }} />
          Designation Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4">
        {total === 0 ? (
          <p className="grid h-56 place-items-center text-sm text-muted-foreground">No designation data yet.</p>
        ) : (
          <div className="grid gap-3">
            <div className="relative mx-auto size-40">
              <ChartContainer config={{}} className="aspect-square size-40">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                  <Pie data={data} dataKey="count" nameKey="name" innerRadius={52} outerRadius={74} strokeWidth={2}>
                    {data.map((slice, i) => (
                      <Cell key={slice.name} fill={colors[i % colors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <span className="font-display text-2xl font-bold" style={{ color: NAVY }}>{total}</span>
                <span className="text-xs text-muted-foreground">Total</span>
              </div>
            </div>
            <ul className="grid gap-2 text-xs">
              {data.map((slice, i) => (
                <li key={slice.name} className="flex items-center gap-2">
                  <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{slice.name}</span>
                  <span className="font-semibold tabular-nums">{((slice.count / total) * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
