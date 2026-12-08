import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { fetchZoneAllocations, rejectZonePayment } from '@/features/allocations/api'
import { NAVY } from '@/features/auth/authStyles'
import { runPaymentWorkflow, fetchPaymentSubmissions } from '@/features/payments/api'
import { EmailRetryNotice } from '@/features/payments/hq/EmailRetryNotice'
import {
  buildPending,
  fetchApprovedCount,
  fetchIssuedVouchers,
  fetchZoneNames,
  fetchZonePayments,
  refreshPaymentData,
  type PendingItem,
} from '@/features/payments/hq/hqPaymentsData'
import { IssuedVouchersCard } from '@/features/payments/hq/IssuedVouchersCard'
import { IssueEspeesCard } from '@/features/payments/hq/IssueEspeesCard'
import { PaymentsStatStrip } from '@/features/payments/hq/PaymentsStatStrip'
import { PendingApprovalsCard } from '@/features/payments/hq/PendingApprovalsCard'
import { ReasonDialog } from '@/features/payments/hq/ReasonDialog'
import { ReviewBatchDialog } from '@/features/payments/hq/ReviewBatchDialog'
import { TopUpApproveDialog } from '@/features/payments/hq/TopUpApprovalDialog'
import { btnMd, btnOutline } from '@/features/payments/hq/buttonStyles'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'

type Dialog = { mode: 'approve' | 'decline'; item: PendingItem } | null

export default function PaymentsPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [dialog, setDialog] = useState<Dialog>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)

  const zones = useQuery({ queryKey: ['payment-zone-names'], queryFn: fetchZoneNames })
  const submissions = useQuery({ queryKey: ['admin-payment-submissions'], queryFn: () => fetchPaymentSubmissions(true) })
  const zonePayments = useQuery({ queryKey: ['zone-registration-payments'], queryFn: fetchZonePayments })
  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })
  const vouchers = useQuery({ queryKey: ['issued-vouchers'], queryFn: fetchIssuedVouchers })
  const approved = useQuery({ queryKey: ['payments-approved-count'], queryFn: fetchApprovedCount })

  const pending = useMemo(
    () => (submissions.data && zonePayments.data ? buildPending(submissions.data, zonePayments.data) : undefined),
    [submissions.data, zonePayments.data],
  )
  const issuedTotal = allocations.data?.reduce((sum, row) => sum + row.approved_spaces, 0)
  const zoneName = (id: string) => zones.data?.get(id) ?? 'Zone'

  const done = (message: string) => {
    setNotice(message)
    setPageError(null)
  }

  return (
    <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl" style={{ color: NAVY }}>Payments</h1>
          <p className="mt-1 text-sm">Approve payment submissions and issue Espees to zones.</p>
        </div>
        <Link
          to={paths.admin.kingspass}
          className={cn(btnOutline, btnMd, 'max-sm:w-full bg-white text-primary hover:bg-primary/10 focus-visible:outline-primary')}
        >
          <Download aria-hidden className="size-4 text-primary" />
          Export for KingsPass
        </Link>
      </header>

      <PaymentsStatStrip zones={zones.data?.size} approved={approved.data} pending={pending?.length} issued={issuedTotal} />

      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {pageError ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{pageError}</p> : null}

      <EmailRetryNotice zones={zones.data} onResult={(message, error) => { setNotice(message); setPageError(error) }} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <IssueEspeesCard zones={zones.data} allocations={allocations.data} onIssued={done} />

        <div className="grid min-w-0 gap-5">
          <PendingApprovalsCard
            items={pending}
            zones={zones.data}
            loading={submissions.isPending || zonePayments.isPending}
            failed={submissions.isError || zonePayments.isError}
            onApprove={(item) => { setNotice(null); setPageError(null); setDialog({ mode: 'approve', item }) }}
            onDecline={(item) => { setNotice(null); setPageError(null); setDialog({ mode: 'decline', item }) }}
          />
          <IssuedVouchersCard vouchers={vouchers.data} zones={zones.data} allocations={allocations.data} loading={vouchers.isPending} failed={vouchers.isError} />
        </div>
      </div>

      {dialog?.mode === 'approve' && dialog.item.kind === 'batch' ? (
        <ReviewBatchDialog item={dialog.item} zoneName={zoneName(dialog.item.zoneId)} onClose={() => setDialog(null)} onDone={done} />
      ) : null}
      {dialog?.mode === 'approve' && dialog.item.kind === 'topup' ? (
        <TopUpApproveDialog item={dialog.item} zoneName={zoneName(dialog.item.zoneId)} onClose={() => setDialog(null)} onDone={done} />
      ) : null}

      {dialog?.mode === 'decline' && dialog.item.kind === 'batch' ? (
        <ReasonDialog
          title="Return for correction"
          description={`Tell ${zoneName(dialog.item.zoneId)} what to fix. The payment stays pending until they resubmit.`}
          label="What does the zone need to correct?"
          placeholder="e.g. The amount on the receipt does not match the total."
          confirmLabel="Return to zone"
          onClose={() => setDialog(null)}
          onSubmit={async (reason) => {
            const item = dialog.item
            const result = await runPaymentWorkflow('request-correction', { submissionId: item.id, reason })
            done(result.emailFailures ? 'Returned to the zone, but their notification could not be sent. The payment remains pending.' : 'Returned to the zone for correction. The payment remains pending.')
            await refreshPaymentData(queryClient)
          }}
        />
      ) : null}
      {dialog?.mode === 'decline' && dialog.item.kind === 'topup' ? (
        <ReasonDialog
          title="Reject payment"
          description={`${zoneName(dialog.item.zoneId)} will be told to resubmit.`}
          label="Why is it being rejected?"
          placeholder="What must the zone fix?"
          confirmLabel="Reject payment"
          onClose={() => setDialog(null)}
          onSubmit={async (reason) => {
            if (!profile?.id) throw new Error('Your administrator session is unavailable.')
            await rejectZonePayment(profile.id, dialog.item.id, reason)
            done('Payment rejected. The zone has been notified to resubmit.')
            await refreshPaymentData(queryClient)
          }}
        />
      ) : null}
    </PageContainer>
  )
}
