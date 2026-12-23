import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { fetchZoneAllocations } from '@/features/allocations/api'
import { NAVY } from '@/features/auth/authStyles'
import { EmailRetryNotice } from '@/features/payments/hq/EmailRetryNotice'
import {
  fetchApprovedCount,
  fetchIssuedVouchers,
  fetchZoneNames,
} from '@/features/payments/hq/hqPaymentsData'
import { IssuedVouchersCard } from '@/features/payments/hq/IssuedVouchersCard'
import { IssueEspeesCard } from '@/features/payments/hq/IssueEspeesCard'
import { PaymentsStatStrip } from '@/features/payments/hq/PaymentsStatStrip'
import { btnMd, btnOutline } from '@/features/payments/hq/buttonStyles'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

export default function PaymentsPage() {
  const [notice, setNotice] = useState<string | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const zones = useQuery({ queryKey: ['payment-zone-names'], queryFn: fetchZoneNames })
  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })
  const vouchers = useQuery({ queryKey: ['issued-vouchers'], queryFn: fetchIssuedVouchers })
  const approved = useQuery({ queryKey: ['payments-approved-count'], queryFn: fetchApprovedCount })

  useEffect(() => {
    const channel = supabase
      .channel('admin-payments-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registration_allocations' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['issued-vouchers'] })
        void queryClient.invalidateQueries({ queryKey: ['zone-allocations'] })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zone_registration_capacity' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['zone-allocations'] })
      })
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [queryClient])

  const issuedTotal = allocations.data?.reduce((sum, row) => sum + row.approved_spaces, 0)

  return (
    <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 py-6 sm:py-8">
      <header>
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl" style={{ color: NAVY }}>Payments</h1>
          <p className="mt-1 text-sm">Zone payments are auto-confirmed on submission. Issue vouchers and monitor activity.</p>
        </div>
        <Link
          to={paths.admin.kingspass}
          className={cn(btnOutline, btnMd, 'max-sm:w-full bg-white text-primary hover:bg-primary/10 focus-visible:outline-primary')}
        >
          <Download aria-hidden className="size-4 text-primary" />
          Export for KingsPass
        </Link>
      </header>

      <PaymentsStatStrip zones={zones.data?.size} approved={approved.data} pending={0} issued={issuedTotal} />

      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {pageError ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{pageError}</p> : null}

      <EmailRetryNotice zones={zones.data} onResult={(message, error) => { setNotice(message); setPageError(error) }} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <IssueEspeesCard zones={zones.data} allocations={allocations.data} onIssued={() => setNotice('Voucher issued.')} />

        <div className="grid min-w-0 gap-5">
          <div className="rounded-2xl border border-border bg-muted/50 p-6 text-center">
            <p className="text-sm text-muted-foreground">Zone submissions are confirmed automatically. No manual approval needed.</p>
          </div>
          <IssuedVouchersCard vouchers={vouchers.data} zones={zones.data} allocations={allocations.data} loading={vouchers.isPending} failed={vouchers.isError} />
        </div>
      </div>
    </PageContainer>
  )
}
