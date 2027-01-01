
import { useEffect, useMemo, useState } from 'react'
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
  User,
  Users,
  X,
} from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { Button } from '@/components/ui/button'
import { supabase } from '@/lib/supabase'
import { formatColourScheme } from '@/features/kingspass/classification'
import { formatDateTime } from '@/features/delegates/format'

type NotificationDelegate = {
  id: string
  title: string | null
  first_name: string
  surname: string
  designation: string | null
  zone_id: string
  kingschat_username: string | null
  payment_status: string
  country: string | null
  kingspass_ticket_category: string | null
  kingspass_ticket_id: string | null
  kingspass_colour_scheme: string[] | null
  kingspass_eligible: boolean
}

type NotificationRecord = {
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

type SubmissionResultItem = {
  registration_id: string
  first_name: string
  surname: string
  designation: string | null
  zone_name: string | null
  username: string | null
  ticket_category: string | null
  ticket_id: number | null
  status: string
  reason: string | null
}

type SubmissionResponse = {
  ok?: boolean
  total?: number
  accepted?: number
  registered?: number
  failed?: number
  skipped?: number
  results?: SubmissionResultItem[]
  error?: string
  message?: string
}

type Notice = {
  text: string
  bad?: boolean
}

const DELEGATES_QUERY_KEY = ['kings-chat-notifications-delegates']
const NOTIFICATIONS_QUERY_KEY = ['kings-chat-notifications-records']
const ZONES_QUERY_KEY = ['kings-chat-notifications-zones']

const PAGE_SIZE = 500
const REQUEST_BATCH_SIZE = 100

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

function getTicketId(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === '') return null

  const id = Number(value)

  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function isDelegateEligible(delegate: NotificationDelegate) {
  return (
    delegate.payment_status === 'paid' &&
    delegate.kingspass_eligible === true
  )
}

function canSubmitDelegate(
  delegate: NotificationDelegate,
  latest?: NotificationRecord,
) {
  if (!isDelegateEligible(delegate)) return false
  if (!normaliseUsername(delegate.kingschat_username)) return false
  if (!delegate.title?.trim()) return false
  if (!delegate.first_name?.trim()) return false
  if (!delegate.surname?.trim()) return false
  if (!delegate.country?.trim()) return false
  if (!delegate.kingspass_ticket_category?.trim()) return false
  if (!getTicketId(delegate.kingspass_ticket_id)) return false

  if (latest && BLOCKING_STATUSES.has(latest.status.toLowerCase())) {
    return false
  }

  return true
}

function getLatestRecords(records: NotificationRecord[]) {
  const map = new Map<string, NotificationRecord>()

  for (const record of records) {
    const existing = map.get(record.registration_id)

    if (
      !existing ||
      new Date(record.created_at).getTime() >
        new Date(existing.created_at).getTime()
    ) {
      map.set(record.registration_id, record)
    }
  }

  return map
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

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Could not submit the King's Pass request."
}

async function fetchAllDelegates(): Promise<NotificationDelegate[]> {
  const all: NotificationDelegate[] = []

  const columns = [
    'id',
    'title',
    'first_name',
    'surname',
    'designation',
    'zone_id',
    'kingschat_username',
    'payment_status',
    'country',
    'kingspass_ticket_category',
    'kingspass_ticket_id',
    'kingspass_colour_scheme',
    'kingspass_eligible',
  ].join(', ')

  let from = 0

  while (true) {
    const { data, error } = await supabase
      .from('registrations')
      .select(columns)
      .eq('payment_status', 'paid')
      .eq('kingspass_eligible', true)
      .order('surname', { ascending: true })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw error

    const page = (data ?? []) as unknown as NotificationDelegate[]
    all.push(...page)

    if (page.length < PAGE_SIZE) break

    from += PAGE_SIZE
  }

  return all
}

async function fetchNotificationHistory(): Promise<NotificationRecord[]> {
  const all: NotificationRecord[] = []
  let from = 0

  while (true) {
    const { data, error } = await supabase
      .from('kings_chat_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)

    if (error) throw error

    const page = (data ?? []) as NotificationRecord[]
    all.push(...page)

    if (page.length < PAGE_SIZE) break

    from += PAGE_SIZE
  }

  return all
}

export default function KingsChatNotificationsPage() {
  const queryClient = useQueryClient()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLive, setIsLive] = useState(false)

  const [lastSubmission, setLastSubmission] = useState<{
    accepted: number
    failed: number
    skipped: number
    results: SubmissionResultItem[]
  } | null>(null)

  // ------------------------------------------------------------
  // PAID AND ELIGIBLE DELEGATES
  // ------------------------------------------------------------

  const {
    data: delegates = [],
    isLoading,
    error,
    dataUpdatedAt,
  } = useQuery({
    queryKey: DELEGATES_QUERY_KEY,
    queryFn: fetchAllDelegates,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
    staleTime: 0,
  })

  // ------------------------------------------------------------
  // NOTIFICATION HISTORY
  // ------------------------------------------------------------

  const {
    data: notifications = [],
    isLoading: notifLoading,
  } = useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
    queryFn: fetchNotificationHistory,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })

  // ------------------------------------------------------------
  // ZONES
  // ------------------------------------------------------------

  const { data: zones = [] } = useQuery({
    queryKey: ZONES_QUERY_KEY,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zones')
        .select('id, name')
        .order('name')

      if (error) throw error

      return data ?? []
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

  // ------------------------------------------------------------
  // REALTIME
  // ------------------------------------------------------------

  useEffect(() => {
    const channel = supabase
      .channel('kings-chat-notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'kings_chat_notifications',
        },
        () => {
          void queryClient.invalidateQueries({
            queryKey: NOTIFICATIONS_QUERY_KEY,
          })
        },
      )
      .subscribe((status) => {
        setIsLive(status === 'SUBSCRIBED')
      })

    return () => {
      void supabase.removeChannel(channel)
      setIsLive(false)
    }
  }, [queryClient])

  // ------------------------------------------------------------
  // DERIVED DATA
  // ------------------------------------------------------------

  const sendableDelegates = useMemo(
    () =>
      delegates.filter((delegate) =>
        canSubmitDelegate(
          delegate,
          latestNotificationByRegistration.get(delegate.id),
        ),
      ),
    [delegates, latestNotificationByRegistration],
  )

  const selectedDelegates = useMemo(
    () =>
      sendableDelegates.filter((delegate) =>
        selectedIds.has(delegate.id),
      ),
    [sendableDelegates, selectedIds],
  )

  const selectedCount = selectedDelegates.length

  const missingUsername = delegates.filter(
    (delegate) => !normaliseUsername(delegate.kingschat_username),
  ).length

  const missingTicketDetails = delegates.filter(
    (delegate) =>
      !delegate.kingspass_ticket_category?.trim() ||
      !getTicketId(delegate.kingspass_ticket_id),
  ).length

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
      const searchable = [
        delegate.first_name,
        delegate.surname,
        delegate.designation,
        delegate.kingschat_username,
        delegate.kingspass_ticket_category,
        delegate.kingspass_ticket_id,
        zoneById.get(delegate.zone_id),
        ...(delegate.kingspass_colour_scheme ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchable.includes(term)
    })
  }, [delegates, searchTerm, zoneById])

  const visibleSendableDelegates = useMemo(
    () =>
      filteredDelegates.filter((delegate) =>
        sendableDelegates.some((item) => item.id === delegate.id),
      ),
    [filteredDelegates, sendableDelegates],
  )

  const allVisibleSendableSelected =
    visibleSendableDelegates.length > 0 &&
    visibleSendableDelegates.every((delegate) =>
      selectedIds.has(delegate.id),
    )

  const allSendableSelected =
    sendableDelegates.length > 0 &&
    sendableDelegates.every((delegate) =>
      selectedIds.has(delegate.id),
    )

  // ------------------------------------------------------------
  // SELECTION
  // ------------------------------------------------------------

  const toggleSelect = (id: string) => {
    setSelectedIds((previous) => {
      const next = new Set(previous)

      if (next.has(id)) next.delete(id)
      else next.add(id)

      return next
    })
  }

  const toggleAllVisible = () => {
    const visibleIds = visibleSendableDelegates.map((item) => item.id)

    setSelectedIds((previous) => {
      const next = new Set(previous)
      const deselect = visibleIds.every((id) => next.has(id))

      visibleIds.forEach((id) => {
        if (deselect) next.delete(id)
        else next.add(id)
      })

      return next
    })
  }

  const toggleAll = () => {
    const allIds = sendableDelegates.map((item) => item.id)

    setSelectedIds((previous) => {
      const next = new Set(previous)
      const deselect =
        allIds.length > 0 && allIds.every((id) => next.has(id))

      allIds.forEach((id) => {
        if (deselect) next.delete(id)
        else next.add(id)
      })

      return next
    })
  }

  const clearSelection = () => setSelectedIds(new Set())

  // ------------------------------------------------------------
  // REFRESH
  // ------------------------------------------------------------

  const refreshData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: DELEGATES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ZONES_QUERY_KEY }),
    ])
  }

  // ------------------------------------------------------------
  // SUBMISSION
  // ------------------------------------------------------------

  const submitInvitationRequest = async (registrationIds: string[]) => {
    if (registrationIds.length === 0 || sending) return

    setSending(true)
    setNotice(null)
    setLastSubmission(null)

    const combinedResults: SubmissionResultItem[] = []
    let accepted = 0
    let failed = 0
    let skipped = 0

    try {
      // Submit in manageable batches. The Edge Function has a 500-ID limit.
      for (let i = 0; i < registrationIds.length; i += REQUEST_BATCH_SIZE) {
        const batch = registrationIds.slice(i, i + REQUEST_BATCH_SIZE)

        const { data, error } = await supabase.functions.invoke(
          'kings-chat-notify',
          {
            body: { registrationIds: batch },
          },
        )

        if (error) throw error

        const response = data as SubmissionResponse

        if (!response || response.ok === false) {
          throw new Error(response?.error || 'The request could not be processed.')
        }

        accepted += Number(response.accepted ?? response.registered ?? 0)
        failed += Number(response.failed ?? 0)
        skipped += Number(response.skipped ?? 0)

        combinedResults.push(...(response.results ?? []))

        // Refresh between batches so already-processed records are reflected.
        await queryClient.invalidateQueries({
          queryKey: NOTIFICATIONS_QUERY_KEY,
        })
      }

      setLastSubmission({
        accepted,
        failed,
        skipped,
        results: combinedResults,
      })

      setNotice({
        text: [
          'Request processing completed.',
          `Accepted by King's Pass: ${accepted}.`,
          `Failed: ${failed}.`,
          `Skipped: ${skipped}.`,
          'Acceptance does not confirm notification delivery or ticket issuance.',
        ].join(' '),
        bad: failed > 0,
      })

      setSelectedIds(new Set())
      setConfirmOpen(false)

      await refreshData()
    } catch (error) {
      setNotice({
        text: getErrorMessage(error),
        bad: true,
      })

      await refreshData()
    } finally {
      setSending(false)
    }
  }

  const sendInvitations = async () => {
    const validIds = selectedDelegates
      .filter((delegate) =>
        canSubmitDelegate(
          delegate,
          latestNotificationByRegistration.get(delegate.id),
        ),
      )
      .map((delegate) => delegate.id)

    if (validIds.length !== selectedCount || validIds.length === 0) {
      setNotice({
        text: 'Some selected delegates are no longer eligible or have an unresolved request. Refresh and review the selection.',
        bad: true,
      })

      await refreshData()
      return
    }

    await submitInvitationRequest(validIds)
  }

  const retryFailed = async () => {
    const failedIds = [...latestNotificationByRegistration.values()]
      .filter((record) => record.status === 'failed')
      .map((record) => record.registration_id)
      .filter((id) =>
        sendableDelegates.some((delegate) => delegate.id === id),
      )

    if (failedIds.length === 0) {
      setNotice({
        text: 'There are no eligible delegates with a latest failed request to retry.',
      })
      return
    }

    await submitInvitationRequest(failedIds)
  }

  // ------------------------------------------------------------
  // LOADING AND ERROR STATES
  // ------------------------------------------------------------

  if (isLoading) {
    return (
      <PageContainer className="py-10">
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3">
          <RefreshCw className="size-8 animate-spin text-primary" />
          <p className="text-sm font-medium">Loading King's Pass dashboard...</p>
          <p className="text-xs text-muted-foreground">
            Fetching paid and eligible delegates.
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
            <AlertCircle className="size-5 text-destructive" />
            <div>
              <h2 className="font-semibold">Unable to load delegates</h2>
              <p role="alert" className="mt-1 text-sm text-destructive">
                {(error as Error).message}
              </p>
              <Button
                onClick={() => void refreshData()}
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

  // ------------------------------------------------------------
  // PAGE
  // ------------------------------------------------------------

  return (
    <PageContainer className="grid gap-7 py-6 sm:py-9">
      <header className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1.5 text-xs font-semibold text-primary">
              HQ ADMINISTRATION
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              King's Pass Delegate Invitations
            </h1>

            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Review paid and eligible delegates, then submit King's Pass
              attendee registration requests using each delegate's registered
              King's Chat username and assigned ticket category.
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className={cn(
                'size-2 rounded-full',
                isLive ? 'animate-pulse bg-emerald-500' : 'bg-slate-400',
              )} />
              {isLive ? 'Live updates connected' : 'Connecting to live updates'}

              {dataUpdatedAt > 0 && (
                <>
                  <span>·</span>
                  <span>
                    Last updated: {formatDateTime(new Date(dataUpdatedAt).toISOString())}
                  </span>
                </>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refreshData()}
                className="h-7 px-2"
              >
                <RefreshCw className="mr-1 size-3.5" />
                Refresh
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-border bg-background p-4">
            <ShieldCheck className="size-8 text-emerald-600" />
            <div>
              <p className="text-xs text-muted-foreground">Paid and eligible</p>
              <p className="text-2xl font-bold tabular-nums">
                {delegates.length.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-5 border-t border-border pt-5 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" />
            Payment confirmed
          </span>
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-emerald-600" />
            King's Pass eligibility confirmed
          </span>
          <span className="flex items-center gap-2">
            <User className="size-4" />
            King's Chat username required
          </span>
          <span className="flex items-center gap-2">
            <Clock3 className="size-4" />
            Manually initiated by HQ
          </span>
        </div>
      </header>

      {/* OVERVIEW */}

      <section>
        <h2 className="mb-3 text-sm font-semibold">Request overview</h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <StatCard title="Paid and eligible" value={delegates.length} />
          <StatCard title="Available to submit" value={sendableDelegates.length} />
          <StatCard title="Missing usernames" value={missingUsername} />
          <StatCard title="Missing ticket details" value={missingTicketDetails} />
          <StatCard title="Accepted" value={notificationStats.accepted} />
          <StatCard title="Failed" value={notificationStats.failed} />
        </div>
      </section>

      {/* SEARCH */}

      <section>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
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

          {searchTerm && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 -translate-y-1/2"
              onClick={() => setSearchTerm('')}
            >
              Clear
            </Button>
          )}
        </div>

        <p className="mt-1.5 text-xs text-muted-foreground">
          Showing {filteredDelegates.length} of {delegates.length} paid and eligible delegates.
        </p>
      </section>

      {/* SELECTION */}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-semibold">Recipient selection</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Only delegates with complete details and no accepted or unresolved
              request can be selected.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleAllVisible}
              disabled={visibleSendableDelegates.length === 0 || sending}
            >
              {allVisibleSendableSelected ? (
                <><X className="mr-2 size-4" />Deselect visible</>
              ) : (
                <><Check className="mr-2 size-4" />Select visible</>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleAll}
              disabled={sendableDelegates.length === 0 || sending}
            >
              {allSendableSelected ? (
                <><X className="mr-2 size-4" />Deselect all</>
              ) : (
                <><Check className="mr-2 size-4" />Select all</>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              disabled={selectedCount === 0 || sending}
            >
              Clear selection
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-border bg-muted/20 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-sm font-semibold">
              {selectedCount} delegate{selectedCount === 1 ? '' : 's'} selected
            </p>
            <p className="text-xs text-muted-foreground">
              {sendableDelegates.length} of {delegates.length} are available for submission.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => setConfirmOpen(true)}
            disabled={sending || selectedCount === 0}
            className="h-11"
          >
            <Send className="mr-2 size-4" />
            Submit requests ({selectedCount})
          </Button>
        </div>

        {notice && (
          <div
            role="status"
            className={cn(
              'border-t px-5 py-4 text-sm',
              notice.bad
                ? 'border-rose-200 bg-rose-50 text-rose-800 dark:bg-rose-950/20 dark:text-rose-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300',
            )}
          >
            {notice.text}
          </div>
        )}

        {lastSubmission && (
          <div className="border-t border-border p-5 sm:p-6">
            <h3 className="mb-3 font-semibold">Latest submission results</h3>

            <div className="mb-4 grid grid-cols-3 gap-3">
              <StatCard title="Accepted" value={lastSubmission.accepted} />
              <StatCard title="Failed" value={lastSubmission.failed} />
              <StatCard title="Skipped" value={lastSubmission.skipped} />
            </div>

            {lastSubmission.results.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-3 py-3">Delegate</th>
                      <th className="px-3 py-3">Zone</th>
                      <th className="px-3 py-3">Designation</th>
                      <th className="px-3 py-3">Username</th>
                      <th className="px-3 py-3">Ticket ID</th>
                      <th className="px-3 py-3">Result</th>
                      <th className="px-3 py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {lastSubmission.results.map((item) => (
                      <tr key={item.registration_id}>
                        <td className="px-3 py-3 font-medium">
                          {item.first_name} {item.surname}
                        </td>
                        <td className="px-3 py-3">{item.zone_name || '—'}</td>
                        <td className="px-3 py-3">{item.designation || '—'}</td>
                        <td className="px-3 py-3 font-mono text-xs">
                          {item.username ? `@${item.username}` : '—'}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs">
                          {item.ticket_id ?? '—'}
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="max-w-xs px-3 py-3 text-xs text-muted-foreground">
                          {item.reason || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* DELEGATE TABLE */}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-5 sm:p-6">
          <h2 className="font-semibold">Paid and eligible delegates</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Only registrations marked paid and King's Pass eligible are listed.
          </p>
        </div>

        <div className="flex items-center justify-between border-b border-border bg-muted/20 px-5 py-3">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={allVisibleSendableSelected}
              onChange={toggleAllVisible}
              disabled={visibleSendableDelegates.length === 0 || sending}
              className="size-4 accent-primary"
            />
            Select all available delegates shown
          </label>

          <span className="text-xs text-muted-foreground">
            {filteredDelegates.length} shown
          </span>
        </div>

        {filteredDelegates.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Users className="mx-auto mb-3 size-8 text-muted-foreground" />
            <h3 className="font-semibold">
              {delegates.length === 0
                ? 'No eligible delegates yet'
                : 'No matching delegates'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {delegates.length === 0
                ? "Delegates appear here after payment confirmation and King's Pass eligibility."
                : 'Try another search term.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs text-muted-foreground">
                  <th className="w-12 px-5 py-4">Select</th>
                  <th className="px-4 py-4">Delegate</th>
                  <th className="px-4 py-4">Zone</th>
                  <th className="px-4 py-4">Designation</th>
                  <th className="px-4 py-4">King's Chat</th>
                  <th className="px-4 py-4">Ticket category / ID</th>
                  <th className="px-4 py-4">Assigned colour</th>
                  <th className="px-4 py-4">Request status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredDelegates.map((delegate) => {
                  const selected = selectedIds.has(delegate.id)
                  const latest = latestNotificationByRegistration.get(delegate.id)
                  const username = normaliseUsername(delegate.kingschat_username)
                  const colours = delegate.kingspass_colour_scheme ?? []
                  const canSend = canSubmitDelegate(delegate, latest)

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
                          disabled={!canSend || sending}
                          aria-label={`Select ${delegate.first_name} ${delegate.surname}`}
                          className="size-4 accent-primary disabled:opacity-40"
                        />
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-semibold">
                          {delegate.first_name} {delegate.surname}
                        </p>
                        <span className="text-xs text-emerald-700 dark:text-emerald-400">
                          Payment confirmed · Eligible
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        {zoneById.get(delegate.zone_id) || 'Unknown zone'}
                      </td>

                      <td className="px-4 py-4">
                        {delegate.designation || '—'}
                      </td>

                      <td className="px-4 py-4">
                        {username ? (
                          <span className="font-mono text-xs">
                            @{username}
                            {delegate.country ? ` (${delegate.country})` : ''}
                          </span>
                        ) : (
                          <span className="text-xs text-rose-600">
                            Missing username
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-xs">
                          {delegate.kingspass_ticket_category || 'Missing category'}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                          Ticket ID: {delegate.kingspass_ticket_id || 'Missing'}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        {colours.length > 0 ? (
                          <div className="flex items-center gap-2">
                            <div className="flex -space-x-1">
                              {colours.map((colour, index) => (
                                <span
                                  key={`${colour}-${index}`}
                                  className="size-4 rounded-full border-2 border-card"
                                  style={{ backgroundColor: colourToCss(colour) }}
                                  title={colour}
                                />
                              ))}
                            </div>
                            <span className="text-xs">
                              {formatColourScheme(colours)}
                            </span>
                          </div>
                        ) : '—'}
                      </td>

                      <td className="px-4 py-4">
                        {latest ? (
                          <div className="space-y-1">
                            <StatusBadge status={latest.status} />
                            {latest.error_message && (
                              <p
                                className="max-w-[200px] truncate text-xs text-rose-600"
                                title={latest.error_message}
                              >
                                {latest.error_message}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Not submitted
                          </span>
                        )}

                        {!canSend && latest && BLOCKING_STATUSES.has(latest.status) && (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            Resubmission blocked
                          </p>
                        )}

                        {!canSend && !latest && (
                          <p className="mt-1 text-[10px] text-rose-600">
                            Requirements incomplete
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

        <div className="border-t border-border bg-muted/20 px-5 py-3">
          <p className="text-xs text-muted-foreground">
            This process does not change designation, ticket classification or
            colour assignment. It submits attendee registration requests only.
          </p>
        </div>
      </section>

      {/* RETRY FAILED */}

      {notificationStats.failed > 0 && (
        <section className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 dark:border-rose-900/40 dark:bg-rose-950/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold">
              {notificationStats.failed} latest failed request(s)
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Only delegates whose latest attempt failed and who still meet all
              requirements will be retried.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => void retryFailed()}
            disabled={sending}
          >
            <RefreshCw className="mr-2 size-4" />
            Retry latest failed
          </Button>
        </section>
      )}

      {/* HISTORY */}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-semibold">
              Registration and notification history
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Review recorded attempts and their latest outcomes.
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
          <HistoryStat label="Accepted" value={notificationStats.accepted} />
          <HistoryStat label="Delivered" value={notificationStats.delivered} />
          <HistoryStat
            label="Pending / Sending"
            value={notificationStats.pending + notificationStats.sending}
          />
          <HistoryStat label="Unknown" value={notificationStats.unknown} />
        </div>

        {notifLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-muted-foreground">
            <RefreshCw className="size-4 animate-spin" />
            Loading request history...
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Clock3 className="mx-auto mb-3 size-7 text-muted-foreground" />
            <p className="font-medium">No request activity yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Requests will appear here after the first submission.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-sm">
              <thead>
                <tr className="border-b bg-muted/30 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-3.5">Delegate</th>
                  <th className="px-4 py-3.5">King's Chat</th>
                  <th className="px-4 py-3.5">Ticket ID</th>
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
                    <tr key={notification.id}>
                      <td className="px-5 py-4 font-medium">
                        {delegate
                          ? `${delegate.first_name} ${delegate.surname}`
                          : 'Registration unavailable'}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs">
                        @{normaliseUsername(notification.kcusername)}
                      </td>
                      <td className="px-4 py-4 font-mono text-xs">
                        {notification.ticket_id || '—'}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={notification.status} />
                      </td>
                      <td className="px-4 py-4">
                        #{notification.attempt_number}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                        {new Date(
                          notification.sent_at || notification.created_at,
                        ).toLocaleString()}
                      </td>
                      <td className="max-w-[240px] px-4 py-4">
                        {notification.error_message ? (
                          <span
                            className="block truncate text-xs text-rose-600"
                            title={notification.error_message}
                          >
                            {notification.error_message}
                          </span>
                        ) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-border bg-muted/20 px-5 py-3">
          <p className="text-xs leading-5 text-muted-foreground">
            Showing {notifications.length} attempt record(s). Accepted means
            the API accepted the request. It does not prove the recipient
            received or opened a notification. This process does not issue
            the actual ticket.
          </p>
        </div>
      </section>

      {/* CONFIRMATION DIALOG */}

      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm King's Pass requests"
        >
          <button
            type="button"
            className="fixed inset-0 cursor-default bg-black/40 backdrop-blur-sm"
            onClick={() => {
              if (!sending) setConfirmOpen(false)
            }}
            aria-label="Close confirmation"
          />

          <div className="relative mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl sm:p-8">
            <div className="flex items-start gap-3">
              <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10">
                <Send className="size-5 text-primary" />
              </div>

              <div>
                <h2 className="text-lg font-bold">
                  Confirm King's Pass requests
                </h2>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  You are about to submit attendee registration requests for
                  {` ${selectedCount} `}
                  delegate{selectedCount === 1 ? '' : 's'}.
                </p>
                <p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">
                  API acceptance does not confirm notification delivery and
                  does not issue the actual ticket.
                </p>
              </div>
            </div>

            <div className="mt-6 max-h-96 space-y-2 overflow-y-auto rounded-xl border border-border bg-muted/40 p-4">
              {selectedDelegates.map((delegate) => (
                <div
                  key={delegate.id}
                  className="rounded-lg border border-border bg-background px-3 py-3"
                >
                  <p className="text-sm font-medium">
                    {delegate.first_name} {delegate.surname}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {zoneById.get(delegate.zone_id) || 'Unknown zone'}
                    {' · '}
                    {delegate.designation || '—'}
                    {' · '}
                    @{normaliseUsername(delegate.kingschat_username)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {delegate.kingspass_ticket_category}
                    {' · Ticket ID '}
                    {delegate.kingspass_ticket_id}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    {(delegate.kingspass_colour_scheme ?? []).map((colour, index) => (
                      <span
                        key={`${colour}-${index}`}
                        className="size-3 rounded-full border border-border"
                        style={{ backgroundColor: colourToCss(colour) }}
                        title={colour}
                      />
                    ))}
                    <span className="text-[10px] text-muted-foreground">
                      {formatColourScheme(delegate.kingspass_colour_scheme ?? [])}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmOpen(false)}
                disabled={sending}
              >
                Cancel
              </Button>

              <Button
                type="button"
                onClick={() => void sendInvitations()}
                disabled={sending || selectedCount === 0}
              >
                {sending ? (
                  <>
                    <RefreshCw className="mr-2 size-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 size-4" />
                    Confirm and submit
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

// ------------------------------------------------------------
// STAT CARD
// ------------------------------------------------------------

function StatCard({
  title,
  value,
}: {
  title: string
  value: number
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums">
        {value.toLocaleString()}
      </p>
    </div>
  )
}

// ------------------------------------------------------------
// HISTORY STAT
// ------------------------------------------------------------

function HistoryStat({
  label,
  value,
}: {
  label: string
  value: number
}) {
  return (
    <div className="bg-card px-5 py-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums">
        {value.toLocaleString()}
      </p>
    </div>
  )
}

// ------------------------------------------------------------
// STATUS BADGE
// ------------------------------------------------------------

function StatusBadge({ status }: { status: string }) {
  const normalised = status.toLowerCase()

  const styles: Record<string, string> = {
    accepted:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400',
    delivered:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-400',
    failed:
      'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-400',
    pending:
      'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400',
    sending:
      'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-400',
    unknown:
      'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  }

  const labels: Record<string, string> = {
    accepted: 'Accepted by API',
    delivered: 'Delivered',
    failed: 'Failed',
    pending: 'Pending',
    sending: 'Sending',
    unknown: 'Unknown outcome',
    skipped: 'Skipped',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold',
        styles[normalised] ?? styles.unknown,
      )}
    >
      {labels[normalised] ?? status}
    </span>
  )
}
