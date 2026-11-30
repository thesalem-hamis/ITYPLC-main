import { PageContainer } from '@/components/shared/PageContainer'
import { PageHeader } from '@/components/shared/PageHeader'

const steps = [
  {
    title: 'Your Zone or Ministry Centre',
    body: 'For registration assistance, payment instructions, payment confirmation, QR codes and arrangements for your delegation.',
    badge: 'bg-primary text-primary-foreground',
  },
  {
    title: 'Your Church',
    body: 'Your Church Pastor or Teens/Youth Coordinator can guide you on nominations, registration and your Church’s participation, in coordination with your Zone.',
    badge: 'bg-[#d6168f] text-white',
  },
  {
    title: 'Further Registration Assistance',
    body: (
      <>
        Where an important registration matter requires further assistance
        after consultation with your Zone, contact{' '}
        <span className="font-semibold text-primary">@talkpwealth</span> on
        KingsChat.
      </>
    ),
    badge: 'bg-[#ffd27a] text-neutral-900',
  },
]

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Registration Enquiries and Support"
        description="For guidance on registration, payment and participation, please contact your Zone or Ministry Centre. Your Zonal Manager or designated registration coordinator is your first point of contact."
      />

      <PageContainer className="py-14 sm:py-20">
        <ul className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-3xl border border-border bg-card p-6 text-card-foreground"
            >
              <span
                className={`flex size-10 items-center justify-center rounded-full font-display text-sm font-bold ${step.badge}`}
              >
                0{index + 1}
              </span>
              <h3 className="mt-5 text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ul>

        <div className="relative mt-10 overflow-hidden rounded-3xl border border-border bg-card p-8">
          {/* Handbook-style colour strip */}
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
            <span className="flex-1 bg-primary" />
            <span className="flex-1 bg-[#d6168f]" />
            <span className="flex-1 bg-[#ffd27a]" />
          </div>

          <p className="max-w-2xl text-lg text-foreground">
            When you write, include your full name, your zone, church and the
            phone number/email you registered with.
          </p>
        </div>
      </PageContainer>
    </>
  )
}