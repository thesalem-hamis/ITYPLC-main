import { ChartColumn } from 'lucide-react'
import { useId, useMemo } from 'react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PINK } from '@/features/auth/authStyles'
import type { TrendPoint, TrendRange } from './stats'

const config = { registrations: { label: 'New registrations', color: PINK } } satisfies ChartConfig

interface Props {
  data: TrendPoint[]
  range: TrendRange
  onRangeChange: (range: TrendRange) => void
  className?: string
}

export function RegistrationTrends({ data, range, onRangeChange, className }: Props) {
  // useId returns ":r1:"-style ids; strip the colons so url(#…) references stay valid.
  const gradientId = `trend-fill-${useId().replace(/:/g, '')}`
  const total = useMemo(() => data.reduce((sum, point) => sum + point.registrations, 0), [data])

  return (
    <Card
      className={`w-full max-w-xl gap-4 rounded-3xl border-border/60 bg-white py-5 shadow-[0_1px_2px_rgba(16,24,40,0.04),0_12px_32px_-12px_rgba(16,24,40,0.12)] ${className ?? ''}`}
    >
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3 px-5">
        <div className="grid gap-1">
          <CardTitle className="flex items-center gap-2 font-display text-sm font-medium text-muted-foreground">
            <ChartColumn size={16} aria-hidden style={{ color: PINK }} />
            Registration Trends
          </CardTitle>
          <p className="font-display text-3xl leading-none font-bold tracking-tight tabular-nums">
            {total.toLocaleString()}
            <span className="ml-2 text-sm font-medium text-muted-foreground">new in the last {range} days</span>
          </p>
        </div>
        <Tabs value={String(range)} onValueChange={(value) => onRangeChange(Number(value) as TrendRange)}>
          <TabsList className="h-8 rounded-full bg-muted/70 p-0.5">
            <TabsTrigger value="7" className="rounded-full px-3 text-xs">7D</TabsTrigger>
            <TabsTrigger value="30" className="rounded-full px-3 text-xs">30D</TabsTrigger>
            <TabsTrigger value="90" className="rounded-full px-3 text-xs">90D</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent className="px-3 sm:px-4">
        {total === 0 ? (
          <p className="grid h-52 place-items-center text-sm text-muted-foreground">No new registrations in this period.</p>
        ) : (
          <ChartContainer config={config} className="aspect-auto h-52 w-full">
            <AreaChart accessibilityLayer data={data} margin={{ top: 8, right: 8, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-registrations)" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="var(--color-registrations)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeOpacity={0.5} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} fontSize={11} />
              <YAxis width={28} tickLine={false} axisLine={false} allowDecimals={false} fontSize={11} />
              <ChartTooltip cursor={{ strokeOpacity: 0.2 }} content={<ChartTooltipContent />} />
              <Area
                dataKey="registrations"
                type="monotone"
                stroke="var(--color-registrations)"
                strokeWidth={1.5}
                fill={`url(#${gradientId})`}
                dot={data.length <= 14 ? { r: 2.5, strokeWidth: 0, fill: 'var(--color-registrations)' } : false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}