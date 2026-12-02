import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'

export default function ZoneParticipantsPage() {
  return (
    <PageContainer className="grid gap-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Delegates</h1>
        <div className="flex flex-wrap gap-3">
          <Link to={paths.zone.addDelegate} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Add Delegate</Link>
          <Link to={paths.zone.bulkUpload} className="rounded-full border border-border bg-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white">Bulk Upload</Link>
        </div>
      </div>
      <ParticipantsExplorer withPaymentActions />
    </PageContainer>
  )
}
