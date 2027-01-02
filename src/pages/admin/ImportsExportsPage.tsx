import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import { PageContainer } from '@/components/shared/PageContainer'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { BulkUploadPanel } from '@/features/imports/BulkUploadPanel'
import { supabase } from '@/lib/supabase'

const fieldClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

export default function ImportsExportsPage() {
  const [zoneId, setZoneId] = useState('')

  const zones = useQuery({
    queryKey: ['import-export-zones'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id, name').order('name')
      if (error) throw error
      return data
    },
  })

  const activeZoneId = zoneId || null

  return (
    <PageContainer className="grid gap-6 py-6 sm:py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ data tools</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Import &amp; Export Delegates</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Bulk import delegates from CSV, review import history, and export delegate lists to Excel-compatible CSV.
        </p>
      </header>

      <Tabs defaultValue="imports" className="w-full">
        <TabsList className="w-full grid w-full grid-cols-2">
          <TabsTrigger value="imports" className="w-full">
            Import Delegates
          </TabsTrigger>
          <TabsTrigger value="exports" className="w-full">
            Export Delegates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="imports" className="mt-6">
          {zones.isError ? (
            <p role="alert" className="text-sm text-destructive">Zones could not be loaded.</p>
          ) : null}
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

          {!zoneId ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Select a zone above to start an import.
            </p>
          ) : (
            <BulkUploadPanel zoneId={activeZoneId} />
          )}

          <section className="mt-8 grid gap-3">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Import history</span>
            </div>
            <BulkImportHistory />
          </section>
        </TabsContent>

        <TabsContent value="exports" className="mt-6">
          <ExportPanel />
        </TabsContent>
      </Tabs>
    </PageContainer>
  )
}

function BulkImportHistory() {
  const { data: history, isPending, isError } = useQuery({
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

  const statusTone: Record<string, string> = {
    completed: 'bg-emerald-50 text-emerald-700',
    pending: 'bg-amber-50 text-amber-700',
    failed: 'bg-rose-50 text-rose-700',
  }

  if (isPending) return <p className="text-sm text-muted-foreground">Loading import history…</p>
  if (isError) return <p role="alert" className="text-sm text-destructive">Import history could not be loaded.</p>
  if (!history?.length) return <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No imports have been recorded yet.</p>

  const zoneMap = new Map<string, string>()

  return (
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
          {history.map((batch) => (
            <tr key={batch.id}>
              <td className="px-4 py-3 font-medium break-all">{batch.file_name}</td>
              <td className="px-4 py-3">{zoneMap.get(batch.zone_id) ?? '—'}</td>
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
  )
}

function ExportPanel() {
  const [paidOnly, setPaidOnly] = useState(false)
  const [zoneId, setZoneId] = useState('all')
  const [category, setCategory] = useState('all')
  const [notice, setNotice] = useState<string | null>(null)

  const categories = [
    'Zonal Manager','Group Pastor','Teens Church Pastor','Youth Church Pastor',
    'Loveworld Graduate Regional Coordinator','Loveworld Graduate Zonal Coordinator','Loveworld Graduate Group Coordinator','Loveworld Graduate Church Coordinator','Loveworld Graduate Network Leader','Inner City Missions for Youth Coordinator/Leader',
    'Teens Church Coordinator','Youth Church Coordinator','TeeVo Club President',
    'TeeVo Club Leader/Executive','Royalties Fellowship Leader','Cell Leader','Nominated Delegate',
  ]

  const zones = useQuery({
    queryKey: ['export-zones'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id,name').order('name')
      if (error) throw error
      return data
    },
  })

  async function downloadExport() {
    setNotice(null)
    const rows: {
      id: string
      first_name: string
      surname: string
      designation: string | null
      zone_id: string
      payment_status: string
      payment_confirmed_at: string | null
      email: string | null
      phone: string | null
      kingschat_username: string | null
    }[] = []

    const pageSize = 1000
    for (let from = 0; ; from += pageSize) {
      let query = supabase
        .from('registrations')
        .select('id,first_name,surname,designation,zone_id,payment_status,payment_confirmed_at,email,phone,kingschat_username')
        .eq('registration_status', 'registered')
        .order('surname')
        .order('first_name')
        .order('id')
      if (paidOnly) query = query.eq('payment_status', 'paid')
      if (zoneId !== 'all') query = query.eq('zone_id', zoneId)
      if (category !== 'all') query = query.eq('designation', category)
      const { data, error } = await query.range(from, from + pageSize - 1)
      if (error) throw error
      rows.push(...(data ?? []))
      if (!data || data.length < pageSize) break
    }

    const ticketIssued = new Set<string>()
    const passStatus = new Map<string, string>()
    const ids = rows.map((row) => row.id)
    if (ids.length > 0) {
      const [ticketsResult, passesResult] = await Promise.all([
        supabase.from('registration_tickets').select('registration_id').in('registration_id', ids),
        supabase.from('tools_pass_records').select('registration_id,status').in('registration_id', ids),
      ])
      if (ticketsResult.error) throw ticketsResult.error
      if (passesResult.error) throw passesResult.error
      for (const ticket of ticketsResult.data ?? []) ticketIssued.add(ticket.registration_id)
      for (const pass of passesResult.data ?? []) passStatus.set(pass.registration_id, pass.status)
    }

    const zoneMap = new Map((zones.data ?? []).map((zone) => [zone.id, zone.name]))
    const header = [
      'Delegate Name','Delegate ID','Zone','Registration Category','Payment Status','Payment Date',
      'QR Code Status','Kings Pass Status','Email','Phone','KingsChat',
    ]
    const lines = [header.map(csvCell).join(',')]
    for (const row of rows) {
      lines.push([
        `${row.first_name} ${row.surname}`.trim(),
        row.id,
        zoneMap.get(row.zone_id) ?? '',
        row.designation ?? '',
        row.payment_status,
        row.payment_confirmed_at ?? '',
        ticketIssued.has(row.id) ? 'Issued' : 'Pending',
        passStatus.get(row.id) ?? 'pending',
        row.email ?? '',
        row.phone ?? '',
        row.kingschat_username ?? '',
      ].map(csvCell).join(','))
    }

    const blob = new Blob(['\ufeff', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `ityplc-delegates-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
    setNotice(`${rows.length} delegates exported for Excel-compatible CSV download.`)
  }

  function csvCell(value: unknown) {
    const text = value == null ? '' : String(value)
    return `"${text.replace(/"/g, '""')}"`
  }

  if (zones.isError) {
    return <p role="alert" className="text-sm text-destructive">Zones could not be loaded.</p>
  }

  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-white/80 p-5 sm:grid-cols-3">
      <label className="grid gap-1.5 text-sm font-medium">
        Payment status
        <select className={fieldClass} value={paidOnly ? 'paid' : 'all'} onChange={(event) => setPaidOnly(event.target.value === 'paid')}>
          <option value="all">All delegates</option>
          <option value="paid">Paid delegates only</option>
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Zone
        <select className={fieldClass} value={zoneId} onChange={(event) => setZoneId(event.target.value)}>
          <option value="all">All zones</option>
          {(zones.data ?? []).map((zone) => (
            <option key={zone.id} value={zone.id}>{zone.name}</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Registration category
        <select className={fieldClass} value={category} onChange={(event) => setCategory(event.target.value)}>
          <option value="all">All categories</option>
          {categories.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </label>
      <button
        type="button"
        disabled={zones.isPending}
        onClick={() => void downloadExport().catch((error) => setNotice(error instanceof Error ? error.message : 'Export failed.'))}
        className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:col-span-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`}
      >
        {zones.isPending ? <span className="size-4 animate-spin" /> : '↓'}
        Export delegates
      </button>

      {notice ? (
        <p role="status" className="col-span-3 rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </p>
      ) : null}
    </section>
  )
}
