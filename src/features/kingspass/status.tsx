// /* eslint-disable react-refresh/only-export-components */
// import type { ParticipantRow } from '@/features/participants/api'
// import type { Database } from '@/types/database'

// export type Issuance = Database['public']['Tables']['kingspass_issuances']['Row']
// export type PassStatus = 'issued' | 'pending' | 'failed' | 'attention'
// export type PassRow = ParticipantRow & { pass: PassStatus; reason: string }

// export const STATUS: Record<PassStatus, { label: string; tone: string }> = {
//   issued: { label: 'Issued', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
//   pending: { label: 'Pending', tone: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
//   failed: { label: 'Failed', tone: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
//   attention: { label: 'Needs attention', tone: 'bg-violet-50 text-violet-700 ring-violet-600/20' },
// }

// /** Problems we can spot before calling the API. Adjust to match the API's required fields. */
// function problems(d: ParticipantRow) {
//   const found: string[] = []
//   if (!/^\S+@\S+\.\S+$/.test(d.email ?? '')) found.push('Email is missing or invalid.')
//   if (!/^\+?\d{7,15}$/.test((d.phone ?? '').replace(/[\s()-]/g, ''))) found.push('Phone number is missing or invalid.')
//   return found
// }

// /** `latest` is this delegate's most recent issuance attempt. */
// export function toPassRow(d: ParticipantRow, latest?: Issuance): PassRow {
//   if (d.kingspass_status === 'success') return { ...d, pass: 'issued', reason: 'Kings Pass issued.' }
//   if (latest && !latest.success) return { ...d, pass: 'failed', reason: latest.error_message ?? 'The API gave no reason.' }
//   const found = problems(d)
//   if (found.length) return { ...d, pass: 'attention', reason: found.join(' ') }
//   const reason = d.kingspass_status === 'pending' ? 'Exported and waiting for confirmation.' : 'Paid and waiting to be issued.'
//   return { ...d, pass: 'pending', reason }
// }

// export function PassBadge({ status }: { status: PassStatus }) {
//   return (
//     <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS[status].tone}`}>
//       <span aria-hidden className="size-1.5 rounded-full bg-current" />
//       {STATUS[status].label}
//     </span>
//   )
// }

// export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })


/* eslint-disable react-refresh/only-export-components */
import { CircleAlert, CircleCheck, Clock3, Info, type LucideIcon } from 'lucide-react'

import type { ParticipantRow } from '@/features/participants/api'
import type { Database } from '@/types/database'

export type Issuance = Database['public']['Tables']['kingspass_issuances']['Row']
export type PassStatus = 'issued' | 'pending' | 'failed' | 'attention'
export type PassRow = ParticipantRow & { pass: PassStatus; reason: string }

export const STATUS: Record<PassStatus, { label: string; tone: string; icon: LucideIcon }> = {
  issued: { label: 'Issued', icon: CircleCheck, tone: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  pending: { label: 'Pending', icon: Clock3, tone: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  failed: { label: 'Failed', icon: CircleAlert, tone: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
  attention: { label: 'Needs attention', icon: Info, tone: 'bg-violet-50 text-violet-700 ring-violet-600/20' },
}

/** Problems we can spot before calling the API. Adjust to match the API's required fields. */
function problems(d: ParticipantRow) {
  const found: string[] = []
  if (!/^\S+@\S+\.\S+$/.test(d.email ?? '')) found.push('Email is missing or invalid.')
  if (!/^\+?\d{7,15}$/.test((d.phone ?? '').replace(/[\s()-]/g, ''))) found.push('Phone number is missing or invalid.')
  return found
}

/** `latest` is this delegate's most recent issuance attempt. */
export function toPassRow(d: ParticipantRow, latest?: Issuance): PassRow {
  if (d.kingspass_status === 'success') return { ...d, pass: 'issued', reason: 'Kings Pass issued.' }
  if (latest && !latest.success) return { ...d, pass: 'failed', reason: latest.error_message ?? 'The API gave no reason.' }
  const found = problems(d)
  if (found.length) return { ...d, pass: 'attention', reason: found.join(' ') }
  const reason = d.kingspass_status === 'pending' ? 'Exported and waiting for confirmation.' : 'Paid and waiting to be issued.'
  return { ...d, pass: 'pending', reason }
}

export function PassBadge({ status }: { status: PassStatus }) {
  const Icon = STATUS[status].icon
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS[status].tone}`}>
      <Icon aria-hidden className="size-3.5 shrink-0" />
      {STATUS[status].label}
    </span>
  )
}

export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })