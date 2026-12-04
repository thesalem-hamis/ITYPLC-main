import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, KeyRound, LoaderCircle } from 'lucide-react'
import { useState } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'

const fieldClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const passStatusLabel = (status: string) =>
  status === 'approved' ? 'Approved' : status === 'activated' ? 'Activated' : status === 'failed' ? 'Failed' : 'Pending approval'

const passStatusTone: Record<string, string> = {
  activated: 'bg-emerald-50 text-emerald-700',
  approved: 'bg-sky-50 text-sky-700',
  failed: 'bg-rose-50 text-rose-700',
  pending: 'bg-slate-100 text-slate-600',
}

export default function ToolsPassPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [availableAt, setAvailableAt] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const delegates = useQuery({
    queryKey: ['tools-pass-paid-delegates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('registrations')
        .select('id,first_name,surname,designation,zone_id,payment_confirmed_at')
        .eq('registration_status', 'registered')
        .eq('payment_status', 'paid')
        .order('surname')
        .order('first_name')
      if (error) throw error
      const ids = (data ?? []).map((row) => row.id)
      const [zonesResult, passResult] = await Promise.all([
        supabase.from('zones').select('id,name'),
        ids.length
          ? supabase.from('tools_pass_records').select('registration_id,status,activation_available_at').in('registration_id', ids)
          : Promise.resolve({ data: [], error: null }),
      ])
      if (zonesResult.error) throw zonesResult.error
      if (passResult.error) throw passResult.error
      const zoneMap = new Map((zonesResult.data ?? []).map((zone) => [zone.id, zone.name]))
      const passMap = new Map((passResult.data ?? []).map((pass) => [pass.registration_id, pass]))
      return (data ?? []).map((row) => ({
        ...row,
        zoneName: zoneMap.get(row.zone_id) ?? 'Unknown zone',
        passStatus: passMap.get(row.id)?.status ?? 'pending',
        activationAvailableAt: passMap.get(row.id)?.activation_available_at ?? null,
      }))
    },
  })

  const approve = useMutation({
    mutationFn: async () => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      if (!selected.size) throw new Error('Select at least one paid delegate.')
      const date = availableAt ? new Date(availableAt).toISOString() : null
      const { data, error } = await supabase.rpc('tools_pass_approve', {
        p_actor_id: profile.id,
        p_registration_ids: [...selected],
        p_activation_available_at: date,
      })
      if (error) throw error
      return data
    },
    onSuccess: async (count) => {
      setNotice(`${count} paid delegate(s) approved for Kings Pass tracking.`)
      setError(null)
      setSelected(new Set())
      await queryClient.invalidateQueries({ queryKey: ['tools-pass-paid-delegates'] })
    },
    onError: (mutationError) => setError(mutationError instanceof Error ? mutationError.message : 'Kings Pass approval failed.'),
  })

  const activate = useMutation({
    mutationFn: async () => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      if (!selected.size) throw new Error('Select at least one approved delegate.')
      const { data, error } = await supabase.rpc('tools_pass_activate', {
        p_actor_id: profile.id,
        p_registration_ids: [...selected],
      })
      if (error) throw error
      return data
    },
    onSuccess: async (count) => {
      setNotice(`${count} approved delegate(s) marked activated. This is a tracking update; no external Kings Pass API is currently configured.`)
      setError(null)
      setSelected(new Set())
      await queryClient.invalidateQueries({ queryKey: ['tools-pass-paid-delegates'] })
    },
    onError: (mutationError) => setError(mutationError instanceof Error ? mutationError.message : 'Kings Pass activation failed.'),
  })

  return (
    <PageContainer className="grid gap-6 py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ Kings Pass Activation</p>
        <h1 className="mt-1 text-3xl font-bold">Kings Pass Activation</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Approve paid delegates and control delayed activation. No external Kings Pass platform is currently integrated, so activation is recorded as an internal status only.
        </p>
      </header>
      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-white/80 p-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Delay activation until
          <input type="datetime-local" className={fieldClass} value={availableAt} onChange={(event) => setAvailableAt(event.target.value)} />
        </label>
        <button type="button" disabled={approve.isPending} onClick={() => approve.mutate()} className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}>
          {approve.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <KeyRound aria-hidden className="size-4" />}
          Approve selected
        </button>
        <button type="button" disabled={activate.isPending} onClick={() => activate.mutate()} className={`inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold disabled:opacity-50 ${focusRing}`}>
          {activate.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <CheckCircle2 aria-hidden className="size-4" />}
          Mark activated
        </button>
      </section>

      {delegates.isPending ? <p className="text-sm text-muted-foreground">Loading paid delegates…</p> : null}
      {delegates.isError ? <p role="alert" className="text-sm text-destructive">Paid delegates could not be loaded.</p> : null}
      {delegates.data?.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No paid delegates are available.</p> : null}
      {delegates.data?.length ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="bg-secondary text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3"><span className="sr-only">Select</span></th>
                <th className="px-4 py-3 font-semibold">Delegate</th>
                <th className="px-4 py-3 font-semibold">Zone</th>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Kings Pass status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {delegates.data.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={selected.has(row.id)}
                      onChange={(event) => setSelected((current) => {
                        const next = new Set(current)
                        if (event.target.checked) next.add(row.id)
                        else next.delete(row.id)
                        return next
                      })}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium">{row.first_name} {row.surname}</td>
                  <td className="px-4 py-3">{row.zoneName}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.designation ?? '—'}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${passStatusTone[row.passStatus] ?? passStatusTone.pending}`}>
                      {passStatusLabel(row.passStatus)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </PageContainer>
  )
}
