
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Target,
  User,
  Users,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { formatColourScheme } from '@/features/kingspass/classification'

export type NotificationDelegate = {
  id: string
  first_name: string
  surname: string
  designation: string | null
  zone_id: string
  kingschat_username: string | null
  payment_status: string
  kingspass_ticket_category: string | null
  kingspass_ticket_id: string | null
  kingspass_colour_scheme: string[] | null
  kingspass_eligible: boolean
}

export type NotificationRecord = {
  id: string
  registration_id: string
  kcusername: string
  message: string
  status: string
  error_message: string | null
  error_code: string | null
  attempt_number: number
  sent_at: string | null
  created_at: string
  ticket_id?: string | null
}

type Notice = {
  text: string
  bad?: boolean
}

const TICKET_IDS: Record<string, number> = {
  'Zonal Manager': 2640,
  'Teens Church Pastor': 2641,
  'Teens Church Coordinator': 2642,
  'TeeVo Club President': 2643,
  'Royalties Fellowship Leader': 2644,
  'Cell Leader': 2645,
  'Nominated Delegates & Others': 2646,
  'Group Pastor': 2670,
  'Youth Church Pastor': 2671,
  'Youth Church Coordinator': 2672,
  'Loveworld Graduate Network Coordinator/Leader': 2673,
  'Inner City Missions for Youth Coordinator/Leader': 2674,
  'International Delegate TeeVo Club President': 2675,
  'TeeVo Club Leader/Executive': 2676,
  'International Delegate TeeVo Club Leader/Executive': 2677,
  'International Delegate Royalties Fellowship Leader': 2678,
  'International Delegate Cell Leader': 2679,
  'International Delegate Nominee': 2680,
}

// These statuses are not safe to resend automatically.
// "Unknown" is included because the API may have accepted an invitation
// even though the function did not receive a conclusive response.
const BLOCKING_STATUSES = new Set([
  'accepted',
  'delivered',
  'pending',
  'sending',
  'unknown',
])

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

function normaliseUsername(value: string | null | undefined) {
  return (value ?? '').trim().replace(/^@+/, '')
}

function getLatestRecords(records: NotificationRecord[]) {
  const map = new Map<string, NotificationRecord>()

  // The query is ordered newest first. Keep the first record per registration.
  for (const record of records) {
    if (!map.has(record.registration_id)) {
      map.set(record.registration_id, record)
    }
  }

  return map
}

export default function KingsChatNotificationsPage() {
  const queryClient = useQueryClient()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')

  const {
    data: delegates = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['kings-chat-notifications-delegates'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('registrations')
        .select(
          'id, first_name, surname, designation, zone_id, kingschat_username, payment_status, kingspass_ticket_category, kingspass_ticket_id, kingspass_colour_scheme, kingspass_eligible',
        )
        .eq('payment_status', 'paid')
        .order('surname', { ascending: true })

      if (error) throw error
      return (data ?? []) as NotificationDelegate[]
    },
  })

  const {
    data: notifications = [],
    isLoading: notifLoading,
  } = useQuery({
    queryKey: ['kings-chat-notifications-records'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kings_chat_notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(500)

      if (error) throw error
      return (data ?? []) as NotificationRecord[]
    },
  })

  const { data: zones = [] } = useQuery({
    queryKey: ['kings-chat-notifications-zones'],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zones')
        .select('id, name')
        .order('name')

      if (error) throw error
      return (data ?? []) as Array<{ id: string; name: string }>
    },
  })

  const zoneById = useMemo(
    () => new Map(zones.map((zone) => [zone.id, zone.name])),
    [zones],
  )

  const latestNotificationByRegistration = useMemo(
    () => getLatestRecords(notifications),
    [notifications],
  )

  const [isLive, setIsLive] = useState(false)

  useEffect(() => {
    const channel = supabase
      .channel('kings-chat-notifications-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'registrations' },
        (payload) => {
          queryClient.setQueryData<NotificationDelegate[]>(
            ['kings-chat-notifications-delegates'],
            (old = []) => {
              if (payload.eventType === 'DELETE') {
                return old.filter((d) => d.id !== (payload.old as { id: string }).id)
              }
              const incoming = payload.new as NotificationDelegate
              if (incoming.payment_status !== 'paid') {
                return old.filter((d) => d.id !== incoming.id)
              }
              const idx = old.findIndex((d) => d.id === incoming.id)
              if (idx === -1) return [...old, incoming].sort((a, b) => a.surname.localeCompare(b.surname))
              const next = [...old]
              next[idx] = incoming
              return next
            },
          )
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'kings_chat_notifications' },
        (payload) => {
          queryClient.setQueryData<NotificationRecord[]>(
            ['kings-chat-notifications-records'],
            (old = []) => {
              if (payload.eventType === 'DELETE') {
                return old.filter((r) => r.id !== (payload.old as { id: string }).id)
              }
              const incoming = payload.new as NotificationRecord
              const idx = old.findIndex((r) => r.id === incoming.id)
              if (idx === -1) return [incoming, ...old]
              const next = [...old]
              next[idx] = incoming
              return next
            },
          )
        },
      )
      .subscribe((status) => {
        setIsLive(status === 'SUBSCRIBED')
      })

    return () => { void supabase.removeChannel(channel); setIsLive(false) }
  }, [queryClient])

  // The server resolves the actual ticket ID from the live King's Pass API.
  // This front-end whitelist only prevents obviously unmapped categories
  // from being selected.
  const sendableDelegates = useMemo(
    () =>
      delegates.filter((delegate) => {
        const username = normaliseUsername(delegate.kingschat_username)
        const category = delegate.kingspass_ticket_category?.trim()

        if (!username || !category || !TICKET_IDS[category]) return false

        const latest = latestNotificationByRegistration.get(delegate.id)
        if (latest && BLOCKING_STATUSES.has(latest.status)) return false

        return true
      }),
    [delegates, latestNotificationByRegistration],
  )

  const selectedDelegates = useMemo(
    () => sendableDelegates.filter((delegate) => selectedIds.has(delegate.id)),
    [sendableDelegates, selectedIds],
  )

  const selectedCount = selectedDelegates.length

  const { eligibleCount, hasKingschat, missingRequirements } = useMemo(() => ({
    eligibleCount: delegates.length,
    hasKingschat: delegates.filter((d) => normaliseUsername(d.kingschat_username)).length,
    missingRequirements: delegates.filter((d) => {
      const username = normaliseUsername(d.kingschat_username)
      const category = d.kingspass_ticket_category?.trim()
      return !username || !category || !TICKET_IDS[category]
    }).length,
  }), [delegates])

  const notificationStats = useMemo(() => {
    const latest = [...latestNotificationByRegistration.values()]
    return {
      pending: latest.filter((item) => item.status === 'pending').length,
      sending: latest.filter((item) => item.status === 'sending').length,
      accepted: latest.filter((item) => item.status === 'accepted').length,
      delivered: latest.filter((item) => item.status === 'delivered').length,
      failed: latest.filter((item) => item.status === 'failed').length,
      unknown: latest.filter((item) => item.status === 'unknown').length,
    }
  }, [latestNotificationByRegistration])

  const filteredDelegates = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return delegates

    return delegates.filter((delegate) => {
      // Always keep previously selected delegates visible so search doesn't deselect them
      if (selectedIds.has(delegate.id)) return true

      const searchable = [
        delegate.first_name,
        delegate.surname,
        delegate.zone_id,
        zoneById.get(delegate.zone_id),
        delegate.designation,
        delegate.kingschat_username,
        delegate.kingspass_ticket_category,
        ...(delegate.kingspass_colour_scheme ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchable.includes(term)
    })
  }, [delegates, searchTerm, zoneById, selectedIds])

  const allVisibleSendableSelected =
    filteredDelegates.filter((delegate) =>
      sendableDelegates.some((item) => item.id === delegate.id),
    ).length > 0 &&
    filteredDelegates
      .filter((delegate) =>
        sendableDelegates.some((item) => item.id === delegate.id),
      )
      .every((delegate) => selectedIds.has(delegate.id))

  const allSendableSelected =
    sendableDelegates.length > 0 &&
    sendableDelegates.every((delegate) => selectedIds.has(delegate.id))

  const toggleSelect = (id: string) => {
    setSelectedIds((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllVisible = () => {
    const visibleIds = filteredDelegates
      .filter((delegate) =>
        sendableDelegates.some((item) => item.id === delegate.id),
      )
      .map((delegate) => delegate.id)

    setSelectedIds((previous) => {
      const next = new Set(previous)

      if (visibleIds.length > 0 && visibleIds.every((id) => next.has(id))) {
        visibleIds.forEach((id) => next.delete(id))
      } else {
        visibleIds.forEach((id) => next.add(id))
      }

      return next
    })
  }

  const toggleAll = () => {
    const allIds = sendableDelegates.map((delegate) => delegate.id)

    setSelectedIds((previous) => {
      const next = new Set(previous)

      if (allIds.length > 0 && allIds.every((id) => next.has(id))) {
        allIds.forEach((id) => next.delete(id))
      } else {
        allIds.forEach((id) => next.add(id))
      }

      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  const refreshData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['kings-chat-notifications-records'] }),
      queryClient.invalidateQueries({ queryKey: ['kings-chat-notifications-delegates'] }),
    ])
  }

  const submitInvitationRequest = async (registrationIds: string[]) => {
    if (registrationIds.length === 0 || sending) return

    setSending(true)
    setNotice(null)

    try {
      const { data, error } = await supabase.functions.invoke(
        'kings-chat-notify',
        {
          body: { registrationIds },
        },
      )

      if (error) throw error

      const accepted = Number(data?.accepted ?? 0)
      const failed = Number(data?.failed ?? 0)
      const skipped = Number(data?.skipped ?? 0)

      setNotice({
        text: `Invitation request completed. Accepted by King's Pass: ${accepted}. Failed: ${failed}. Skipped: ${skipped}. Check the invitation history for individual results.`,
        bad: failed > 0,
      })

      setSelectedIds(new Set())
      setConfirmOpen(false)
      await refreshData()
    } catch (err) {
      setNotice({
        text:
          err instanceof Error
            ? err.message
            : 'Could not submit the invitation request.',
        bad: true,
      })
    } finally {
      setSending(false)
    }
  }

  const sendInvitations = async () => {
    await submitInvitationRequest(selectedDelegates.map((delegate) => delegate.id))
  }

  const retryFailed = async () => {
    // Retry only registrations whose latest recorded attempt is failed.
    // Older failed records must not override a newer accepted/unknown record.
    const failedRegistrationIds = [
      ...latestNotificationByRegistration.values(),
    ]
      .filter((record) => record.status === 'failed')
      .map((record) => record.registration_id)
      .filter((id) => delegates.some((delegate) => delegate.id === id))

    if (failedRegistrationIds.length === 0) {
      setNotice({ text: 'There are no latest failed invitations to retry.' })
      return
    }

    await submitInvitationRequest(failedRegistrationIds)
  }

  if (isLoading) {
    return (
      <PageContainer className="py-10">
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
            <RefreshCw className="size-5 animate-spin text-primary" />
          </div>
          <p className="text-sm font-medium text-foreground">
            Loading invitation dashboard
          </p>
          <p className="text-xs text-muted-foreground">
            Fetching paid and eligible delegates...
          </p>
        </div>
      </PageContainer>
    )
  }

  if (error) {
    return (
      <PageContainer className="py-10">
        <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 text-destructive" />
            <div>
              <h2 className="font-semibold text-foreground">
                Unable to load delegates
              </h2>
              <p role="alert" className="mt-1 text-sm text-destructive">
                {(error as Error).message}
              </p>
              <Button
                onClick={() =>
                  void queryClient.invalidateQueries({
                    queryKey: ['kings-chat-notifications-delegates'],
                  })
                }
                variant="outline"
                size="sm"
                className="mt-4"
              >
                <RefreshCw className="mr-2 size-4" />
                Try again
              </Button>
            </div>
          </div>
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer className="grid gap-7 py-6 sm:py-9">
      <header className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-primary/[0.06] blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1.5 text-xs font-semibold tracking-wide text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              HQ ADMINISTRATION
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              King's Pass Delegate Invitations
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">
              Review paid and eligible delegates, then manually send individual
              King's Pass invitations using each delegate's registered King's
              Chat username and assigned ticket category.
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium">
              <span className={cn(
                'size-2 rounded-full',
                isLive ? 'animate-pulse bg-emerald-500' : 'bg-slate-400',
              )} />
              <span className={isLive ? 'text-emerald-700' : 'text-muted-foreground'}>
                {isLive ? 'Live — updates automatically' : 'Connecting…'}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-border bg-background/80 p-4">
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10">
              <ShieldCheck className="size-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Paid
              </p>
              <p className="text-2xl font-bold tabular-nums text-foreground transition-all duration-300">
                {eligibleCount.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            Payment confirmed
          </span>
          <span className="inline-flex items-center gap-2">
            <User className="size-4" />
            King's Chat username required
          </span>
          <span className="inline-flex items-center gap-2">
            <Target className="size-4" />
            Mapped ticket category required
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock3 className="size-4" />
            Manually initiated by HQ
          </span>
        </div>
      </header>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Invitation overview
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className={cn('size-1.5 rounded-full', isLive ? 'animate-pulse bg-emerald-500' : 'bg-slate-400')} />
            {isLive ? 'Live · ' : ''}Latest recorded status per delegate
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <StatCard title="Paid" value={eligibleCount} icon={Users} tone="primary" />
          <StatCard title="Username Available" value={hasKingschat} icon={User} tone="success" />
          <StatCard title="Missing Requirements" value={missingRequirements} icon={AlertCircle} tone="warning" />
          <StatCard title="Selected" value={selectedCount} icon={Check} tone="info" />
          <StatCard title="Accepted" value={notificationStats.accepted} icon={CheckCircle2} tone="success" />
          <StatCard title="Failed" value={notificationStats.failed} icon={AlertCircle} tone="danger" />
        </div>
      </section>

      <section className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -mt-2 size-4 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search name, zone, designation, username, ticket category or colour..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setSearchTerm('')
            }}
            className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-20 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
          {searchTerm.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 -mt-2 h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
              onClick={() => setSearchTerm('')}
            >
              Clear
            </Button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Showing {filteredDelegates.length} of {eligibleCount} delegates
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Recipient selection</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Select delegates who have not already received an accepted or
              unresolved invitation request.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleAllVisible}
              disabled={sendableDelegates.length === 0}
            >
              {allVisibleSendableSelected ? (
                <>
                  <X className="mr-2 size-4" />
                  Deselect visible
                </>
              ) : (
                <>
                  <Check className="mr-2 size-4" />
                  Select visible
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleAll}
              disabled={sendableDelegates.length === 0}
            >
              {allSendableSelected ? (
                <>
                  <X className="mr-2 size-4" />
                  Deselect all
                </>
              ) : (
                <>
                  <Check className="mr-2 size-4" />
                  Select all
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              disabled={selectedCount === 0}
            >
              Clear selection
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border bg-muted/20 p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
              <Users className="size-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">
                {selectedCount} delegate{selectedCount === 1 ? '' : 's'} selected
              </p>
              <p className="text-xs text-muted-foreground">
                {sendableDelegates.length} of {eligibleCount} delegates are
                currently available for invitation.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={sending || selectedCount === 0}
            className="h-11 w-full px-5 shadow-sm sm:w-auto"
          >
            <Send className="mr-2 size-4" />
            Send Invitations ({selectedCount})
          </Button>
        </div>

        {missingRequirements > 0 && (
          <div className="flex items-start gap-2 border-t border-amber-500/20 bg-amber-500/[0.06] px-5 py-3 text-xs text-amber-800 dark:text-amber-300 sm:px-6">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <p>
              {missingRequirements} delegate(s) have a missing King's Chat
              username or a ticket category that is not in the configured
              King's Pass category mapping.
            </p>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className={cn(
              'flex items-start gap-3 border-t px-5 py-4 text-sm sm:px-6',
              notice.bad
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/20 dark:text-rose-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-300',
            )}
          >
            {notice.bad ? (
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            )}
            <p>{notice.text}</p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">Paid delegates</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Delegates confirmed through the existing Zone Manager payment workflow.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/20 px-5 py-3 sm:px-6">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-foreground">
            <input
              type="checkbox"
              checked={allVisibleSendableSelected}
              onChange={toggleAllVisible}
              disabled={sendableDelegates.length === 0}
              className="size-4 rounded border-input accent-primary"
            />
            Select all available delegates shown
          </label>

          <span className="text-xs text-muted-foreground">
            {filteredDelegates.length} shown
          </span>
        </div>

        {filteredDelegates.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted">
              <Users className="size-6 text-muted-foreground" />
            </div>
            <h3 className="font-semibold text-foreground">
              {delegates.length === 0
                ? 'No eligible delegates yet'
                : 'No matching delegates'}
            </h3>
            <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
              {delegates.length === 0
                ? "Delegates appear here after their payments are confirmed and King's Pass eligibility is enabled."
                : "Try another name, zone, designation or King's Chat username."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="w-12 px-5 py-4 text-center">Select</th>
                  <th className="px-4 py-4">Delegate</th>
                  <th className="px-4 py-4">Zone</th>
                  <th className="px-4 py-4">Designation</th>
                  <th className="px-4 py-4">King's Chat</th>
                  <th className="px-4 py-4">Ticket category / ID</th>
                  <th className="px-4 py-4">Assigned colour</th>
                  <th className="px-4 py-4">Invitation status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredDelegates.map((delegate) => {
                  const selected = selectedIds.has(delegate.id)
                  const colours = delegate.kingspass_colour_scheme ?? []
                  const latest = latestNotificationByRegistration.get(delegate.id)
                  const category = delegate.kingspass_ticket_category?.trim() ?? ''
                  const mappedTicketId = TICKET_IDS[category]
                  const username = normaliseUsername(delegate.kingschat_username)
                  const canSend =
                    Boolean(username) &&
                    Boolean(mappedTicketId) &&
                    (!latest || !BLOCKING_STATUSES.has(latest.status))

                  return (
                    <tr
                      key={delegate.id}
                      className={cn(
                        'transition-colors hover:bg-muted/30',
                        selected && 'bg-primary/[0.035]',
                      )}
                    >
                      <td className="px-5 py-4 text-center">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelect(delegate.id)}
                          disabled={!canSend}
                          aria-label={`Select ${delegate.first_name} ${delegate.surname}`}
                          className="size-4 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-40"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-bold uppercase text-muted-foreground">
                            {delegate.first_name?.charAt(0)}
                            {delegate.surname?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">
                              {delegate.first_name} {delegate.surname}
                            </p>
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="size-3" />
                              Payment confirmed
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-lg border border-border bg-muted/40 px-2.5 py-1 font-mono text-xs font-medium text-foreground">
                          {zoneById.get(delegate.zone_id) || delegate.zone_id}
                        </span>
                      </td>

                      <td className="max-w-[180px] px-4 py-4 text-muted-foreground">
                        {delegate.designation || '—'}
                      </td>

                      <td className="px-4 py-4">
                        {username ? (
                          <span className="font-mono text-xs text-foreground">
                            @{username}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                            <AlertCircle className="size-3.5" />
                            Missing username
                          </span>
                        )}
                      </td>

                      <td className="max-w-[230px] px-4 py-4">
                        {category && mappedTicketId ? (
                          <div>
                            <p className="text-xs text-foreground">{category}</p>
                            <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                              Ticket ID: {mappedTicketId}
                            </p>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-amber-600">
                            Unmapped category
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        {colours.length > 0 ? (
                          <div className="flex items-center gap-2">
                            <div className="flex items-center -space-x-1">
                              {colours.map((colour, index) => (
                                <span
                                  key={`${colour}-${index}`}
                                  className="size-4 rounded-full border-2 border-card shadow-sm"
                                  style={{ backgroundColor: colourToCss(colour) }}
                                  title={colour}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-medium text-foreground">
                              {formatColourScheme(colours)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not assigned
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        {latest ? (
                          <div className="space-y-1">
                            <StatusBadge status={latest.status} />
                            {latest.error_message && (
                              <p
                                className="max-w-[190px] truncate text-xs text-rose-600"
                                title={latest.error_message}
                              >
                                {latest.error_message}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not invited
                          </span>
                        )}
                        {!canSend && latest && BLOCKING_STATUSES.has(latest.status) && (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            Resend blocked
                          </p>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-border bg-muted/20 px-5 py-3 sm:px-6">
          <p className="text-xs text-muted-foreground">
            Only paid and King's Pass-eligible delegates are listed. Existing
            designation, ticket classification and colour assignment are not
            changed by sending an invitation.
          </p>
        </div>
      </section>

      {notificationStats.failed > 0 && (
        <section className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 dark:border-rose-900/40 dark:bg-rose-950/10 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-900/30">
              <AlertCircle className="size-5 text-rose-600" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                {notificationStats.failed} latest failed invitation(s)
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Only delegates whose latest recorded status is failed will be
                included in this retry.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => void retryFailed()}
            disabled={sending}
            className="shrink-0 border-rose-300 bg-background text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            {sending ? (
              <RefreshCw className="mr-2 size-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 size-4" />
            )}
            Retry latest failed
          </Button>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-semibold text-foreground">Invitation history</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review individual invitation requests and their recorded outcomes.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshData()}
            disabled={notifLoading}
          >
            <RefreshCw className={cn('mr-2 size-4', notifLoading && 'animate-spin')} />
            Refresh history
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
          <HistoryStat label="Accepted" value={notificationStats.accepted} tone="success" />
          <HistoryStat label="Delivered" value={notificationStats.delivered} tone="success" />
          <HistoryStat label="Pending / Sending" value={notificationStats.pending + notificationStats.sending} tone="warning" />
          <HistoryStat label="Unknown" value={notificationStats.unknown} tone="neutral" />
        </div>

        {notifLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-muted-foreground">
            <RefreshCw className="size-4 animate-spin" />
            Loading invitation history...
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted">
              <Clock3 className="size-5 text-muted-foreground" />
            </div>
            <p className="font-medium text-foreground">No invitation activity yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Invitation attempts will appear here after the first manual request.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3.5">Delegate</th>
                  <th className="px-4 py-3.5">King's Chat</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Attempt</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Error details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {notifications.map((notification) => {
                  const delegate = delegates.find(
                    (item) => item.id === notification.registration_id,
                  )

                  return (
                    <tr key={notification.id} className="transition-colors hover:bg-muted/30">
                      <td className="px-5 py-4 font-medium text-foreground">
                        {delegate
                          ? `${delegate.first_name} ${delegate.surname}`
                          : 'Registration unavailable'}
                      </td>

                      <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                        @{normaliseUsername(notification.kcusername)}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={notification.status} />
                      </td>

                      <td className="px-4 py-4 text-muted-foreground">
                        #{notification.attempt_number}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                        {notification.sent_at
                          ? new Date(notification.sent_at).toLocaleString()
                          : new Date(notification.created_at).toLocaleString()}
                      </td>

                      <td className="max-w-[240px] px-4 py-4">
                        {notification.error_message ? (
                          <span
                            className="block truncate text-xs text-rose-600"
                            title={notification.error_message}
                          >
                            {notification.error_message}
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-border bg-muted/20 px-5 py-3 sm:px-6">
          <p className="text-xs text-muted-foreground">
            Showing the latest {notifications.length} attempt record(s).
            Accepted means King's Pass accepted the invitation request; it does
            not prove that the recipient opened or received it on their device.
            This process does not issue the delegate's actual ticket.
          </p>
        </div>
      </section>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm King's Pass invitations"
        >
          <button
            type="button"
            className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-sm"
            onClick={() => setConfirmOpen(false)}
            aria-label="Close confirmation"
          />

          <div className="relative mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-amber-500/10">
                <Send className="size-5 text-amber-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Confirm King's Pass invitations
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  You are about to submit individual invitation requests for
                  {` ${selectedCount} `}
                  delegate{selectedCount === 1 ? '' : 's'}. Each request uses
                  the delegate's King's Chat username and mapped ticket ID.
                  This does not issue a ticket or send a custom colour message.
                </p>
              </div>
            </div>

            <div className="mt-6 max-h-96 overflow-y-auto rounded-xl border border-border bg-muted/50 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Selected delegates
              </p>
              <div className="space-y-2">
                {selectedDelegates.map((delegate) => {
                  const category = delegate.kingspass_ticket_category?.trim() ?? ''

                  return (
                    <div
                      key={delegate.id}
                      className="flex items-start gap-3 rounded-lg border border-border/60 bg-background/50 px-3 py-2"
                    >
                      <div className="flex size-6 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                        <User className="size-4 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {delegate.first_name} {delegate.surname}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {zoneById.get(delegate.zone_id) || delegate.zone_id}
                          {' · '}
                          {delegate.designation || '—'}
                          {' · '}
                          @{normaliseUsername(delegate.kingschat_username)}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {category} · Ticket ID {TICKET_IDS[category]}
                        </p>
                        <div className="mt-1 flex items-center gap-1">
                          {(delegate.kingspass_colour_scheme ?? []).map((colour, index) => (
                            <span
                              key={`${colour}-${index}`}
                              className="size-2.5 shrink-0 rounded-full border border-border/60"
                              style={{ backgroundColor: colourToCss(colour) }}
                              title={colour}
                            />
                          ))}
                          <span className="ml-1 text-[10px] text-muted-foreground">
                            {formatColourScheme(delegate.kingspass_colour_scheme ?? [])}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmOpen(false)}
                className="h-10 px-5"
                disabled={sending}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => void sendInvitations()}
                disabled={sending || selectedCount === 0}
                className="h-10 px-6"
              >
                {sending ? (
                  <>
                    <RefreshCw className="mr-2 size-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 size-4" />
                    Confirm and Send
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  )
}

function StatCard({
  title,
  value,
  icon: Icon,
  tone,
}: {
  title: string
  value: number
  icon: LucideIcon
  tone: 'primary' | 'success' | 'warning' | 'info' | 'danger'
}) {
  const styles = {
    primary: { icon: 'bg-primary/10 text-primary', value: 'text-foreground' },
    success: { icon: 'bg-emerald-500/10 text-emerald-600', value: 'text-emerald-700 dark:text-emerald-400' },
    warning: { icon: 'bg-amber-500/10 text-amber-600', value: 'text-amber-700 dark:text-amber-400' },
    info: { icon: 'bg-blue-500/10 text-blue-600', value: 'text-blue-700 dark:text-blue-400' },
    danger: { icon: 'bg-rose-500/10 text-rose-600', value: 'text-rose-700 dark:text-rose-400' },
  }

  const [flash, setFlash] = useState(false)
  const prevValue = useRef(value)
  useEffect(() => {
    if (prevValue.current !== value) {
      prevValue.current = value
      setFlash(true)
      const t = setTimeout(() => setFlash(false), 800)
      return () => clearTimeout(t)
    }
  }, [value])

  return (
    <div className={cn(
      'rounded-2xl border border-border bg-card p-4 shadow-sm transition-all duration-300 hover:shadow-md',
      flash && 'ring-2 ring-primary/30 bg-primary/[0.03]',
    )}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium leading-5 text-muted-foreground">{title}</p>
        <div className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', styles[tone].icon)}>
          <Icon className="size-4" />
        </div>
      </div>
      <p className={cn('mt-3 text-2xl font-bold tracking-tight tabular-nums transition-all duration-300', styles[tone].value, flash && 'scale-110')}>
        {value.toLocaleString()}
      </p>
    </div>
  )
}

function HistoryStat({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'success' | 'warning' | 'neutral'
}) {
  const valueStyle = {
    success: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-amber-700 dark:text-amber-400',
    neutral: 'text-foreground',
  }

  return (
    <div className="bg-card px-5 py-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('mt-1 text-xl font-bold tabular-nums', valueStyle[tone])}>
        {value.toLocaleString()}
      </p>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    accepted: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400',
    delivered: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400',
    failed: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400',
    pending: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400',
    sending: 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-400',
    unknown: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  }

  const labels: Record<string, string> = {
    accepted: 'Accepted by API',
    delivered: 'Delivered',
    failed: 'Failed',
    pending: 'Pending',
    sending: 'Sending',
    unknown: 'Unknown outcome',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        styles[status] ?? styles.unknown,
      )}
    >
      <span
        className={cn(
          'mr-1.5 size-1.5 rounded-full',
          status === 'accepted' || status === 'delivered'
            ? 'bg-emerald-500'
            : status === 'failed'
              ? 'bg-rose-500'
              : status === 'pending'
                ? 'bg-amber-500'
                : status === 'sending'
                  ? 'animate-pulse bg-blue-500'
                  : 'bg-slate-500',
        )}
      />
      {labels[status] ?? status}
    </span>
  )
}

function colourToCss(colour: string): string {
  const map: Record<string, string> = {
    Green: '#22c55e',
    Blue: '#3b82f6',
    Purple: '#a855f7',
    Red: '#ef4444',
    Yellow: '#eab308',
    Pink: '#ec4899',
  }

  return map[colour] ?? '#94a3b8'
}
