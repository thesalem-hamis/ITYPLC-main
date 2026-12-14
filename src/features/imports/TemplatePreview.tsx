import { ChevronDown } from 'lucide-react'

import { BLUE } from '@/features/auth/authStyles'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
import { TEMPLATE_HEADERS } from './validate'

const pick = (list: readonly string[], i: number) => list[i % list.length] ?? ''

// Built from the real allowed values, so the example can never drift from what the check accepts.
const SAMPLE_ROWS: string[][] = [
  ['Adeyemi', 'Tolu', pick(TITLES, 1), pick(DESIGNATIONS, 9), 'toluadeyemi', '+2348012345678', 'toluadeyemi@church.org', pick(AGE_RANGES, 0)],
  ['Okafor', 'Chidi', pick(TITLES, 0), pick(DESIGNATIONS, 6), 'chidiokafor', '+2348098765432', 'chidiokafor@church.org', pick(AGE_RANGES, 1)],
  ['Nwosu', 'Amara', pick(TITLES, 1), pick(DESIGNATIONS, 4), 'amaranwosu', '+2347051234567', 'amaranwosu@church.org', pick(AGE_RANGES, 0)],
]

/** A literal picture of the template: the real headings, then three filled-in example rows. */
export function TemplatePreview() {
  return (
    <div className="min-w-0">
      <div className="overflow-x-auto rounded-2xl border border-border" tabIndex={0} role="region" aria-label="Example of the template, scroll to see all columns">
        <table className="w-full min-w-[46rem] text-left text-sm">
          <caption className="sr-only">Example rows in the template</caption>
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground" style={{ backgroundColor: `${BLUE}0d` }}>
              {TEMPLATE_HEADERS.map((heading) => (
                <th key={heading} scope="col" className="px-4 py-2.5 font-semibold whitespace-nowrap">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {SAMPLE_ROWS.map((row) => (
              <tr key={row[4] + row[1]}>
                {row.map((cell, i) => (
                  <td key={TEMPLATE_HEADERS[i]} className={i === 0 ? 'px-4 py-3 font-semibold whitespace-nowrap' : 'px-4 py-3 whitespace-nowrap text-muted-foreground'}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted-foreground sm:hidden">Swipe sideways to see every column.</p>

      <details className="group mt-4 text-sm">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 py-1 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
          See the allowed values
          <ChevronDown aria-hidden className="size-4 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <dl className="mt-3 grid gap-2 break-words text-muted-foreground">
          <div>
            <dt className="inline font-semibold text-foreground">Designation: </dt>
            <dd className="inline">{DESIGNATIONS.join(', ')}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-foreground">Title: </dt>
            <dd className="inline">{TITLES.join(', ')}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-foreground">Age Range: </dt>
            <dd className="inline">{AGE_RANGES.join(', ')}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-foreground">Phone Number: </dt>
            <dd className="inline">Digits, may start with + country code</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-foreground">Email: </dt>
            <dd className="inline">Required for KingsPass delivery</dd>
          </div>
        </dl>
      </details>
    </div>
  )
}