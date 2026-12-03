import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { BLUE, NAVY, PINK, YELLOW } from '@/features/auth/authStyles'

interface QuickAction {
  to: string
  title: string
  description: string
  /** The black "click to…" line at the bottom of the card */
  cta: string
  /** Badge colour and the colour of the number sitting on it */
  color: string
  numberColor: string
}

const actions: QuickAction[] = [
  {
    to: paths.zone.addDelegate,
    title: 'Add Delegate',
    description: 'Register one delegate at a time, with their details and payment status.',
    cta: 'Click to add a delegate',
    color: BLUE,
    numberColor: '#ffffff',
  },
  {
    to: paths.zone.bulkUpload,
    title: 'Bulk Upload',
    description: 'Import many delegates at once from a CSV file, and review them before saving.',
    cta: 'Click to upload a CSV file',
    color: PINK,
    numberColor: '#ffffff',
  },
  {
    to: paths.zone.delegates,
    title: 'View Delegates',
    description: 'Search, filter and review everyone who has registered in your zone.',
    cta: 'Click to view your delegates',
    color: YELLOW,
    numberColor: NAVY,
  },
  {
    to: paths.zone.payments,
    title: 'Manage Payments',
    description: 'Submit participant payments and evidence for Super Admin verification.',
    cta: 'Click to manage payments',
    color: NAVY,
    numberColor: '#ffffff',
  },
]

export function QuickActions() {
  return (
    <nav aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2">
      {actions.map(({ to, title, description, cta, color, numberColor }, index) => (
        <Link
          key={to}
          to={to}
          className="group relative flex flex-col rounded-3xl border border-border bg-white p-4 transition duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:p-5"
        >
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full text-sm font-bold"
            style={{ backgroundColor: color, color: numberColor }}
          >
            {String(index + 1).padStart(2, '0')}
          </span>

          <ArrowUpRight
            aria-hidden
            size={22}
            strokeWidth={1.75}
            className="absolute top-4 right-4 text-muted-foreground transition duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground motion-reduce:transition-none sm:top-5 sm:right-5"
          />

          <h3 className="mt-3 font-display text-lg font-bold tracking-tight" style={{ color: NAVY }}>
            {title}
          </h3>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>

          <span className="mt-3 text-sm font-semibold underline underline-offset-4 decoration-1 transition-all group-hover:decoration-2"
            style={{ color: BLUE }}
            >
            {cta}
          </span>
        </Link>
      ))}
    </nav>
  )
}