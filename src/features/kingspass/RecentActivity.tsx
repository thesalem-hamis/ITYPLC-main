import { useState } from 'react'

import { when, type Issuance } from './status'

interface Props {
  log: Issuance[]
  names: Map<string, string>
  onOpen: (registrationId: string) => void
}

export function RecentActivity({ log, names, onOpen }: Props) {
  const [filter, setFilter] = useState<'All' | 'Success' | 'Failed'>('All')
  const shown = log.filter((i) => filter === 'All' || i.success === (filter === 'Success')).slice(0, 10)

  return (
    <section id="issuance-activity" className="@container scroll-mt-20 rounded-2xl border border-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <h2 className="font-bold">Recent issuance activity</h2>
        <div className="flex gap-1">
          {(['All', 'Success', 'Failed'] as const).map((name) => (
            <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)} className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === name ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{name}</button>
          ))}
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">No issuance attempts to show.</p>
      ) : (
        <>
        <ul className="divide-y divide-border border-t border-border @2xl:hidden">
          {shown.map((item) => (
            <li key={item.id} className="grid gap-1 p-4 text-sm">
              <div className="flex justify-between gap-3">
                <button type="button" onClick={() => onOpen(item.registration_id)} className="text-left font-semibold text-primary">{names.get(item.registration_id) ?? 'Unknown delegate'}</button>
                <span className={`font-semibold ${item.success ? 'text-emerald-700' : 'text-rose-700'}`}>{item.success ? 'Success' : 'Failed'}</span>
              </div>
              {item.error_message && <p>{item.error_message}</p>}
              <p className="text-xs text-muted-foreground">{when(item.created_at)} · KP-{item.batch_id.slice(0, 8)}</p>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto @2xl:block">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="bg-secondary text-xs text-muted-foreground">
              <tr>{['Date and time', 'Delegate', 'Result', 'Error', 'Batch'].map((h) => <th key={h} className="px-4 py-2 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 whitespace-nowrap">{when(item.created_at)}</td>
                  <td className="px-4 py-2"><button type="button" onClick={() => onOpen(item.registration_id)} className="font-semibold text-primary hover:underline">{names.get(item.registration_id) ?? 'Unknown delegate'}</button></td>
                  <td className={`px-4 py-2 font-semibold ${item.success ? 'text-emerald-700' : 'text-rose-700'}`}>{item.success ? 'Success' : 'Failed'}</td>
                  <td className="px-4 py-2">{item.error_message ?? '—'}</td>
                  <td className="px-4 py-2 text-muted-foreground">KP-{item.batch_id.slice(0, 8)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  )
}