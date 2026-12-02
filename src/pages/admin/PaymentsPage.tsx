import { PageContainer } from '@/components/shared/PageContainer'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'
import { ZonesOverview } from '@/features/zones/ZonesOverview'

export default function PaymentsPage() {
  return (
    <PageContainer className="grid gap-10 py-10">
      <div>
        <h1 className="text-3xl font-bold">Payments</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Payment happens outside this website. “Paid” is what each zone has confirmed. Only confirmed-paid participants will be eligible for the KingsPass export.
        </p>
      </div>
      <section aria-labelledby="by-zone" className="grid gap-4">
        <h2 id="by-zone" className="text-xl font-bold">
          Payment progress by zone
        </h2>
        <ZonesOverview defaultSort="unpaid" />
      </section>
      <section aria-labelledby="unpaid" className="grid gap-4">
        <h2 id="unpaid" className="text-xl font-bold">
          Participants
        </h2>
        <ParticipantsExplorer hq withPaymentActions defaultPayment="unpaid" />
      </section>
    </PageContainer>
  )
}
