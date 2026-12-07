import { PaymentDialog } from '@/features/payments/PaymentDialog'
import type { ParticipantRow } from '../api'
import { KingspassBadge, PaymentBadge, QrBadge, RegistrationBadge, ToolsPassBadge } from './DelegateBadges'

const SOURCE: Record<string, string> = { public: 'Registration link', zone_ui: 'Website / UI', zone_bulk_upload: 'Bulk upload' }

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words">{children || '—'}</dd>
    </div>
  )
}

interface Props {
  delegate: ParticipantRow | null
  pending: boolean
  onClose: () => void
}

export function DelegateDetailsDialog({ delegate, pending, onClose }: Props) {
  return (
    <PaymentDialog
      open={Boolean(delegate)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={delegate ? `${delegate.title ?? ''} ${delegate.first_name} ${delegate.surname}`.trim() : 'Delegate'}
      description={delegate ? `${delegate.designation ?? 'No designation'} · ${delegate.zone_name}` : undefined}
    >
      {delegate ? (
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field label="Email">{delegate.email}</Field>
          <Field label="Phone">{delegate.phone}</Field>
          <Field label="Country">{delegate.country}</Field>
          <Field label="KingsChat">{delegate.kingschat_username}</Field>
          <Field label="Age range">{delegate.age_group}</Field>
          <Field label="Registered via">{SOURCE[delegate.registration_source] ?? delegate.registration_source}</Field>
          <Field label="Registered on">
            {new Date(delegate.created_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
          </Field>
          <Field label="Registration"><RegistrationBadge status={delegate.registration_status} /></Field>
          <Field label="Payment"><PaymentBadge status={delegate.payment_status} pending={pending} /></Field>
          <Field label="QR code"><QrBadge status={delegate.qr_status} /></Field>
          <Field label="Kings Pass approval"><ToolsPassBadge status={delegate.tools_pass_status} /></Field>
          <Field label="KingsPass export"><KingspassBadge status={delegate.kingspass_status} /></Field>
        </dl>
      ) : null}
    </PaymentDialog>
  )
}
