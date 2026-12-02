import { useSearchParams } from 'react-router-dom'
import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'

export default function ParticipantsPage() {
  // /admin/participants?zone=43 opens the list already filtered to that zone (linked from the zone tables).
  const zoneParam = Number(useSearchParams()[0].get('zone'))
  const initialZoneId = Number.isInteger(zoneParam) && zoneParam > 0 ? zoneParam : null

  return (
    <PageContainer className="grid gap-6 py-10">
      <h1 className="text-3xl font-bold">Participants</h1>
      <ParticipantsExplorer hq withPaymentActions initialZoneId={initialZoneId} />
    </PageContainer>
  )
}
