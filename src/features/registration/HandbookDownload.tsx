import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Download, X } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { Reveal } from '@/components/shared/Reveal'
import { paths } from '@/app/router/paths'
import { requestHandbookUrl } from '@/features/publications/api'
import { getHandbookToken } from './handbookAccess'

export function HandbookDownload() {
  const dialogRef = useRef<HTMLDialogElement>(null)

  async function handleDownload() {
    const token = getHandbookToken()
    if (!token) {
      dialogRef.current?.showModal()
      return
    }

    try {
      const url = await requestHandbookUrl(token)
      window.open(url, '_blank', 'noopener,noreferrer')
    } catch {
      // Token expired or registration not eligible: ask them to register.
      dialogRef.current?.showModal()
    }
  }

  function closeDialog() {
    dialogRef.current?.close()
  }

  return (
    <PageContainer className="pb-14 sm:pb-20">
      <Reveal className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 text-card-foreground sm:p-10">
        <div aria-hidden className="absolute inset-x-0 top-0 flex h-1.5">
          <span className="flex-1 bg-[#2a45e6]" />
          <span className="flex-1 bg-[#d6168f]" />
          <span className="flex-1 bg-[#ffd27a]" />
        </div>

        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-5">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
                Download our ITYPLC Handbook
              </h2>
              <p className="mt-2 max-w-xl text-muted-foreground">
                Registration categories, what your fee covers, how to keep your confirmation, the conference T-shirt
                and how to get ready to use Espees. Everything you need to prepare.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground uppercase transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Download size={16} aria-hidden />
            Download handbook
          </button>
        </div>
      </Reveal>

      {/* Register-first modal (native <dialog>: Esc to close and focus handling come built in) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="handbook-modal-title"
        onClick={(event) => {
          // Clicking the dimmed backdrop closes it
          if (event.target === event.currentTarget) closeDialog()
        }}
        className="m-auto w-[min(92vw,28rem)] rounded-3xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-8">
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Close"
            className="absolute top-4 right-4 grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X size={18} />
          </button>

          <div aria-hidden className="mb-5 flex h-1.5 w-16 overflow-hidden rounded-full">
            <span className="flex-1 bg-[#2a45e6]" />
            <span className="flex-1 bg-[#d6168f]" />
            <span className="flex-1 bg-[#ffd27a]" />
          </div>

          <h2 id="handbook-modal-title" className="text-2xl font-extrabold tracking-tight uppercase">
            The Delegate Handbook is reserved for registered participants
          </h2>
          <p className="mt-3 text-muted-foreground">
            The ITYPLC 2027 Delegate Handbook is available exclusively to registered participants. Complete your
            registration to access and download the official handbook.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              to={paths.public.register}
              className="inline-flex h-12 w-full shrink-0 items-center justify-center rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground uppercase transition-colors hover:bg-primary/90 sm:w-auto sm:flex-1"
            >
              Register now
            </Link>
            <button
              type="button"
              onClick={closeDialog}
              className="inline-flex h-12 w-full shrink-0 items-center justify-center rounded-full border border-border px-6 font-display text-sm font-bold uppercase transition-colors hover:bg-muted sm:w-auto sm:flex-1"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </PageContainer>
  )
}