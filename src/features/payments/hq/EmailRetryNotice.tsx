import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LoaderCircle, RotateCcw } from 'lucide-react'

import { fetchEmailRetrySubmissions, runPaymentWorkflow } from '../api'

interface Props {
  zones: Map<string, string> | undefined
  onResult: (message: string | null, error: string | null) => void
}

/** Payment decisions are saved even if a delegate email fails; this is where HQ retries those emails. */
export function EmailRetryNotice({ zones, onResult }: Props) {
  const queryClient = useQueryClient()
  const retries = useQuery({ queryKey: ['admin-payment-email-retries'], queryFn: fetchEmailRetrySubmissions })

  const retry = useMutation({
    mutationFn: (submissionId: string) => runPaymentWorkflow('retry-emails', { submissionId }),
    onSuccess: async (result) => {
      onResult(result.emailFailures ? `${result.emailFailures} notification(s) still could not be sent.` : 'All outstanding participant emails were sent.', null)
      await queryClient.invalidateQueries({ queryKey: ['admin-payment-email-retries'] })
    },
    onError: (e) => onResult(null, e instanceof Error ? e.message : 'Email retry failed.'),
  })

  if (retries.isError) return <p role="alert" className="text-sm text-destructive">Email delivery status could not be loaded.</p>
  if (!retries.data || retries.data.length === 0) return null

  return (
    <section aria-label="Emails that need attention" className="grid gap-3 rounded-2xl border border-amber-700/20 bg-amber-50/60 p-4 sm:p-5">
      <div>
        <h2 className="font-semibold text-amber-950">Delegate emails need attention</h2>
        <p className="mt-1 text-sm text-amber-900">Payment decisions are saved even if an email fails. Retry outstanding notifications here.</p>
      </div>
      {retries.data.map((submission) => (
        <div key={submission.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-700/15 bg-white/70 p-3">
          <span className="text-sm font-medium">{zones?.get(submission.zone_id) ?? 'Zone'} · {submission.status === 'confirmed' ? 'Payment confirmed' : 'Payment awaiting verification'}</span>
          <button
            type="button"
            onClick={() => retry.mutate(submission.id)}
            disabled={retry.isPending}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-amber-800/20 px-3 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {retry.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <RotateCcw aria-hidden className="size-4" />}
            Retry emails
          </button>
        </div>
      ))}
    </section>
  )
}
