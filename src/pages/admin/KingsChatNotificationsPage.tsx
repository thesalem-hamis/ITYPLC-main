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

type NotificationDelegate = {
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

type Notice = {
  text: string
  bad?: boolean
}

type SubmissionResult = {
  registered: number
  failed: number
  skipped: number
  customNotificationsAccepted: number
  customNotificationFailures: number
}

const DELEGATES_QUERY_KEY = ['kings-chat-notifications-delegates']
const NOTIFICATIONS_QUERY_KEY = ['kings-chat-notifications-records']
const ZONES_QUERY_KEY = ['kings-chat-notifications-zones']

// Do not automatically resend requests whose outcome is accepted,
// delivered, pending, sending, or unknown.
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
  if (!delegate.kingspass_ticket_category?.trim()) return false
  if (latest && BLOCKING_STATUSES.has(latest.status)) return false

  return true
}

function getLatestRecords(records: NotificationRecord[]) {
  const map = new Map<string, NotificationRecord>()

  // Records are ordered newest first. Keep the latest record per delegate.
  for (const record of records) {
    if (!map.has(record.registration_id)) {
      map.set(record.registration_id, record)
    }
  }

  return map
}

function getNumber(value: unknown) {
  const number = Number(value ?? 0)
  return Number.isFinite(number) ? number : 0
}

function parseSubmissionResult(data: any): SubmissionResult {
  return {
    registered: getNumber(data?.registered ?? data?.accepted),
    failed: getNumber(data?.failed),
    skipped: getNumber(data?.skipped),
    customNotificationsAccepted: getNumber(
      data?.custom_notifications_accepted,
    ),
    customNotificationFailures: getNumber(
      data?.custom_notification_failures,
    ),
  }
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

export default function KingsChatNotificationsPage() {
  const queryClient = useQueryClient()

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [sending, setSending] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [isLive, setIsLive] = useState(false)
  const [lastSubmission, setLastSubmission] = useState<{
    registered: number
    failed: number
    skipped: number
    results: Array<{
      registration_id: string
      first_name: string
      surname: string
      designation: string | null
      zone_name: string | null
      username: string | null
      status: string
      ticket_id: number | null
      reason: string | null
    }>
  } | null>(null)
  const [retrying, setRetrying] = useState<Set<string>>(new Set())

  // ------------------------------------------------------------
  // PAID AND KING'S PASS-ELIGIBLE DELEGATES
  // ------------------------------------------------------------

  const {
    data: delegates = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: DELEGATES_QUERY_KEY,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('registrations')
        .select(
          [
            'id',
            'first_name',
            'surname',
            'designation',
            'zone_id',
            'kingschat_username',
            'payment_status',
            'kingspass_ticket_category',
            'kingspass_ticket_id',
            'kingspass_colour_scheme',
            'kingspass_eligible',
          ].join(', '),
        )
        .eq('payment_status', 'paid')
        .eq('kingspass_eligible', true)
        .order('surname', { ascending: true })

      if (error) throw error

      return (data ?? []) as unknown as NotificationDelegate[]
    },
  })

  // ------------------------------------------------------------
  // REGISTRATION / NOTIFICATION HISTORY
  // ------------------------------------------------------------

  const {
    data: notifications = [],
    isLoading: notifLoading,
  } = useQuery({
    queryKey: NOTIFICATIONS_QUERY_KEY,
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

      return (data ?? []) as Array<{
        id: string
        name: string
      }>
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
  // REALTIME UPDATES
  // ------------------------------------------------------------

  useEffect(() => {
    const channel = supabase
      .channel('kings-chat-notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'registrations',
        },
        (payload) => {
          queryClient.setQueryData<NotificationDelegate[]>(
            DELEGATES_QUERY_KEY,
            (old = []) => {
              if (payload.eventType === 'DELETE') {
                const deletedId = (payload.old as { id: string }).id

                return old.filter((delegate) => delegate.id !== deletedId)
              }

              const incoming = payload.new as NotificationDelegate

              // Remove delegates who are no longer paid or eligible.
              if (!isDelegateEligible(incoming)) {
                return old.filter(
                  (delegate) => delegate.id !== incoming.id,
                )
              }

              const index = old.findIndex(
                (delegate) => delegate.id === incoming.id,
              )

              if (index === -1) {
                return [...old, incoming].sort((a, b) =>
                  a.surname.localeCompare(b.surname),
                )
              }

              const next = [...old]
              next[index] = incoming

              return next.sort((a, b) =>
                a.surname.localeCompare(b.surname),
              )
            },
          )
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'kings_chat_notifications',
        },
        (payload) => {
          queryClient.setQueryData<NotificationRecord[]>(
            NOTIFICATIONS_QUERY_KEY,
            (old = []) => {
              if (payload.eventType === 'DELETE') {
                const deletedId = (payload.old as { id: string }).id

                return old.filter((record) => record.id !== deletedId)
              }

              const incoming = payload.new as NotificationRecord
              const index = old.findIndex(
                (record) => record.id === incoming.id,
              )

              if (index === -1) {
                return [incoming, ...old]
              }

              const next = [...old]
              next[index] = incoming

              return next.sort(
                (a, b) =>
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime(),
              )
            },
          )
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

  const {
    eligibleCount,
    hasKingschat,
    missingUsername,
    missingCategory,
    missingRequirements,
  } = useMemo(() => {
    const withoutUsername = delegates.filter(
      (delegate) =>
        !normaliseUsername(delegate.kingschat_username),
    ).length

    const withoutCategory = delegates.filter(
      (delegate) =>
        !delegate.kingspass_ticket_category?.trim(),
    ).length

    return {
      eligibleCount: delegates.length,
      hasKingschat: delegates.filter(
        (delegate) =>
          Boolean(normaliseUsername(delegate.kingschat_username)),
      ).length,
      missingUsername: withoutUsername,
      missingCategory: withoutCategory,
      missingRequirements: delegates.filter(
        (delegate) =>
          !normaliseUsername(delegate.kingschat_username) ||
          !delegate.kingspass_ticket_category?.trim(),
      ).length,
    }
  }, [delegates])

  const notificationStats = useMemo(() => {
    const latest = [...latestNotificationByRegistration.values()]

    return {
      pending: latest.filter(
        (item) => item.status === 'pending',
      ).length,
      sending: latest.filter(
        (item) => item.status === 'sending',
      ).length,
      accepted: latest.filter(
        (item) => item.status === 'accepted',
      ).length,
      delivered: latest.filter(
        (item) => item.status === 'delivered',
      ).length,
      failed: latest.filter(
        (item) => item.status === 'failed',
      ).length,
      unknown: latest.filter(
        (item) => item.status === 'unknown',
      ).length,
    }
  }, [latestNotificationByRegistration])

  const filteredDelegates = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()

    if (!term) return delegates

    return delegates.filter((delegate) => {
      if (selectedIds.has(delegate.id)) return true

      const searchable = [
        delegate.first_name,
        delegate.surname,
        delegate.zone_id,
        zoneById.get(delegate.zone_id),
        delegate.designation,
        delegate.kingschat_username,
        delegate.kingspass_ticket_category,
        delegate.kingspass_ticket_id,
        ...(delegate.kingspass_colour_scheme ?? []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()

      return searchable.includes(term)
    })
  }, [delegates, searchTerm, zoneById, selectedIds])

  const visibleSendableDelegates = useMemo(
    () =>
      filteredDelegates.filter((delegate) =>
        sendableDelegates.some(
          (item) => item.id === delegate.id,
        ),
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

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })
  }

  const toggleAllVisible = () => {
    const visibleIds = visibleSendableDelegates.map(
      (delegate) => delegate.id,
    )

    setSelectedIds((previous) => {
      const next = new Set(previous)

      const shouldDeselect = visibleIds.every((id) =>
        next.has(id),
      )

      if (shouldDeselect) {
        visibleIds.forEach((id) => next.delete(id))
      } else {
        visibleIds.forEach((id) => next.add(id))
      }

      return next
    })
  }

  const toggleAll = () => {
    const allIds = sendableDelegates.map(
      (delegate) => delegate.id,
    )

    setSelectedIds((previous) => {
      const next = new Set(previous)

      const shouldDeselect =
        allIds.length > 0 &&
        allIds.every((id) => next.has(id))

      if (shouldDeselect) {
        allIds.forEach((id) => next.delete(id))
      } else {
        allIds.forEach((id) => next.add(id))
      }

      return next
    })
  }

  const clearSelection = () => {
    setSelectedIds(new Set())
  }

  // ------------------------------------------------------------
  // REFRESH
  // ------------------------------------------------------------

  const refreshData = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: NOTIFICATIONS_QUERY_KEY,
      }),
      queryClient.invalidateQueries({
        queryKey: DELEGATES_QUERY_KEY,
      }),
    ])
  }

  // ------------------------------------------------------------
  // SUBMIT REGISTRATION REQUESTS
  // ------------------------------------------------------------

  const submitInvitationRequest = async (
    registrationIds: string[],
  ) => {
    if (registrationIds.length === 0 || sending) return

    setSending(true)
    setNotice(null)
    setLastSubmission(null)

    try {
      const { data, error } = await supabase.functions.invoke(
        'kings-chat-notify',
        {
          body: {
            registrationIds,
          },
        },
      )

      if (error) {
        throw error
      }

      const result = parseSubmissionResult(data)

      const failedResults = (data?.results || []).filter(
        (r: any) => r.status === 'failed' || r.status === 'unknown',
      )

      setLastSubmission({
        registered: result.registered,
        failed: result.failed,
        skipped: result.skipped,
        results: (data?.results || []).map((r: any) => ({
          registration_id: r.registration_id,
          first_name: r.first_name ?? '',
          surname: r.surname ?? '',
          designation: r.designation ?? null,
          zone_name: r.zone_name ?? null,
          username: r.username ?? null,
          status: r.status ?? 'unknown',
          ticket_id: r.ticket_id ?? null,
          reason: r.reason ?? null,
        })),
      })

      const hasFailures =
        result.failed > 0 ||
        result.customNotificationFailures > 0 ||
        failedResults.length > 0

      setNotice({
        text: [
          `Request completed.`,
          `Attendee registration requests accepted: ${result.registered}.`,
          `Registration failures: ${result.failed}.`,
          `Skipped: ${result.skipped}.`,
          `Custom notification requests accepted: ${result.customNotificationsAccepted}.`,
          `Custom notification request failures: ${result.customNotificationFailures}.`,
          `API acceptance does not confirm that a notification was delivered or opened.`,
        ].join(' '),
        bad: hasFailures,
      })

      setSelectedIds(new Set())
      setConfirmOpen(false)

      await refreshData()
    } catch (err) {
      let errorMessage = err instanceof Error ? err.message : "Could not submit the King's Pass request."

      // Try to extract a detailed error message from the edge function response
      const context = (err as { context?: Response }).context
      if (context && typeof context.json === 'function') {
        try {
          const payload = (await context.json()) as {
            message?: string
            error?: string
            details?: string
            results?: Array<{
              registration_id: string
              first_name: string
              surname: string
              designation: string | null
              zone_name: string | null
              username: string | null
              status: string
              ticket_id: number | null
              reason: string | null
            }>
          }
          if (payload?.message || payload?.error || payload?.details) {
            errorMessage = payload.message || payload.error || payload.details || errorMessage
          }

          // If the error response includes delegate-level results, show them
          if (payload?.results && Array.isArray(payload.results)) {
            const failedCount = payload.results.filter(
              (r) => r.status === 'failed' || r.status === 'unknown',
            ).length
            if (failedCount > 0) {
              setLastSubmission({
                registered: 0,
                failed: failedCount,
                skipped: payload.results.filter((r) => r.status === 'skipped').length,
                results: payload.results.map((r) => ({
                  registration_id: r.registration_id,
                  first_name: r.first_name ?? '',
                  surname: r.surname ?? '',
                  designation: r.designation ?? null,
                  zone_name: r.zone_name ?? null,
                  username: r.username ?? null,
                  status: r.status ?? 'unknown',
                  ticket_id: r.ticket_id ?? null,
                  reason: r.reason ?? null,
                })),
              })
            }
          }
        } catch {
          // ignore body parse failures
        }
      }

      setNotice({
        text: errorMessage,
        bad: true,
      })
    } finally {
      setSending(false)
    }
  }

  const retryFailedDelegate = async (registrationId: string) => {
    if (sending) return
    setRetrying((prev) => new Set(prev).add(registrationId))
    try {
      await submitInvitationRequest([registrationId])
    } finally {
      setRetrying((prev) => {
        const next = new Set(prev)
        next.delete(registrationId)
        return next
      })
    }
  }

  const sendInvitations = async () => {
    // Revalidate selection immediately before submission.
    const validIds = selectedDelegates
      .filter((delegate) =>
        canSubmitDelegate(
          delegate,
          latestNotificationByRegistration.get(delegate.id),
        ),
      )
      .map((delegate) => delegate.id)

    if (validIds.length !== selectedCount) {
      setNotice({
        text: 'Some selected delegates are no longer eligible or have an unresolved request. Refresh the page and review your selection.',
        bad: true,
      })

      await refreshData()
      return
    }

    await submitInvitationRequest(validIds)
  }

  // ------------------------------------------------------------
  // RETRY FAILED REQUESTS
  // ------------------------------------------------------------

  const retryFailed = async () => {
    const failedRegistrationIds = [
      ...latestNotificationByRegistration.values(),
    ]
      .filter((record) => record.status === 'failed')
      .map((record) => record.registration_id)
      .filter((id) =>
        sendableDelegates.some(
          (delegate) => delegate.id === id,
        ),
      )

    if (failedRegistrationIds.length === 0) {
      setNotice({
        text: 'There are no eligible delegates with a latest failed request to retry.',
      })

      return
    }

    await submitInvitationRequest(failedRegistrationIds)
  }

  // ------------------------------------------------------------
  // LOADING
  // ------------------------------------------------------------

  if (isLoading) {
    return (
      <PageContainer className="py-10">
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
            <RefreshCw className="size-5 animate-spin text-primary" />
          </div>

          <p className="text-sm font-medium text-foreground">
            Loading King's Pass dashboard
          </p>

          <p className="text-xs text-muted-foreground">
            Fetching paid and eligible delegates...
          </p>
        </div>
      </PageContainer>
    )
  }

  // ------------------------------------------------------------
  // ERROR
  // ------------------------------------------------------------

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
                    queryKey: DELEGATES_QUERY_KEY,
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

  // ------------------------------------------------------------
  // PAGE
  // ------------------------------------------------------------

  return (
    <PageContainer className="grid gap-7 py-6 sm:py-9">
      {/* HEADER */}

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
              Review paid and eligible delegates, then manually submit
              King's Pass attendee registration requests using each
              delegate's registered King's Chat username and assigned
              ticket category.
            </p>

            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium">
              <span
                className={cn(
                  'size-2 rounded-full',
                  isLive
                    ? 'animate-pulse bg-emerald-500'
                    : 'bg-slate-400',
                )}
              />

              <span
                className={
                  isLive
                    ? 'text-emerald-700'
                    : 'text-muted-foreground'
                }
              >
                {isLive
                  ? 'Live — updates automatically'
                  : 'Connecting…'}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-border bg-background/80 p-4">
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10">
              <ShieldCheck className="size-5 text-emerald-600" />
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Paid and eligible
              </p>

              <p className="text-2xl font-bold tabular-nums text-foreground">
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
            <ShieldCheck className="size-4 text-emerald-600" />
            King's Pass eligibility confirmed
          </span>

          <span className="inline-flex items-center gap-2">
            <User className="size-4" />
            King's Chat username required
          </span>

          <span className="inline-flex items-center gap-2">
            <Target className="size-4" />
            Ticket category required
          </span>

          <span className="inline-flex items-center gap-2">
            <Clock3 className="size-4" />
            Manually initiated by HQ
          </span>
        </div>
      </header>

      {/* OVERVIEW */}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Request overview
          </h2>

          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span
              className={cn(
                'size-1.5 rounded-full',
                isLive
                  ? 'animate-pulse bg-emerald-500'
                  : 'bg-slate-400',
              )}
            />
            {isLive ? 'Live · ' : ''}
            Latest recorded status per delegate
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          <StatCard
            title="Paid and eligible"
            value={eligibleCount}
            icon={Users}
            tone="primary"
          />

          <StatCard
            title="Username available"
            value={hasKingschat}
            icon={User}
            tone="success"
          />

          <StatCard
            title="Missing requirements"
            value={missingRequirements}
            icon={AlertCircle}
            tone="warning"
          />

          <StatCard
            title="Selected"
            value={selectedCount}
            icon={Check}
            tone="info"
          />

          <StatCard
            title="Accepted"
            value={notificationStats.accepted}
            icon={CheckCircle2}
            tone="success"
          />

          <StatCard
            title="Failed"
            value={notificationStats.failed}
            icon={AlertCircle}
            tone="danger"
          />
        </div>
      </section>

      {/* SEARCH */}

      <section>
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
          Showing {filteredDelegates.length} of {eligibleCount} eligible delegates
        </p>
      </section>

      {/* SELECTION */}

      <section className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">
              Recipient selection
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Select delegates with the required details who do not
              already have an accepted or unresolved request.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleAllVisible}
              disabled={visibleSendableDelegates.length === 0}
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
                currently available for submission.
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
            Submit Requests ({selectedCount})
          </Button>
        </div>

        {missingRequirements > 0 && (
          <div className="flex flex-col gap-1 border-t border-amber-500/20 bg-amber-500/[0.06] px-5 py-3 text-xs text-amber-800 dark:text-amber-300 sm:px-6">
            <p className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {missingRequirements} delegate{missingRequirements === 1 ? '' : 's'} have missing required information.
            </p>

            <p className="pl-6">
              Missing King's Chat username: {missingUsername}. Missing ticket category: {missingCategory}.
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

        {lastSubmission && lastSubmission.failed > 0 && (
          <section className="border-t border-rose-200 bg-rose-50/40 p-5 sm:px-6 sm:py-6">
            <div className="flex items-start gap-3 mb-4">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" />
              <div>
                <h3 className="font-semibold text-foreground">
                  Failed delegates ({lastSubmission.failed})
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Review the errors below and correct the delegate details,
                  then retry.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm divide-y divide-border">
                <thead>
                  <tr className="border-b border-border bg-muted/30 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3">Delegate</th>
                    <th className="px-4 py-3">Zone</th>
                    <th className="px-4 py-3">Designation</th>
                    <th className="px-4 py-3">King's Chat</th>
                    <th className="px-4 py-3 text-right">Ticket ID</th>
                    <th className="px-4 py-3">Error</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lastSubmission.results
                    .filter((r) => r.status === 'failed' || r.status === 'unknown')
                    .map((r) => (
                    <tr key={r.registration_id} className="hover:bg-rose-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {r.first_name} {r.surname}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {r.zone_name || '—'}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {r.designation || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {r.username ? `@${r.username}` : '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-muted-foreground">
                        {r.ticket_id ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-rose-600 truncate max-w-xs" title={r.reason ?? undefined}>
                        {r.reason || 'Unknown error'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void retryFailedDelegate(r.registration_id)}
                          disabled={sending || retrying.has(r.registration_id)}
                        >
                          {retrying.has(r.registration_id) ? (
                            <RefreshCw className="mr-1.5 size-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="mr-1.5 size-3.5" />
                          )}
                          Retry
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const failedIds = lastSubmission.results
                    .filter((r) => r.status === 'failed' || r.status === 'unknown')
                    .map((r) => r.registration_id)
                  setSelectedIds(new Set(failedIds))
                }}
                disabled={sending}
              >
                Select all failed delegates
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  const failedIds = lastSubmission.results
                    .filter((r) => r.status === 'failed' || r.status === 'unknown')
                    .map((r) => r.registration_id)
                  void submitInvitationRequest(failedIds)
                }}
                disabled={sending}
              >
                <RefreshCw className="mr-1.5 size-3.5" />
                Retry all failed
              </Button>
            </div>
          </section>
        )}
      </section>

      {/* DELEGATE TABLE */}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-4 border-b border-border p-5 sm:p-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold text-foreground">
              Paid and eligible delegates
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Delegates confirmed through the existing Zone Manager payment
              workflow and marked eligible for King's Pass.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/20 px-5 py-3 sm:px-6">
          <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-foreground">
            <input
              type="checkbox"
              checked={allVisibleSendableSelected}
              onChange={toggleAllVisible}
              disabled={visibleSendableDelegates.length === 0}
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
                  <th className="w-12 px-5 py-4 text-center">
                    Select
                  </th>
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
                  const colours = delegate.kingspass_colour_scheme ?? []
                  const latest = latestNotificationByRegistration.get(
                    delegate.id,
                  )
                  const username = normaliseUsername(
                    delegate.kingschat_username,
                  )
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
                        {delegate.kingspass_ticket_category ? (
                          <div>
                            <p className="text-xs text-foreground">
                              {delegate.kingspass_ticket_category}
                            </p>

                            {delegate.kingspass_ticket_id ? (
                              <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                Ticket ID: {delegate.kingspass_ticket_id}
                              </p>
                            ) : (
                              <p className="mt-1 text-[11px] text-muted-foreground">
                                Ticket ID resolved by server
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-amber-600">
                            Missing ticket category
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
                                  style={{
                                    backgroundColor: colourToCss(colour),
                                  }}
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
                            Not submitted
                          </span>
                        )}

                        {!canSend && latest && BLOCKING_STATUSES.has(latest.status) && (
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            Resubmission blocked
                          </p>
                        )}

                        {!canSend && !latest && (
                          <p className="mt-1 text-[10px] text-muted-foreground">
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

        <div className="border-t border-border bg-muted/20 px-5 py-3 sm:px-6">
          <p className="text-xs text-muted-foreground">
            Only paid and King's Pass-eligible delegates are listed.
            Existing designation, ticket classification and colour
            assignment are not changed by submitting a request.
          </p>
        </div>
      </section>

      {/* RETRY FAILED */}

      {notificationStats.failed > 0 && (
        <section className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-rose-50/60 p-5 dark:border-rose-900/40 dark:bg-rose-950/10 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 dark:bg-rose-900/30">
              <AlertCircle className="size-5 text-rose-600" />
            </div>

            <div>
              <h3 className="font-semibold text-foreground">
                {notificationStats.failed} latest failed request(s)
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Only delegates whose latest recorded status is failed
                and who still meet the requirements will be included.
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
            <RefreshCw
              className={cn(
                'mr-2 size-4',
                sending && 'animate-spin',
              )}
            />
            Retry latest failed
          </Button>
        </section>
      )}

      {/* HISTORY */}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="font-semibold text-foreground">
              Registration and notification history
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Review recorded requests and their latest outcomes.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshData()}
            disabled={notifLoading}
          >
            <RefreshCw
              className={cn(
                'mr-2 size-4',
                notifLoading && 'animate-spin',
              )}
            />
            Refresh history
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-4">
          <HistoryStat
            label="Accepted"
            value={notificationStats.accepted}
            tone="success"
          />

          <HistoryStat
            label="Delivered"
            value={notificationStats.delivered}
            tone="success"
          />

          <HistoryStat
            label="Pending / Sending"
            value={
              notificationStats.pending +
              notificationStats.sending
            }
            tone="warning"
          />

          <HistoryStat
            label="Unknown"
            value={notificationStats.unknown}
            tone="neutral"
          />
        </div>

        {notifLoading ? (
          <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-muted-foreground">
            <RefreshCw className="size-4 animate-spin" />
            Loading request history...
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-12 text-center">
            <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-muted">
              <Clock3 className="size-5 text-muted-foreground" />
            </div>

            <p className="font-medium text-foreground">
              No request activity yet
            </p>

            <p className="mt-1 text-sm text-muted-foreground">
              Requests will appear here after the first manual submission.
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
                    (item) =>
                      item.id === notification.registration_id,
                  )

                  return (
                    <tr
                      key={notification.id}
                      className="transition-colors hover:bg-muted/30"
                    >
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
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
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
          <p className="text-xs leading-5 text-muted-foreground">
            Showing the latest {notifications.length} attempt record(s).
            Accepted means the API accepted the request. It does not prove
            that the recipient received or opened a notification on their
            device. This process does not issue the delegate's actual ticket.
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
              <div className="flex size-10 items-center justify-center rounded-2xl bg-amber-500/10">
                <Send className="size-5 text-amber-600" />
              </div>

              <div>
                <h2 className="text-lg font-bold text-foreground">
                  Confirm King's Pass requests
                </h2>

                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  You are about to submit attendee registration requests
                  for {selectedCount} delegate{selectedCount === 1 ? '' : 's'}.
                  Each request uses the delegate's King's Chat username
                  and assigned ticket category.
                </p>

                <p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">
                  The backend may also submit a ticket-level custom
                  notification request. That notification is not proof
                  of individual delivery, and this process does not
                  issue the actual ticket.
                </p>
              </div>
            </div>

            <div className="mt-6 max-h-96 overflow-y-auto rounded-xl border border-border bg-muted/50 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Selected delegates
              </p>

              <div className="space-y-2">
                {selectedDelegates.map((delegate) => (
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
                        {delegate.kingspass_ticket_category}
                        {delegate.kingspass_ticket_id
                          ? ` · Ticket ID ${delegate.kingspass_ticket_id}`
                          : ' · Ticket ID resolved by server'}
                      </p>

                      <div className="mt-1 flex items-center gap-1">
                        {(delegate.kingspass_colour_scheme ?? []).map(
                          (colour, index) => (
                            <span
                              key={`${colour}-${index}`}
                              className="size-2.5 shrink-0 rounded-full border border-border/60"
                              style={{
                                backgroundColor: colourToCss(colour),
                              }}
                              title={colour}
                            />
                          ),
                        )}

                        <span className="ml-1 text-[10px] text-muted-foreground">
                          {formatColourScheme(
                            delegate.kingspass_colour_scheme ?? [],
                          )}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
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
                    Confirm and Submit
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
  icon: Icon,
  tone,
}: {
  title: string
  value: number
  icon: LucideIcon
  tone: 'primary' | 'success' | 'warning' | 'info' | 'danger'
}) {
  const styles = {
    primary: {
      icon: 'bg-primary/10 text-primary',
      value: 'text-foreground',
    },
    success: {
      icon: 'bg-emerald-500/10 text-emerald-600',
      value: 'text-emerald-700 dark:text-emerald-400',
    },
    warning: {
      icon: 'bg-amber-500/10 text-amber-600',
      value: 'text-amber-700 dark:text-amber-400',
    },
    info: {
      icon: 'bg-blue-500/10 text-blue-600',
      value: 'text-blue-700 dark:text-blue-400',
    },
    danger: {
      icon: 'bg-rose-500/10 text-rose-600',
      value: 'text-rose-700 dark:text-rose-400',
    },
  }

  const [flash, setFlash] = useState(false)
  const previousValue = useRef(value)

  useEffect(() => {
    if (previousValue.current !== value) {
      previousValue.current = value
      setFlash(true)

      const timeout = setTimeout(() => {
        setFlash(false)
      }, 800)

      return () => clearTimeout(timeout)
    }
  }, [value])

  return (
    <div
      className={cn(
        'rounded-2xl border border-border bg-card p-4 shadow-sm transition-all duration-300 hover:shadow-md',
        flash && 'ring-2 ring-primary/30 bg-primary/[0.03]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium leading-5 text-muted-foreground">
          {title}
        </p>

        <div
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-xl',
            styles[tone].icon,
          )}
        >
          <Icon className="size-4" />
        </div>
      </div>

      <p
        className={cn(
          'mt-3 text-2xl font-bold tracking-tight tabular-nums transition-all duration-300',
          styles[tone].value,
          flash && 'scale-110',
        )}
      >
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
      <p className="text-xs text-muted-foreground">
        {label}
      </p>

      <p
        className={cn(
          'mt-1 text-xl font-bold tabular-nums',
          valueStyle[tone],
        )}
      >
        {value.toLocaleString()}
      </p>
    </div>
  )
}

// ------------------------------------------------------------
// STATUS BADGE
// ------------------------------------------------------------

function StatusBadge({ status }: { status: string }) {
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