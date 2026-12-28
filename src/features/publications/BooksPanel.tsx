import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, FileText, Loader2, Users } from 'lucide-react'

import { supabase } from '@/lib/supabase'
import type { Registration, Zone } from '@/types/domain'
import { exportKingsPass, generateParticipantBook } from './api'

interface BooksPanelProps {
  isHq: boolean
  zoneId?: string | null
}

const inputCls =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

function openUrl(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

export function BooksPanel({ isHq, zoneId }: BooksPanelProps) {
  const [search, setSearch] = useState('')
  const [zoneFilter, setZoneFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [busy, setBusy] = useState<'book' | 'kingspass' | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const zonesQuery = useQuery({
    queryKey: ['zones'],
    queryFn: async (): Promise<Pick<Zone, 'id' | 'name' | 'zone_id_code'>[]> => {
      const { data, error } = await supabase
        .from('zones')
        .select('id, name, zone_id_code')
        .order('name')
      if (error) throw error
      return data
    },
  })

  const participantsQuery = useQuery({
    queryKey: ['participants', { search, zoneFilter, statusFilter, paymentFilter }],
    queryFn: async (): Promise<Registration[]> => {
      let q = supabase
        .from('registrations')
        .select(
          'id, first_name, surname, kingschat_username, designation, title, age_group, zone_id, registration_status, payment_status, payment_submission_id, payment_confirmed_at, registration_source, email, phone, country, guardian_email, guardian_phone, consent_acknowledged, kingspass_status, kingspass_exported_at, kingspass_ticket_category, kingspass_ticket_id, kingspass_colour_scheme, kingspass_eligible, created_at, updated_at',
        )
        .order('created_at', { ascending: false })
      if (zoneFilter) q = q.eq('zone_id', zoneFilter)
      if (statusFilter) q = q.eq('registration_status', statusFilter as Registration['registration_status'])
      if (paymentFilter) q = q.eq('payment_status', paymentFilter as Registration['payment_status'])
      const { data, error } = await q
      if (error) throw error
      return data
    },
  })

  const historyQuery = useQuery({
    queryKey: ['export-history'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('export_batches')
        .select('id, export_type, status, total_rows, file_name, created_at')
        .order('created_at', { ascending: false })
        .limit(10)
      if (error) throw error
      return data
    },
  })

  const zoneName = useMemo(() => {
    const map = new Map<string, string>()
    for (const z of zonesQuery.data ?? []) map.set(z.id, z.name)
    return (id: string) => map.get(id) ?? id.slice(0, 8)
  }, [zonesQuery.data])

  const participants = useMemo(() => {
    const rows = participantsQuery.data ?? []
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((r) =>
      `${r.first_name} ${r.surname} ${r.kingschat_username ?? ''} ${r.email ?? ''}`
        .toLowerCase()
        .includes(term),
    )
  }, [participantsQuery.data, search])

  const effectiveZone = isHq ? zoneFilter || undefined : zoneId ?? undefined

  const runExport = async (kind: 'book' | 'kingspass') => {
    setBusy(kind)
    setMessage(null)
    try {
      const filter = {
        zoneId: effectiveZone,
        status: statusFilter || undefined,
        paymentStatus: paymentFilter || undefined,
      }
      const res =
        kind === 'book'
          ? await generateParticipantBook(filter)
          : await exportKingsPass(filter)
      if (res.url) {
        openUrl(res.url)
        setMessage(`Done — ${res.total} record(s) included.`)
      } else {
        setMessage('The file was generated but no download link was returned.')
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Generation failed.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="grid gap-8 p-5 sm:p-8 lg:p-10">
      <header className="border-b border-border/70 pb-6 dark:border-white/10">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Books &amp; Publications</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Delegate Handbook, participant directory, book generation and KingsPass export.
        </p>
      </header>

      {/* 1. Delegate Handbook */}
      <section className="rounded-2xl border border-border/70 bg-muted/30 p-5 dark:border-white/10 dark:bg-white/[0.04]">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FileText size={18} aria-hidden /> Delegate Handbook
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The official ITYPLC 2027 Delegate Handbook is available to registered participants on the public site.
          Participants download it from the registration page using their registration access.
        </p>
      </section>

      {/* 2. Participant directory */}
      <section className="grid gap-4">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Users size={18} aria-hidden /> Participant Registration Book
        </h2>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input
            className={inputCls}
            placeholder="Search name / KingsChat / email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {isHq && (
            <select
              className={inputCls}
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
            >
              <option value="">All zones</option>
              {(zonesQuery.data ?? []).map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          )}
          <select className={inputCls} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Any status</option>
            <option value="registered">Registered</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select className={inputCls} value={paymentFilter} onChange={(e) => setPaymentFilter(e.target.value)}>
            <option value="">Any payment</option>
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border/70 dark:border-white/10">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Book name</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Zone</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Age range</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Registered</th>
              </tr>
            </thead>
            <tbody>
              {participantsQuery.isPending && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
                    Loading participants…
                  </td>
                </tr>
              )}
              {participantsQuery.isError && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-destructive">
                    Could not load participants.
                  </td>
                </tr>
              )}
              {participants.map((r) => (
                <tr key={r.id} className="border-t border-border/60 dark:border-white/10">
                  <td className="px-4 py-3">ITYPLC 2027 Participant Registration Book</td>
                  <td className="px-4 py-3 font-medium">{r.first_name} {r.surname}</td>
                  <td className="px-4 py-3">{zoneName(r.zone_id)}</td>
                  <td className="px-4 py-3">{r.designation ?? '—'}</td>
                  <td className="px-4 py-3">{r.age_group ?? '—'}</td>
                  <td className="px-4 py-3">{r.registration_status}</td>
                  <td className="px-4 py-3">{r.payment_status}</td>
                  <td className="px-4 py-3">{new Date(r.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {!participantsQuery.isPending && !participantsQuery.isError && participants.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
                    No participants found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3 + 4. Generate book + KingsPass */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border/70 p-5 dark:border-white/10">
          <h2 className="text-lg font-bold">Generate Participant Book</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {isHq ? 'Generate a national book or a single zone.' : 'Generate your zone’s participant book.'}
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => runExport('book')}
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {busy === 'book' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Generate PDF
          </button>
        </div>

        <div className="rounded-2xl border border-border/70 p-5 dark:border-white/10">
          <h2 className="text-lg font-bold">KingsPass Export</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Export confirmed (paid) participants in a KingsPass-compatible file.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => runExport('kingspass')}
            className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border px-6 text-sm font-bold transition-colors hover:bg-muted disabled:opacity-60"
          >
            {busy === 'kingspass' ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            Export CSV
          </button>
        </div>
      </section>

      {message && (
        <p role="status" className="rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm">
          {message}
        </p>
      )}

      {/* Export history */}
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Export history</h2>
        <div className="overflow-x-auto rounded-2xl border border-border/70 dark:border-white/10">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Records</th>
                <th className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody>
              {(historyQuery.data ?? []).map((h) => (
                <tr key={h.id} className="border-t border-border/60 dark:border-white/10">
                  <td className="px-4 py-3">{h.export_type}</td>
                  <td className="px-4 py-3">{h.status}</td>
                  <td className="px-4 py-3">{h.total_rows}</td>
                  <td className="px-4 py-3">{new Date(h.created_at).toLocaleString()}</td>
                </tr>
              ))}
              {(historyQuery.data ?? []).length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                    No exports yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}