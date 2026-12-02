import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'

export default function ZonePaymentsPage() {
  return (
    <PageContainer className="grid gap-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">Payments</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Payment happens outside this website. Mark a delegate as paid once your zone has received their payment. Payment status is shared with the Delegates table and dashboard.
        </p>
      </div>
      <ParticipantsExplorer withPaymentActions />
    </PageContainer>
  )
}
