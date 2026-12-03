import { Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export default function ZonePaymentsPage() {
  return (
    <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-5 py-5 sm:gap-6 sm:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Payments</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Every delegate your zone has marked as paid. To record a new payment, mark the delegate as paid on the Delegates page.
          </p>
        </div>

        <Link
          to={paths.zone.delegates}
          className={`inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white/80 px-4 text-sm font-semibold backdrop-blur-xl transition-colors hover:bg-white ${focusRing}`}
        >
          <Users aria-hidden className="size-4" />
          Go to Delegates
        </Link>
      </header>

      <ParticipantsExplorer defaultPayment="paid" lockPayment />
    </PageContainer>
  )
}