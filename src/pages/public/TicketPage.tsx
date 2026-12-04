import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, CircleX, LoaderCircle, TicketCheck } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { PageContainer } from '@/components/shared/PageContainer'
import { verifyTicket } from '@/features/payments/api'
import { paths } from '@/app/router/paths'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export default function TicketPage() {
  const { token = '' } = useParams()
  const validToken = /^[0-9a-f]{64}$/i.test(token)
  const ticket = useQuery({
    queryKey: ['ticket-verification', token],
    queryFn: () => verifyTicket(token),
    enabled: validToken,
    retry: false,
  })

  const valid = ticket.data?.valid === true
  const checking = validToken && ticket.isPending

  return (
    <PageContainer className="grid min-h-[65vh] place-items-center py-12">
      <section className="w-full max-w-xl rounded-3xl border border-border bg-white/90 p-6 text-center shadow-lg shadow-foreground/5 sm:p-10">
        <span className={`mx-auto grid size-16 place-items-center rounded-2xl ${valid ? 'bg-emerald-50 text-emerald-700' : ticket.isError ? 'bg-amber-50 text-amber-800' : 'bg-muted text-muted-foreground'}`}>
          {checking ? <LoaderCircle aria-hidden className="size-8 animate-spin" /> : valid ? <BadgeCheck aria-hidden className="size-8" /> : ticket.isError ? <CircleX aria-hidden className="size-8" /> : <TicketCheck aria-hidden className="size-8" />}
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">ITYPLC 2027</p>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
          {checking ? 'Verifying ticket' : valid ? 'Valid registration' : ticket.isError ? 'Verification unavailable' : 'Ticket not valid'}
        </h1>
        {checking ? <p className="mt-3 text-sm text-muted-foreground">Checking the ticket against the confirmed registration.</p> : null}
        {valid ? (
          <div className="mt-5 rounded-2xl bg-emerald-50 p-5 text-left">
            <p className="text-lg font-bold text-emerald-950">{ticket.data?.name}</p>
            <p className="mt-1 text-sm text-emerald-900">Zone: {ticket.data?.zone}</p>
            <p className="mt-3 text-sm font-medium text-emerald-800">Payment verified and registration confirmed.</p>
          </div>
        ) : null}
        {!checking && !valid && !ticket.isError ? <p className="mt-3 text-sm text-muted-foreground">This ticket could not be matched to a payment confirmed by the Super Admin. Please contact the conference team.</p> : null}
        {ticket.isError ? <p role="alert" className="mt-3 text-sm text-amber-900">The ticket could not be verified right now. Check your connection and try again.</p> : null}
        <Link to={paths.public.home} className={`mt-6 inline-flex min-h-10 items-center rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted/30 ${focusRing}`}>Return to ITYPLC 2027</Link>
      </section>
    </PageContainer>
  )
}
