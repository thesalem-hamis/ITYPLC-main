import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { LoaderCircle, RotateCcw } from 'lucide-react'

import { fetchEmailRetrySubmissions, runPaymentWorkflow } from '../api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface Props {
  zones: Map<string, string> | undefined
  onResult: (message: string | null, error: string | null) => void
}

export function EmailRetryNotice({ zones, onResult }: Props) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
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

  const count = retries.data.length

  return (
    <>
      <section
        aria-label="Emails that need attention"
        className="overflow-hidden rounded-2xl border border-amber-200/60 bg-gradient-to-br from-amber-50/80 to-orange-50/40 p-5 shadow-sm dark:border-amber-900/40 dark:from-amber-950/20 dark:to-orange-950/10"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
              <svg
                className="size-5 text-amber-600 dark:text-amber-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h2 className="font-semibold text-amber-950 dark:text-amber-100">
                Delegate emails need attention
              </h2>
              <p className="mt-0.5 text-sm text-amber-800/80 dark:text-amber-200/70">
                Payment decisions are saved even if an email fails.{' '}
                <span className="font-medium">{count} outstanding notification{count === 1 ? '' : 's'}</span> pending retry.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
            className="shrink-0 rounded-full border-amber-300/60 bg-white/80 text-amber-900 hover:bg-amber-100 hover:text-amber-950 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-100 dark:hover:bg-amber-900/40"
          >
            View all ({count})
          </Button>
        </div>
      </section>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Outstanding Email Notifications</DialogTitle>
            <DialogDescription>
              Retry sending delegate confirmation emails that failed during payment processing.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-80 space-y-2 overflow-y-auto py-2">
            {retries.data.map((submission) => (
              <div
                key={submission.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-muted/30 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground">
                    {zones?.get(submission.zone_id) ?? 'Zone'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {submission.status === 'confirmed' ? 'Payment confirmed' : 'Payment awaiting verification'}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => retry.mutate(submission.id)}
                  disabled={retry.isPending}
                  className="shrink-0 rounded-full"
                >
                  {retry.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <RotateCcw aria-hidden className="size-4" />}
                  Retry
                </Button>
              </div>
            ))}
          </div>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  )
}
