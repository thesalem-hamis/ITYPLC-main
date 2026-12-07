import { cn } from '@/lib/utils'

const base = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset'
const GREEN = 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
const SKY = 'bg-sky-50 text-sky-700 ring-sky-600/20'
const AMBER = 'bg-amber-50 text-amber-700 ring-amber-600/15'
const ROSE = 'bg-rose-50 text-rose-700 ring-rose-600/15'
const SLATE = 'bg-slate-100 text-slate-600 ring-slate-500/15'

function Badge({ tone, children }: { tone: string; children: string }) {
  return (
    <span className={cn(base, tone)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

/** "Pending" means unpaid, but the zone has already submitted payment and HQ has not reviewed it yet. */
export function PaymentBadge({ status, pending = false }: { status: string; pending?: boolean }) {
  if (status === 'paid') return <Badge tone={GREEN}>Paid</Badge>
  if (status === 'refunded') return <Badge tone={AMBER}>Refunded</Badge>
  if (pending) return <Badge tone={SKY}>Pending</Badge>
  return <Badge tone={ROSE}>Unpaid</Badge>
}

export function RegistrationBadge({ status }: { status: string }) {
  if (status === 'registered') return <Badge tone={SKY}>Registered</Badge>
  if (status === 'cancelled') return <Badge tone={ROSE}>Cancelled</Badge>
  return <Badge tone={AMBER}>{status === 'pending' ? 'Pending' : status}</Badge>
}

export function QrBadge({ status }: { status: string }) {
  return <Badge tone={status === 'issued' ? GREEN : SLATE}>{status === 'issued' ? 'Issued' : 'Pending'}</Badge>
}

export function ToolsPassBadge({ status }: { status: string }) {
  if (status === 'activated') return <Badge tone={GREEN}>Activated</Badge>
  if (status === 'approved') return <Badge tone={SKY}>Approved</Badge>
  if (status === 'failed') return <Badge tone={ROSE}>Failed</Badge>
  return <Badge tone={SLATE}>Pending approval</Badge>
}

export function KingspassBadge({ status }: { status: string }) {
  if (status === 'success') return <Badge tone={GREEN}>Success</Badge>
  if (status === 'pending') return <Badge tone={SKY}>Pending</Badge>
  return <Badge tone={SLATE}>Not exported</Badge>
}

const TONES = [
  'bg-emerald-100 text-emerald-700',
  'bg-orange-100 text-orange-700',
  'bg-violet-100 text-violet-700',
  'bg-sky-100 text-sky-700',
  'bg-pink-100 text-pink-700',
]

/** Initials in a soft coloured circle; the colour is stable for a given delegate. */
export function Avatar({ id, first, last, className }: { id: string; first: string; last: string; className?: string }) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return (
    <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold', TONES[hash % TONES.length], className)}>
      {`${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase()}
    </span>
  )
}
