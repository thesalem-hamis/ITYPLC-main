import { PageContainer } from '@/components/shared/PageContainer'
import { HqDelegates } from '@/features/hq-delegates/HqDelegates'

export default function ParticipantsPage() {
  return (
    <PageContainer className="max-w-7xl py-5 sm:py-7">
      <HqDelegates />
    </PageContainer>
  )
}