import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Input, Select } from '@/components/forms/controls'
import { FormField } from '@/components/forms/FormField'
import { GlassCard } from '@/components/shared/GlassCard'
import { ProgressBar } from '@/components/shared/ProgressBar'
import type { ZoneStats } from '@/features/dashboard/hqApi'
import { rankZones } from './ranking'

type Sort = 'rank' | 'unpaid' | 'name'

interface ZoneTableProps {
  zones: readonly ZoneStats[]
  /** Show only the first N zones and no search or sort controls (dashboard summary). */
  limit?: number
  defaultSort?: Sort
}

export function ZoneTable({ zones, limit, defaultSort = 'rank' }: ZoneTableProps) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>(defaultSort)
  const ranked = useMemo(() => rankZones(zones), [zones])

  const rows = useMemo(() => {
    if (limit) return ranked.slice(0, limit)
    const term = search.trim().toLowerCase()
    const matching = term ? ranked.filter((zone) => zone.name.toLowerCase().includes(term)) : ranked
    if (sort === 'unpaid') return [...matching].sort((a, b) => b.unpaid - a.unpaid || a.name.localeCompare(b.name))
    if (sort === 'name') return [...matching].sort((a, b) => a.name.localeCompare(b.name))
    return matching
  }, [ranked, limit, search, sort])

  return (
    <div className="grid gap-4">
      {limit ? null : (
        <GlassCard>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="zone-search" label="Find a zone">
              {(control) => <Input {...control} type="search" value={search} onChange={(event) => setSearch(event.target.value)} />}
            </FormField>
            <FormField id="zone-sort" label="Order by">
              {(control) => (
                <Select {...control} value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                  <option value="rank">Most registrations</option>
                  <option value="unpaid">Most unpaid</option>
                  <option value="name">Zone name (A to Z)</option>
                </Select>
              )}
            </FormField>
          </div>
        </GlassCard>
      )}
      <GlassCard className="p-0">
        {rows.length === 0 ? (
          <p className="p-6 text-muted-foreground">No zones match “{search}”.</p>
        ) : (
          <div className="overflow-x-auto px-2 py-2">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Zones ranked by registrations</caption>
              <thead className="text-muted-foreground">
                <tr>
                  {['Rank', 'Zone', 'Registered', 'Paid', 'Unpaid', 'Paid so far'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((zone) => (
                  <tr key={zone.id} className="border-t border-border">
                    <td className="px-4 py-3">{zone.rank}</td>
                    <td className="px-4 py-3 font-medium">
                      <Link to={`/admin/participants?zone=${zone.id}`} className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring">
                        {zone.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">{zone.total}</td>
                    <td className="px-4 py-3">{zone.paid}</td>
                    <td className="px-4 py-3">{zone.unpaid}</td>
                    <td className="min-w-40 px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-24 shrink-0">
                          <ProgressBar value={zone.paid} max={zone.total} label={`${zone.name} paid`} />
                        </div>
                        <span className="text-muted-foreground">{zone.total > 0 ? `${zone.paidPercent}%` : '–'}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </div>
  )
}
