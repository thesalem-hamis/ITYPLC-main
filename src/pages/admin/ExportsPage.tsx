import { useQuery } from '@tanstack/react-query'
import { Download, FileSpreadsheet, LoaderCircle } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { supabase } from '@/lib/supabase'

const fieldClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function csvCell(value: unknown) {
  const text = value == null ? '' : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

export default function ExportsPage() {
  const [paidOnly, setPaidOnly] = useState(false)
  const [zoneId, setZoneId] = useState('all')
  const [category, setCategory] = useState('all')
  const [notice, setNotice] = useState<string | null>(null)

  const zones = useQuery({
    queryKey: ['export-zones'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id,name').order('name')
      if (error) throw error
      return data
    },
  })

  const categories = useMemo(
    () => [
      'Zonal Manager','Group Pastor','Teens Church Pastor','Youth Church Pastor',
      'Loveworld Graduate Regional Coordinator','Loveworld Graduate Zonal Coordinator','Loveworld Graduate Group Coordinator','Loveworld Graduate Church Coordinator','Loveworld Graduate Network Leader','Inner City Missions for Youth Coordinator/Leader',
      'Teens Church Coordinator','Youth Church Coordinator','TeeVo Club President',
      'TeeVo Club Leader/Executive','Royalties Fellowship Leader','Cell Leader','Nominated Delegate',
    ],
    [],
  )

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

    // Page through every matching registration (PostgREST caps a single response at 1000 rows).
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

    // Batch the ticket and Kings Pass lookups instead of one query per delegate.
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

  return (
    <PageContainer className="grid gap-6 py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ exports</p>
        <h1 className="mt-1 text-3xl font-bold">Delegate exports</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Export delegates with the current payment, zone, and category filters. The file is Excel-compatible CSV.
        </p>
      </header>

      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {zones.isError ? <p role="alert" className="text-sm text-destructive">Zones could not be loaded.</p> : null}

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
            {(zones.data ?? []).map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Registration category
          <select className={fieldClass} value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="all">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button
          type="button"
          disabled={zones.isPending}
          onClick={() => void downloadExport().catch((error) => setNotice(error instanceof Error ? error.message : 'Export failed.'))}
          className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 sm:col-span-3 ${focusRing}`}
        >
          {zones.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
          <FileSpreadsheet aria-hidden className="size-4" />
          Export delegates
        </button>
      </section>
    </PageContainer>
  )
}
