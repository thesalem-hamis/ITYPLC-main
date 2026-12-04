import { useState } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'

import logo from '@/assets/test.png'
import { Input } from '@/components/forms/controls'
import { paths } from '@/app/router/paths'
import { BLUE, PINK, YELLOW } from './authStyles'

export type AuthTone = 'pink' | 'blue'

const toneColor: Record<AuthTone, string> = { pink: PINK, blue: BLUE }

/** Password input with a show/hide toggle */
export function PasswordInput({ className, ...props }: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={`${className ?? ''} pr-12`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
      </button>
    </div>
  )
}

interface AuthLayoutProps {
  tone: AuthTone
  /** Big line on the left panel, e.g. "Hello," */
  greeting?: string
  /** Highlighted (yellow) line under the greeting */
  accent: string
  /** Paragraph on the left panel */
  description: string
  /** Heading on the form side */
  title: string
  /** Sentence under the heading */
  intro: string
  /** Note under the form, next to the shield icon */
  protectedNote: string
  /** Put the brand panel on the right and the form on the left (desktop) */
  flip?: boolean
  children: ReactNode
}

export function AuthLayout({
  tone,
  greeting = 'Hello,',
  accent,
  description,
  title,
  intro,
  protectedNote,
  flip = false,
  children,
}: AuthLayoutProps) {
  const color = toneColor[tone]

  return (
    <div className="grid min-h-svh bg-card lg:grid-cols-2">
      {/* Brand panel */}
      <aside
        className={`relative flex flex-col justify-between gap-10 overflow-hidden px-6 py-8 text-white sm:px-10 lg:min-h-svh lg:px-14 lg:py-14 ${flip ? 'lg:order-2' : ''}`}
        style={{ backgroundColor: color }}
      >
        {/* Dot grid, fading out downwards */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.45) 1.5px, transparent 1.5px)',
            backgroundSize: '26px 26px',
            WebkitMaskImage: 'linear-gradient(to bottom, #000 0%, transparent 55%)',
            maskImage: 'linear-gradient(to bottom, #000 0%, transparent 55%)',
          }}
        />

        {/* Concentric rings */}
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 hidden lg:block">
          <span className="absolute -top-[200px] -left-[200px] size-[400px] rounded-full border border-white/20" />
          <span className="absolute -top-[140px] -left-[140px] size-[280px] rounded-full border border-white/25" />
          <span className="absolute -top-[80px] -left-[80px] size-[160px] rounded-full border border-white/30" />
        </div>

        {/* Logo */}
        <Link
          to={paths.public.home}
          aria-label="ITYPLC home"
          className="relative grid size-16 place-items-center rounded-2xl bg-white p-2 shadow-lg shadow-black/10 lg:size-20"
        >
          <img src={logo} alt="ITYPLC" className="size-full object-contain" />
        </Link>

        {/* Greeting */}
        <div className="relative">
          <h2 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-5xl lg:text-7xl">
            {greeting}
            <span className="block" style={{ color: YELLOW }}>
              {accent}
            </span>
          </h2>
          <p className="mt-5 hidden max-w-md text-lg leading-8 text-white/85 lg:block">{description}</p>
        </div>

        <p className="relative hidden text-sm text-white/70 lg:block">
          © 2027 International Teens, Youth, Pastors and Leaders Conference.
        </p>
      </aside>

      {/* Form panel */}
      <main className={`flex items-center justify-center px-6 py-12 sm:px-10 lg:px-14 ${flip ? 'lg:order-1' : ''}`}>
        <div className="w-full max-w-md">
          <div aria-hidden className="mb-5 flex h-1.5 w-16 overflow-hidden rounded-full">
            <span className="flex-1" style={{ backgroundColor: BLUE }} />
            <span className="flex-1" style={{ backgroundColor: PINK }} />
            <span className="flex-1" style={{ backgroundColor: YELLOW }} />
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">{intro}</p>

          <div className="mt-8">{children}</div>

          <div className="mt-8 flex items-center justify-center gap-2 border-t border-border pt-6 text-sm text-muted-foreground">
            <ShieldCheck size={16} aria-hidden />
            {protectedNote}
          </div>
        </div>
      </main>
    </div>
  )
}