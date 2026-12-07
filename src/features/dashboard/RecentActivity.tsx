import { Clock, CreditCard, Ticket, Upload, UserPlus, type LucideIcon } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PINK } from '@/features/auth/authStyles'
import type { ActivityItem } from './insights'

const icons: Record<ActivityItem['type'], LucideIcon> = {
  delegate: UserPlus,
  payment: CreditCard,
  upload: Upload,
  voucher: Ticket,
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function timeAgo(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000)
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour')
  return relative.format(Math.round(hours / 24), 'day')
}

export function RecentActivity({ items, className }: { items: ActivityItem[]; className?: string }) {
  return (
    <Card className={`gap-3 rounded-2xl py-4 shadow-none ${className ?? ''}`}>
      <CardHeader className="px-4">
        <CardTitle className="flex items-center gap-2 font-display text-base">
          <Clock size={17} aria-hidden style={{ color: PINK }} />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4">
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Nothing has happened yet.</p>
        ) : (
          <ol className="grid">
            {items.map((item) => {
              const Icon = icons[item.type]
              return (
                <li key={item.id} className="relative flex gap-3 pb-5 last:pb-0 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:top-8 [&:not(:last-child)]:before:bottom-0 [&:not(:last-child)]:before:left-4 [&:not(:last-child)]:before:w-px [&:not(:last-child)]:before:bg-border">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted/70 text-muted-foreground">
                    <Icon size={15} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{item.title}</p>
                    <time dateTime={item.at} className="text-xs text-muted-foreground">{timeAgo(item.at)}</time>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
