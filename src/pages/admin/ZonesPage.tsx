import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Copy, Loader2, X } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { GlassCard } from '@/components/shared/GlassCard'
import { Input } from '@/components/forms/controls'
import {
  ZONES_QUERY_KEY,
  fetchZoneHistory,
  fetchZoneStaff,
  fetchZones,
  inviteZoneStaff,
  setZoneStaffActive,
  type ZoneRow,
} from '@/features/zones/api'

const inputClassName =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground/65 hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/15 dark:bg-white/[0.045] dark:text-white dark:placeholder:text-white/40 disabled:cursor-not-allowed disabled:opacity-60'

const primaryButton =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

const glassButton =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-white/60 px-5 text-sm font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}

function CodeBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="mt-3 flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
      <code className="min-w-0 flex-1 break-all text-sm font-semibold">{code}</code>
      <button
        type="button"
        className={glassButton + ' h-9 shrink-0 px-3'}
        onClick={async () => {
          await navigator.clipboard.writeText(code)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  )
}

function ZoneDetail({ zone }: { zone: ZoneRow }) {
  const queryClient = useQueryClient()
  const [inviteName, setInviteName] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const staff = useQuery({
    queryKey: ['zone-staff', zone.id],
    queryFn: () => fetchZoneStaff(zone.id),
  })
  const history = useQuery({
    queryKey: ['zone-history', zone.id],
    queryFn: () => fetchZoneHistory(zone.id),
  })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['zone-staff', zone.id] })
    void queryClient.invalidateQueries({ queryKey: ['zone-history', zone.id] })
    void queryClient.invalidateQueries({ queryKey: ZONES_QUERY_KEY })
  }

  const invite = useMutation({
    mutationFn: () => inviteZoneStaff(zone.id, inviteEmail.trim(), inviteName.trim()),
    onSuccess: (result) => {
      setInviteCode(result.code)
      setError(null)
      refresh()
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not invite staff.'),
  })

  const toggle = useMutation({
    mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
      setZoneStaffActive(userId, isActive),
    onSuccess: () => refresh(),
    onError: (err) => setError(err instanceof Error ? err.message : 'Could not update staff.'),
  })

  return (
    <div className="grid gap-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{zone.zone_id_code ?? zone.name}</h2>
          <p className="text-sm text-muted-foreground">{zone.name}</p>
        </div>
        <span
          className={
            'rounded-full px-3 py-1 text-xs font-semibold ' +
            (zone.is_activated
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-amber-500/15 text-amber-700 dark:text-amber-300')
          }
        >
          {zone.is_activated ? 'Activated' : 'Not activated'}
        </span>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">Activated at</dt>
          <dd className="font-medium">{formatDate(zone.activated_at)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Admin email</dt>
          <dd className="break-all font-medium">{zone.admin_email ?? '—'}</dd>
        </div>
      </dl>

      {error && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      {!zone.is_activated && (
        <section className="grid gap-2 border-t border-border pt-5">
          <h3 className="font-semibold">First-time activation</h3>
          <p className="text-sm text-muted-foreground">
            This zone has not been activated yet. The zone representative activates it at <code>/zone/login</code> by
            entering the Zone ID, an email and a password. The email they choose becomes the zone&apos;s sign-in
            account and is shown here once activated.
          </p>
        </section>
      )}

      <section className="grid gap-3 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold">Zone staff</h3>
          <span className="text-xs text-muted-foreground">{staff.data?.length ?? 0} account(s)</span>
        </div>
        {staff.isPending ? (
          <p className="text-sm text-muted-foreground">Loading staff…</p>
        ) : staff.isError ? (
          <p className="text-sm text-destructive">Staff could not be loaded.</p>
        ) : (staff.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No staff accounts yet.</p>
        ) : (
          <ul className="grid gap-2">
            {staff.data?.map((member) => (
              <li key={member.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white/50 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{member.display_name || member.email}</p>
                  <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                </div>
                <button
                  type="button"
                  className={glassButton + ' h-9 px-3'}
                  disabled={toggle.isPending}
                  onClick={() => toggle.mutate({ userId: member.user_id, isActive: !member.is_active })}
                >
                  {member.is_active ? 'Deactivate' : 'Reactivate'}
                </button>
              </li>
            ))}
          </ul>
        )}

        {zone.is_activated && (
          <div className="grid gap-3 border-t border-border pt-4">
            <h4 className="text-sm font-semibold">Invite an additional staff member</h4>
            <p className="text-sm text-muted-foreground">
              Each person gets their own account and a single-use invitation. They cannot activate the zone with the Zone ID alone.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="invite-name" className="mb-1.5 block text-sm font-semibold">
                  Name
                </label>
                <Input id="invite-name" value={inviteName} onChange={(e) => setInviteName(e.target.value)} className={inputClassName} placeholder="e.g. Mary" />
              </div>
              <div>
                <label htmlFor="invite-email" className="mb-1.5 block text-sm font-semibold">
                  Email
                </label>
                <Input id="invite-email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className={inputClassName} placeholder="mary@example.com" />
              </div>
            </div>
            <div>
              <button type="button" className={primaryButton} disabled={invite.isPending || !inviteEmail.trim()} onClick={() => invite.mutate()}>
                {invite.isPending && <Loader2 size={15} className="animate-spin" aria-hidden />}
                {invite.isPending ? 'Inviting…' : 'Create invitation'}
              </button>
              {inviteCode && <CodeBox code={inviteCode} />}
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-3 border-t border-border pt-5">
        <h3 className="font-semibold">Activation history</h3>
        {history.isPending ? (
          <p className="text-sm text-muted-foreground">Loading history…</p>
        ) : history.isError ? (
          <p className="text-sm text-destructive">History could not be loaded.</p>
        ) : (history.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">No codes have been issued for this zone.</p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Authorization and invitation codes for this zone</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th scope="col" className="px-2 py-2 font-medium">Type</th>
                  <th scope="col" className="px-2 py-2 font-medium">Email</th>
                  <th scope="col" className="px-2 py-2 font-medium">Issued</th>
                  <th scope="col" className="px-2 py-2 font-medium">Expires</th>
                  <th scope="col" className="px-2 py-2 font-medium">Used</th>
                </tr>
              </thead>
              <tbody>
                {history.data?.map((entry) => (
                  <tr key={entry.code_id} className="border-t border-border">
                    <td className="px-2 py-2">{entry.kind === 'staff_invitation' ? 'Staff invite' : 'Zone activation'}</td>
                    <td className="px-2 py-2 break-all">{entry.email}</td>
                    <td className="px-2 py-2">{formatDate(entry.created_at)}</td>
                    <td className="px-2 py-2">{formatDate(entry.expires_at)}</td>
                    <td className="px-2 py-2">{entry.used_at ? formatDate(entry.used_at) : 'Unused'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

export default function ZonesPage() {
  const zones = useQuery({ queryKey: ZONES_QUERY_KEY, queryFn: fetchZones })
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return zones.data ?? []
    return (zones.data ?? []).filter(
      (zone) =>
        (zone.zone_id_code ?? '').toLowerCase().includes(term) ||
        zone.name.toLowerCase().includes(term),
    )
  }, [zones.data, search])

  const selected = (zones.data ?? []).find((zone) => zone.id === selectedId) ?? null

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (selected && !dialog.open) dialog.showModal()
    if (!selected && dialog.open) dialog.close()
  }, [selected])

  return (
    <PageContainer className="grid gap-6 py-10">
      <header>
        <h1 className="text-3xl font-bold">Zones</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage activation, authorization codes and individual staff accounts for every zone.
        </p>
      </header>

      <GlassCard className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="w-full sm:w-72">
            <label htmlFor="zone-search" className="mb-1.5 block text-sm font-semibold">
              Search
            </label>
            <Input
              id="zone-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={inputClassName}
              placeholder="Zone ID or name"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            {zones.data?.length ?? 0} zones · {filtered.length} shown
          </p>
        </div>

        {zones.isPending ? (
          <p className="p-5 text-sm text-muted-foreground">Loading zones…</p>
        ) : zones.isError ? (
          <p className="p-5 text-sm text-destructive">Zones could not be loaded.</p>
        ) : (
          <div className="max-h-[32rem] overflow-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">All zones and their activation status</caption>
              <thead className="sticky top-0 bg-white/90 text-muted-foreground backdrop-blur">
                <tr>
                  <th scope="col" className="px-4 py-2 font-medium">Zone ID</th>
                  <th scope="col" className="px-4 py-2 font-medium">Name</th>
                  <th scope="col" className="px-4 py-2 font-medium">Status</th>
                  <th scope="col" className="px-4 py-2 font-medium">Activated</th>
                  <th scope="col" className="px-4 py-2 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((zone) => (
                  <tr
                    key={zone.id}
                    className={'border-t border-border ' + (zone.id === selectedId ? 'bg-primary/5' : '')}
                  >
                    <td className="px-4 py-2 font-semibold">{zone.zone_id_code ?? '—'}</td>
                    <td className="px-4 py-2">{zone.name}</td>
                    <td className="px-4 py-2">
                      <span className={zone.is_activated ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
                        {zone.is_activated ? 'Activated' : 'Not activated'}
                      </span>
                    </td>
                    <td className="px-4 py-2">{formatDate(zone.activated_at)}</td>
                    <td className="px-4 py-2 text-right">
                      <button
                        type="button"
                        className={glassButton + ' h-9 px-3'}
                        aria-expanded={zone.id === selectedId}
                        aria-haspopup="dialog"
                        aria-controls="zone-management-dialog"
                        onClick={() => setSelectedId((current) => current === zone.id ? null : zone.id)}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                      No zones match “{search}”.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      <dialog
        ref={dialogRef}
        id="zone-management-dialog"
        aria-labelledby="zone-management-title"
        onClose={() => setSelectedId(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close()
        }}
        className="m-auto max-h-[min(92dvh,56rem)] w-[min(96vw,64rem)] overflow-hidden rounded-[1.75rem] border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
      >
        {selected && (
          <div className="flex max-h-[min(92dvh,56rem)] flex-col overflow-hidden">
            <header className="relative flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card/95 px-5 py-5 backdrop-blur sm:px-7">
              <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
                <span className="flex-1 bg-[#2a45e6]" />
                <span className="flex-1 bg-[#d6168f]" />
                <span className="flex-1 bg-[#ffd27a]" />
              </div>
              <div className="pt-1">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                  Zone management
                </p>
                <h2 id="zone-management-title" className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
                  Manage zone
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Review activation, staff access and invitation history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                aria-label="Close zone management"
                className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <X aria-hidden className="size-5" />
              </button>
            </header>
            <div className="min-h-0 overflow-y-auto overscroll-contain">
              <ZoneDetail key={selected.id} zone={selected} />
            </div>
          </div>
        )}
      </dialog>
    </PageContainer>
  )
}