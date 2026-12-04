import { useQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { BulkUploadPanel } from '@/features/imports/BulkUploadPanel'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'

const fieldClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

const statusTone: Record<string, string> = {
  completed: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  failed: 'bg-rose-50 text-rose-700',
}

export default function ImportsPage() {
  const { profile } = useAuth()
  const isHq = profile?.role === 'hq_admin'
  const [zoneId, setZoneId] = useState('')

  const zones = useQuery({
    queryKey: ['import-zones'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id, name').order('name')
      if (error) throw error
      return data
    },
    enabled: isHq,
  })

  const history = useQuery({
    queryKey: ['import-history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('import_batches')
        .select('id, zone_id, file_name, status, total_rows, valid_rows, error_rows, imported_rows, created_at')
        .order('created_at', { ascending: false })
        .limit(20)
      if (error) throw error
      return data
    },
  })

  const zoneNames = useMemo(
    () => new Map((zones.data ?? []).map((zone) => [zone.id, zone.name])),
    [zones.data],
  )

  const activeZoneId = isHq ? zoneId || null : null

  return (
    <PageContainer className="grid gap-6 py-6 sm:py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ imports</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Bulk import delegates</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Upload an Excel-exported CSV, match its columns, review every row, then import. Duplicates and invalid rows are flagged before anything is saved, and imported delegates stay unpaid until the Super Admin confirms payment.
        </p>
      </header>

      {isHq ? (
        <section className="grid gap-3 rounded-2xl border border-border bg-white/80 p-4 sm:grid-cols-[minmax(12rem,20rem)] sm:items-end sm:p-5">
          <label className="grid gap-1.5 text-sm font-medium">
            Import into zone
            <select className={fieldClass} value={zoneId} onChange={(event) => setZoneId(event.target.value)}>
              <option value="">Select a zone…</option>
              {(zones.data ?? []).map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-xs text-muted-foreground sm:pb-2.5">
            {zoneId ? 'Ready to import into the selected zone.' : 'Choose a zone to enable importing.'}
          </p>
        </section>
      ) : null}

      {isHq && !activeZoneId ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Select a zone above to start an import.
        </p>
      ) : (
        <BulkUploadPanel zoneId={activeZoneId} />
      )}

      <section className="grid gap-3">
        <div className="flex items-center gap-2">
          <History aria-hidden className="size-4 text-muted-foreground" />
          <h2 className="font-display text-base font-bold sm:text-lg">Previous imports</h2>
        </div>
        {history.isPending ? <p className="text-sm text-muted-foreground">Loading import history…</p> : null}
        {history.isError ? <p role="alert" className="text-sm text-destructive">Import history could not be loaded.</p> : null}
        {history.data?.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No imports have been recorded yet.</p>
        ) : null}
        {history.data?.length ? (
          <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <thead className="bg-secondary text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">File</th>
                  <th className="px-4 py-3 font-semibold">Zone</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-right font-semibold">Rows</th>
                  <th className="px-4 py-3 text-right font-semibold">Imported</th>
                  <th className="px-4 py-3 text-right font-semibold">Errors</th>
                  <th className="px-4 py-3 font-semibold">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.data.map((batch) => (
                  <tr key={batch.id}>
                    <td className="px-4 py-3 font-medium break-all">{batch.file_name}</td>
                    <td className="px-4 py-3">{zoneNames.get(batch.zone_id) ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${statusTone[batch.status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {batch.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{batch.total_rows}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{batch.imported_rows}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{batch.error_rows}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{new Date(batch.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </PageContainer>
  )
}