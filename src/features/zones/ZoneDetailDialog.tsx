
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, X } from 'lucide-react'

import { Input } from '@/components/forms/controls'
import { cn } from '@/lib/utils'
import {
  ZONES_QUERY_KEY,
  createZoneStaffAccount,
  fetchZoneHistory,
  fetchZoneStaff,
  setZoneStaffActive,
  updateZoneStaff,
  type ZoneAnalytics,
  type ZoneRow,
} from '@/features/zones/api'
import { useAuth } from '@/lib/auth-context'
import { ghostButton, inputClassName, primaryButton } from './zoneStyles'
import { formatDate } from './zoneUtils'

function AnalyticsStats({ analytics }: { analytics: ZoneAnalytics }) {
  const stats = [
    { label: 'Registered', value: analytics.total_registered },
    { label: 'Paid', value: analytics.paid },
    { label: 'Unpaid', value: analytics.unpaid },
    { label: 'Zone managers', value: analytics.zone_managers },
    { label: 'Cell leaders', value: analytics.cell_leaders },
    { label: 'Pending', value: analytics.pending },
  ]

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-xl bg-muted/40 px-4 py-3">
          <dt className="text-xs text-muted-foreground">{stat.label}</dt>
          <dd className="mt-1 font-display text-xl font-bold tabular-nums">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function ZoneDetail({
  zone,
  analytics,
}: {
  zone: ZoneRow
  analytics?: ZoneAnalytics
}) {
  const queryClient = useQueryClient()
  const { profile } = useAuth()

  const [staffName, setStaffName] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffPassword, setStaffPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [createSuccess, setCreateSuccess] = useState<string | null>(null)

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')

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
    void queryClient.invalidateQueries({
      queryKey: ['zone-staff', zone.id],
    })

    void queryClient.invalidateQueries({
      queryKey: ['zone-history', zone.id],
    })

    void queryClient.invalidateQueries({
      queryKey: ZONES_QUERY_KEY,
    })
  }

  const createStaff = useMutation({
    mutationFn: () => {
      const name = staffName.trim()
      const email = staffEmail.trim().toLowerCase()

      if (!name) {
        throw new Error('Enter the staff member’s full name.')
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Enter a valid email address.')
      }

      if (staffPassword.length < 8) {
        throw new Error('Password must contain at least 8 characters.')
      }

      if (staffPassword !== confirmPassword) {
        throw new Error('The passwords do not match.')
      }

      return createZoneStaffAccount({
        zoneId: zone.id,
        displayName: name,
        email,
        password: staffPassword,
      })
    },

    onSuccess: () => {
      setStaffName('')
      setStaffEmail('')
      setStaffPassword('')
      setConfirmPassword('')
      setError(null)
      setCreateSuccess('Staff account created successfully. The staff member can now log in with their email and password.')
      refresh()
    },

    onError: (err) => {
      setCreateSuccess(null)
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create the staff account.',
      )
    },
  })

  const toggle = useMutation({
    mutationFn: ({
      userId,
      isActive,
    }: {
      userId: string
      isActive: boolean
    }) => setZoneStaffActive(userId, isActive),

    onSuccess: () => {
      setError(null)
      refresh()
    },

    onError: (err) =>
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update staff.',
      ),
  })

  const saveDetails = useMutation({
    mutationFn: () => {
      if (!profile?.id) {
        throw new Error('Your administrator session is unavailable.')
      }

      if (!editingId) {
        throw new Error('Select a staff member first.')
      }

      if (!editName.trim()) {
        throw new Error('Enter the staff member’s name.')
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) {
        throw new Error('Enter a valid email address.')
      }

      return updateZoneStaff(
        profile.id,
        editingId,
        editName.trim(),
        editEmail.trim(),
      )
    },

    onSuccess: () => {
      setEditingId(null)
      setError(null)
      refresh()
    },

    onError: (err) =>
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update staff.',
      ),
  })

  return (
    <div className="grid gap-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">
            {zone.zone_id_code ?? zone.name}
          </h2>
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
          <dd className="break-all font-medium">
            {zone.admin_email ?? '—'}
          </dd>
        </div>
      </dl>

      {analytics ? <AnalyticsStats analytics={analytics} /> : null}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          {error}
        </p>
      )}

      {createSuccess && (
        <p
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          {createSuccess}
        </p>
      )}

      {!zone.is_activated && (
        <section className="grid gap-2 border-t border-border pt-5">
          <h3 className="font-semibold">First-time activation</h3>

          <p className="text-sm text-muted-foreground">
            This zone has not been activated yet. The zone representative
            activates it at <code>/zone/login</code> by entering the Zone ID,
            an email and a password. The email they choose becomes the
            zone&apos;s sign-in account and is shown here once activated.
          </p>
        </section>
      )}

      <section className="grid gap-3 border-t border-border pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold">Zone staff</h3>

          <span className="text-xs text-muted-foreground">
            {staff.data?.length ?? 0} account(s)
          </span>
        </div>

        {staff.isPending ? (
          <p className="text-sm text-muted-foreground">Loading staff…</p>
        ) : staff.isError ? (
          <p className="text-sm text-destructive">
            Staff could not be loaded.
          </p>
        ) : (staff.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">
            No staff accounts yet.
          </p>
        ) : (
          <ul className="grid gap-2">
            {staff.data?.map((member) => (
              <li
                key={member.user_id}
                className="rounded-xl border border-border bg-muted/30 px-4 py-3"
              >
                {editingId === member.user_id ? (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor={`edit-name-${member.user_id}`}
                        className="mb-1.5 block text-xs font-semibold"
                      >
                        Name
                      </label>

                      <Input
                        id={`edit-name-${member.user_id}`}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`edit-email-${member.user_id}`}
                        className="mb-1.5 block text-xs font-semibold"
                      >
                        Email
                      </label>

                      <Input
                        id={`edit-email-${member.user_id}`}
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className={inputClassName}
                      />
                    </div>

                    <div className="flex gap-2 sm:col-span-2">
                      <button
                        type="button"
                        className={cn(primaryButton, 'h-9 px-4')}
                        disabled={saveDetails.isPending}
                        onClick={() => saveDetails.mutate()}
                      >
                        {saveDetails.isPending ? 'Saving…' : 'Save'}
                      </button>

                      <button
                        type="button"
                        className={cn(ghostButton, 'h-9 px-4')}
                        disabled={saveDetails.isPending}
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {member.display_name || member.email}
                      </p>

                      <p className="truncate text-xs text-muted-foreground">
                        {member.email}
                      </p>

                      <p className="mt-1 text-xs">
                        {member.is_active ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            Active
                          </span>
                        ) : (
                          <span className="text-destructive">
                            Inactive
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={cn(ghostButton, 'h-9 px-3')}
                        onClick={() => {
                          setEditingId(member.user_id)
                          setEditName(member.display_name || '')
                          setEditEmail(member.email)
                          setError(null)
                          setCreateSuccess(null)
                        }}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className={cn(ghostButton, 'h-9 px-3')}
                        disabled={toggle.isPending}
                        onClick={() =>
                          toggle.mutate({
                            userId: member.user_id,
                            isActive: !member.is_active,
                          })
                        }
                      >
                        {member.is_active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {zone.is_activated && (
          <div className="grid gap-4 border-t border-border pt-5">
            <div>
              <h4 className="text-sm font-semibold">
                Create a staff account
              </h4>

              <p className="mt-1 text-sm text-muted-foreground">
                Create an individual login account for another staff member.
                Their account will be activated immediately and they can sign
                in using the email address and password you provide.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="staff-full-name"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Full name
                </label>

                <Input
                  id="staff-full-name"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className={inputClassName}
                  placeholder="Enter full name"
                  autoComplete="name"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-email"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Email address
                </label>

                <Input
                  id="staff-email"
                  type="email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className={inputClassName}
                  placeholder="staff@example.com"
                  autoComplete="email"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-password"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Password
                </label>

                <Input
                  id="staff-password"
                  type="password"
                  value={staffPassword}
                  onChange={(e) => setStaffPassword(e.target.value)}
                  className={inputClassName}
                  placeholder="Minimum 8 characters"
                  autoComplete="new-password"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-confirm-password"
                  className="mb-1.5 block text-sm font-semibold"
                >
                  Confirm password
                </label>

                <Input
                  id="staff-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClassName}
                  placeholder="Enter password again"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <div>
              <button
                type="button"
                className={cn(primaryButton, 'min-h-10')}
                disabled={createStaff.isPending}
                onClick={() => {
                  setError(null)
                  setCreateSuccess(null)
                  createStaff.mutate()
                }}
              >
                {createStaff.isPending && (
                  <Loader2
                    size={15}
                    className="animate-spin"
                    aria-hidden
                  />
                )}

                {createStaff.isPending
                  ? 'Creating account…'
                  : 'Create Staff Account'}
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="grid gap-3 border-t border-border pt-5">
        <div>
          <h3 className="font-semibold">Activation history</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Previously issued zone activation and staff invitation records
            remain available here.
          </p>
        </div>

        {history.isPending ? (
          <p className="text-sm text-muted-foreground">
            Loading history…
          </p>
        ) : history.isError ? (
          <p className="text-sm text-destructive">
            History could not be loaded.
          </p>
        ) : (history.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-muted-foreground">
            No activation or invitation records for this zone.
          </p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Previous authorization and invitation records for this zone
              </caption>

              <thead className="text-muted-foreground">
                <tr>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Type
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Email
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Issued
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Expires
                  </th>
                  <th scope="col" className="px-2 py-2 font-medium">
                    Used
                  </th>
                </tr>
              </thead>

              <tbody>
                {history.data?.map((entry) => (
                  <tr
                    key={entry.code_id}
                    className="border-t border-border"
                  >
                    <td className="px-2 py-2">
                      {entry.kind === 'staff_invitation'
                        ? 'Previous staff invite'
                        : 'Zone activation'}
                    </td>

                    <td className="break-all px-2 py-2">
                      {entry.email}
                    </td>

                    <td className="px-2 py-2">
                      {formatDate(entry.created_at)}
                    </td>

                    <td className="px-2 py-2">
                      {formatDate(entry.expires_at)}
                    </td>

                    <td className="px-2 py-2">
                      {entry.used_at
                        ? formatDate(entry.used_at)
                        : 'Unused'}
                    </td>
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

interface ZoneDetailDialogProps {
  zone: ZoneRow | null
  analytics?: ZoneAnalytics
  onClose: () => void
}

/** Modal for zone performance, activation, staff accounts and access history. */
export function ZoneDetailDialog({
  zone,
  analytics,
  onClose,
}: ZoneDetailDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (zone && !dialog.open) dialog.showModal()
    if (!zone && dialog.open) dialog.close()
  }, [zone])

  return (
    <dialog
      ref={dialogRef}
      id="zone-management-dialog"
      aria-labelledby="zone-management-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          dialogRef.current?.close()
        }
      }}
      className="m-auto max-h-[min(92dvh,56rem)] w-[min(96vw,64rem)] overflow-hidden rounded-[1.75rem] border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      {zone && (
        <div className="flex max-h-[min(92dvh,56rem)] flex-col overflow-hidden">
          <header className="relative flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card/95 px-5 py-5 backdrop-blur sm:px-7">
            <div
              aria-hidden
              className="absolute inset-x-0 top-0 flex h-1"
            >
              <span className="flex-1 bg-[#2a45e6]" />
              <span className="flex-1 bg-[#d6168f]" />
              <span className="flex-1 bg-[#ffd27a]" />
            </div>

            <div className="pt-1">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Zone management
              </p>

              <h2
                id="zone-management-title"
                className="mt-1 text-xl font-bold tracking-tight sm:text-2xl"
              >
                {zone.zone_id_code
                  ? `${zone.zone_id_code} ZONE`
                  : zone.name}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Performance, activation, staff accounts and access history.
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
            <ZoneDetail
              key={zone.id}
              zone={zone}
              analytics={analytics}
            />
          </div>
        </div>
      )}
    </dialog>
  )
}
