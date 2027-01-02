import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'

import { HeroHeader } from '@/components/shared/HeroHeader'
import { PageContainer } from '@/components/shared/PageContainer'
import { paths } from '@/app/router/paths'

type FAQGroup = {
  title: string
  /** Small bar beside the group title */
  bar: string
  /** Chevron colour while an item is open */
  chevron: string
  items: { question: string; answer: ReactNode }[]
}

const feeCategories = [
  { label: 'Zonal Managers', fee: 25 },
  { label: 'Loveworld Graduate Regional Coordinator', fee: 25 }, { label: 'Loveworld Graduate Zonal Coordinator', fee: 25 }, { label: 'Loveworld Graduate Group Coordinator', fee: 10 }, { label: 'Loveworld Graduate Church Coordinator', fee: 10 }, { label: 'Loveworld Graduate Network Leader', fee: 5 },
  { label: 'Inner City Missions for Youth Coordinators/Leaders', fee: 25 },
  { label: 'Group Pastors / Teens & Youth Church Pastors and Coordinators', fee: 20 },
  { label: 'TeeVo Club Presidents/Royalties Fellowship Leaders/Cell Leaders', fee: 10 },
  { label: 'Nominated Delegates', fee: 5 },
]

const groups: FAQGroup[] = [
  {
    title: 'Registration',
    bar: 'bg-primary',
    chevron: 'group-open:text-primary',
    items: [
      {
        question: 'How do I register?',
        answer: (
          <>
            Go to the Register page and fill in the form. Choose your zone, fill in your details, and
            then submit.{' '}
            <Link
              to={paths.public.register}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Register here
            </Link>
          </>
        ),
      },
      {
        question: 'When does registration open and close?',
        answer: 'Registration runs from 1st December 2026 to 31st December 2026.',
      },
      {
        question: 'What should I have ready?',
        answer:
          'For every delegate under 18, the parent’s or guardian’s email address and phone number must be provided during registration, particularly where official communication is required to obtain consent for the delegate’s participation in the conference.',
      },
      {
        question: 'What is my KingsChat username?',
        answer:
          'It is the username on your KingsChat account. Enter it with or without the @ symbol.',
      },
      {
        question: 'Why do you need my parent or guardian’s details?',
        answer:
          'Yes. A parent or guardian’s email address and phone number are required for every delegate under 18. During registration, delegates can also indicate whether they would like their Zonal Manager to contact their parent or guardian to assist with obtaining parental consent',
      },
      {
        question: 'Can I register more than once?',
        answer:
          'No. If the same email address or KingsChat handle is submitted twice, the entry is flagged for review and may likely be disapproved.',
      },
      {
        question: 'I cannot find my zone. What do I do?',
        answer:
          'Kindly speak to your Pastor or Coordinator or contact us through your Zonal Manager.',
      },
    ],
  },
  {
    title: 'Payment',
    bar: 'bg-[#d6168f]',
    chevron: 'group-open:text-[#d6168f]',
    items: [
      {
        question: 'How much is the registration fee for ITYPLC?',
        answer: (
          <>
            <span className="block font-semibold text-foreground">
              Registration categories for ITYPLC January 2027
            </span>
            <ul className="mt-3 space-y-2">
              {feeCategories.map((item) => (
                <li key={item.label} className="flex items-baseline justify-between gap-4">
                  <span className="uppercase">{item.label}</span>
                  <span className="shrink-0 font-bold whitespace-nowrap text-foreground">
                    {item.fee} Espees
                  </span>
                </li>
              ))}
            </ul>
            <span className="mt-4 block">
              Any of these payment categories only covers registration fees and does not include
              payment for T-shirts. Payment for T-shirts is made separately through your Church
              Pastor/Coordinator and Zonal Manager.
            </span>
          </>
        ),
      },
      {
        question: 'Do I pay on this website?',
        answer:
          'No. Payment happens outside of this website through your Zone/Ministry Center.',
      },
      {
        question: 'If I register, does that mean I have paid?',
        answer:
          'No. Registration and payment are processed separately. Your registration is recorded once you submit the form. Your Zonal Manager coordinates payments centrally, and your QR code will be issued once your payment has been received and confirmed by the Ministry HQ.',
      },
      {
        question: 'How do I know my payment has been confirmed?',
        answer:
          'Your QR code will be issued once your payment has been received and confirmed by the Super Admin. For updates on your payment status, please contact your Zonal Manager or designated registration coordinator for your Zone.',
      },
    ],
  },
]

export default function FAQsPage() {
  return (
    <>
      <HeroHeader
        eyebrow="FAQs"
        title="Straight answers."
        description="Everything you need to know before you register."
      />

      <PageContainer className="py-14 sm:py-20">
        <div className="space-y-14">
          {groups.map((group) => (
            <section
              key={group.title}
              className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16"
            >
              <div className="lg:sticky lg:top-28 lg:self-start">
                <span
                  aria-hidden
                  className={`mb-4 block h-1 w-10 rounded-full ${group.bar}`}
                />
                <h2 className="text-2xl font-bold sm:text-3xl">{group.title}</h2>
              </div>

              <div className="border-t border-border">
                {group.items.map((item) => (
                  <details
                    key={item.question}
                    className="group border-b border-border"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
                      {item.question}
                      <ChevronDown
                        aria-hidden
                        className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180 ${group.chevron}`}
                      />
                    </summary>
                    <div className="pr-9 pb-5 text-muted-foreground">
                      {item.answer}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="relative mt-16 flex flex-col items-start justify-between gap-4 overflow-hidden rounded-3xl border border-border bg-card p-8 sm:flex-row sm:items-center">
          {/* Handbook-style colour strip */}
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
            <span className="flex-1 bg-primary" />
            <span className="flex-1 bg-[#d6168f]" />
            <span className="flex-1 bg-[#ffd27a]" />
          </div>

          <div>
            <h2 className="text-xl font-bold">Still have a question?</h2>
            <p className="mt-1 text-muted-foreground">
              Please contact your Church Pastor/Coordinator or Your Zonal Manager.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={paths.public.register}
              className="inline-flex h-11 items-center rounded-full bg-primary px-5 font-display text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85"
            >
              Register now
            </Link>
          </div>
        </div>
      </PageContainer>
    </>
  )
}