import { Plus, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export default function ZoneParticipantsPage() {
  return (
    <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-5 py-5 sm:gap-6 sm:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Your Esteemed Delegates</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Search, filter and review everyone in your zone. Payment happens outside this website, so mark a delegate as paid once your zone has received their payment.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to={paths.zone.bulkUpload}
            className={`inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white/80 px-4 text-sm font-semibold backdrop-blur-xl transition-colors hover:bg-white ${focusRing}`}
          >
            <Upload aria-hidden className="size-4" />
            Bulk Upload
          </Link>
          <Link
            to={paths.zone.addDelegate}
            className={`inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${focusRing}`}
          >
            <Plus aria-hidden className="size-4" />
            Add Delegate
          </Link>
        </div>
      </header>

      {/* withPaymentActions adds the Mark paid button to every row */}
      <ParticipantsExplorer withPaymentActions />
    </PageContainer>
  )
}