import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { PageHeader } from '@/components/shared/PageHeader'
import { paths } from '@/app/router/paths'

const pillars = [
  {
    title: 'Clear vision',
    body: 'Know your assignment. Leave with direction for the teens and youth God has placed in your care.',
  },
  {
    title: 'Practical tools',
    body: 'Be taught how to run the work of ministry well, in your church, your zone and your city.',
  },
  {
    title: 'Real mentorship',
    body: 'Learn from pastors who have gone ahead, and be built into a team of leaders.',
  },
]

const ageRanges = ['13–18', '19–25', '26–35']

const designations = [
  'Pastors',
  'Teens Coordinators',
  'Youth Pastors',
  'Tevoo Club Leaders',
]

const facts = [
  { label: 'Dates', value: '7th – 12th January 2027' },
  { label: 'Venue', value: 'To be announced' },
  { label: 'Registration', value: '1st December 2026 – 6th January 2027' },
  { label: 'Payment', value: 'Through your zone' },
]

const history = [
  {
    when: 'November 2018',
    title: 'The first ITPLC',
    body: 'Held in Lagos, Nigeria. 2,330 delegates from 50 zones and 20 countries came together.',
    current: false,
  },
  {
    when: 'January 2025',
    title: 'Four days at LoveWorld City',
    body: 'Teens, youth and leaders gathered at LoveWorld City, Asese, from the 9th to the 12th.',
    current: false,
  },
  {
    when: 'January 2026',
    title: 'Leaders from across the world',
    body: 'Teen pastors and leaders gathered for teaching, direction and impartation.',
    current: false,
  },
  {
    when: '7th – 12th January 2027',
    title: 'ITYPLC 2027',
    body: 'Teens, youth, pastors and leaders. Six days. Your zone is waiting for you.',
    current: true,
  },
]

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About ITYPLC"
        title="Raising a generation grounded in the Word."
        description="The International Teens, Youth, Pastors and Leaders Conference is where teens, youth, pastors and leaders gather to be taught, trained and imparted for the work ahead."
      />

      {/* What it is */}
      <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <h2 className="text-3xl font-bold sm:text-4xl">What is ITYPLC?</h2>
        <div className="space-y-5 text-lg text-muted-foreground">
          <p>
            ITYPLC is a LoveWorld Teens Ministry gathering. Teens, youth,
            pastors and leaders from many zones and nations come together for
            one purpose: to be equipped for the work of the ministry.
          </p>
          <p>
            We are raising a generation grounded in the Word, bold in faith and
            ready to lead. This conference is where that work is strengthened.
          </p>
        </div>
      </PageContainer>

      {/* Pillars */}
      <section className="border-y border-border bg-muted/50">
        <PageContainer className="py-14 sm:py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">What you come for</h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {pillars.map((pillar, index) => (
              <li
                key={pillar.title}
                className="rounded-3xl border border-border bg-card p-6 text-card-foreground"
              >
                <span className="font-display text-sm font-bold text-primary">
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-xl font-bold">{pillar.title}</h3>
                <p className="mt-2 text-muted-foreground">{pillar.body}</p>
              </li>
            ))}
          </ul>
        </PageContainer>
      </section>

      {/* Who it is for */}
      <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <h2 className="text-3xl font-bold sm:text-4xl">Who should come</h2>
        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="font-display text-sm font-bold tracking-wider text-primary uppercase">
              Age ranges
            </h3>
            <ul className="mt-4 space-y-2">
              {ageRanges.map((range) => (
                <li
                  key={range}
                  className="rounded-2xl border border-border bg-card px-5 py-3 font-semibold"
                >
                  {range} years
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-sm font-bold tracking-wider text-primary uppercase">
              Designations
            </h3>
            <ul className="mt-4 space-y-2">
              {designations.map((designation) => (
                <li
                  key={designation}
                  className="rounded-2xl border border-border bg-card px-5 py-3 font-semibold"
                >
                  {designation}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PageContainer>

      {/* At a glance */}
      <section className="border-y border-border bg-muted/50">
        <PageContainer className="py-14 sm:py-20">
          <h2 className="text-3xl font-bold sm:text-4xl">ITYPLC 2027 at a glance</h2>
          <dl className="mt-10 grid gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="bg-card px-6 py-5">
                <dt className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  {fact.label}
                </dt>
                <dd className="mt-2 font-display text-lg font-bold">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </PageContainer>
      </section>

      {/* History */}
      <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <h2 className="text-3xl font-bold sm:text-4xl">The journey so far</h2>
        <ol className="relative space-y-10 border-l border-border pl-8">
          {history.map((item) => (
            <li key={item.when} className="relative">
              <span
                aria-hidden
                className={`absolute top-1.5 -left-[39px] size-3 rounded-full ${
                  item.current
                    ? 'bg-primary ring-4 ring-primary/20'
                    : 'bg-muted-foreground/40'
                }`}
              />
              <p className="text-sm font-semibold text-primary">{item.when}</p>
              <h3 className="mt-1 text-xl font-bold">{item.title}</h3>
              <p className="mt-2 text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ol>
      </PageContainer>

      {/* CTA */}
      <PageContainer className="pb-16 sm:pb-24">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-primary p-8 text-primary-foreground sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Be part of it.</h2>
            <p className="mt-2 text-primary-foreground/80">
              Register online and complete your payment with your zone.
            </p>
          </div>
          <Link
            to={paths.public.register}
            className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 font-display text-sm font-bold text-[#14172b] transition-colors duration-300 hover:bg-[#14172b] hover:text-white"
          >
            Register now
            <ArrowUpRight
              size={16}
              className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </PageContainer>
    </>
  )
}