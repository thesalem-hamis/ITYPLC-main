// import { PageContainer } from '@/components/shared/PageContainer'
// import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'

// export default function ParticipantsPage() {
//   return (
//     <PageContainer className="grid gap-6 py-10">
//       <h1 className="text-3xl font-bold">Delegates</h1>
//       <ParticipantsExplorer withReverseAction withZoneFilter />
//     </PageContainer>
//   )
// }
import { useQuery } from '@tanstack/react-query'
// import { Users } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { fetchHqSummary } from '@/features/dashboard/hq/hqApi'
import { HqDelegates } from '@/features/participants/hq/HqDelegates'

export default function ParticipantsPage() {
  const summary = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchHqSummary })
  const zones = summary.data?.zones

  return (
    <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 py-6 sm:py-8">
      <header className="flex items-center gap-4">
        {/* <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Users className="size-7" />
        </span> */}
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Delegates</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage all registered delegates{zones === undefined ? '' : ` across ${zones.toLocaleString()} ${zones === 1 ? 'zone' : 'zones'}`}.
          </p>
        </div>
      </header>
      <HqDelegates />
    </PageContainer>
  )
}