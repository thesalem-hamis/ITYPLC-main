import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'

const buttonClass =
  'inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

export default function NotFoundPage() {
  return (
    <main className="grid min-h-[80svh] place-items-center bg-background px-6 py-16 text-center text-foreground">
      <div className="grid w-full max-w-md justify-items-center">
        <p aria-hidden className="text-[clamp(9rem,46vw,18rem)] font-black leading-none tracking-tighter [-webkit-text-stroke:0.04em_currentColor]">
          <span className="text-yellow-400">4</span>
          <span className="text-primary">0</span>
          <span className="text-pink-500">4</span>
        </p>
        <h1 className="mt-6 text-3xl font-bold sm:text-4xl">Oopsss…</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This page wandered off. Let’s get you back to the conference.
        </p>

        <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
          <Link to={paths.public.home} className={`${buttonClass} bg-primary text-primary-foreground hover:bg-primary/90`}>
            Go to home
          </Link>
          <Link to={paths.public.register} className={`${buttonClass} border border-foreground/25 hover:bg-foreground/5`}>
            Register
          </Link>
        </div>
      </div>
    </main>
  )
}