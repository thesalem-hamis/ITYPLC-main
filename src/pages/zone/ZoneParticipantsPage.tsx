import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'

export default function ZoneParticipantsPage() {
  return (
    <PageContainer className="grid gap-6 py-10">
      <h1 className="text-3xl font-bold">Participants</h1>
      <ParticipantsExplorer />
    </PageContainer>
  )
}
