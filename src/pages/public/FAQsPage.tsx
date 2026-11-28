import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { PageHeader } from '@/components/shared/PageHeader'
import { paths } from '@/app/router/paths'

const groups = [
  {
    title: 'The conference',
    items: [
      {
        question: 'What is ITYPLC?',
        answer:
          'The International Teens, Youth, Pastors and Leaders Conference. It is a LoveWorld Teens Ministry gathering where teens, youth, pastors and leaders are taught, trained and imparted for the work of the ministry.',
      },
      {
        question: 'When is the conference?',
        answer: '7th to 12th January 2027.',
      },
      {
        question: 'Where is it holding?',
        answer: 'The venue will be announced on this website.',
      },
      {
        question: 'Who is it for?',
        answer:
          'Participants fall into three age ranges: 13–18, 19–25 and 26–35. Pastors, Teens Coordinators, Youth Pastors and Tevoo Club Leaders register with their designation.',
      },
    ],
  },
  {
    title: 'Registration',
    items: [
      {
        question: 'How do I register?',
        answer:
          'Go to the Register page and fill in the form. Choose your zone, give your church or branch, and add a parent or guardian’s contact details. Then submit.',
      },
      {
        question: 'When does registration open and close?',
        answer: 'Registration runs from 1st December 2026 to 6th January 2027.',
      },
      {
        question: 'What should I have ready?',
        answer:
          'Your full name, phone number and email, your KingsChat username, your zone and your church or branch, and a parent or guardian’s email and phone number.',
      },
      {
        question: 'What is my KingsChat username?',
        answer:
          'It is the username on your KingsChat account. Enter it with or without the @ symbol.',
      },
      {
        question: 'Why do you need my parent or guardian’s details?',
        answer:
          'Their email and phone number are required on every registration so the conference team can reach them.',
      },
      {
        question: 'Can I register more than once?',
        answer:
          'No. Register once. If the same name is submitted twice, the entry is flagged for review.',
      },
      {
        question: 'I cannot find my zone. What do I do?',
        answer:
          'Speak to your pastor or Teens Coordinator, or reach the conference team through the Contact page.',
      },
    ],
  },
  {
    title: 'Payment',
    items: [
      {
        question: 'Do I pay on this website?',
        answer:
          'No. Payment happens outside this website, through your zone.',
      },
      {
        question: 'If I register, does that mean I have paid?',
        answer:
          'No. Registration and payment are recorded separately. You are registered as soon as you submit the form. Your zone staff confirm your payment afterwards.',
      },
      {
        question: 'How do I know my payment has been confirmed?',
        answer:
          'Your zone staff record it. If you are unsure, check with your zone.',
      },
    ],
  },
]

export default function FAQsPage() {
  return (
    <>
      <PageHeader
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
              <h2 className="text-2xl font-bold sm:text-3xl lg:sticky lg:top-28 lg:self-start">
                {group.title}
              </h2>

              <div className="border-t border-border">
                {group.items.map((item) => (
                  <details key={item.question} className="group border-b border-border">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
                      {item.question}
                      <ChevronDown
                        aria-hidden
                        className="size-5 shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-180 group-open:text-primary"
                      />
                    </summary>
                    <p className="pr-9 pb-5 text-muted-foreground">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 rounded-3xl border border-border bg-card p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold">Still have a question?</h2>
            <p className="mt-1 text-muted-foreground">
              Start with your zone, then reach the conference team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={paths.public.contact}
              className="inline-flex h-11 items-center rounded-full border border-border px-5 font-display text-sm font-semibold transition-colors hover:bg-accent"
            >
              Contact us
            </Link>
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