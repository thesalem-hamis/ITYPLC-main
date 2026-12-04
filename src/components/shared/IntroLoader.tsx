import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'

import logo from '@/assets/logo2.png'

const TEXT = 'ITYPLC 2027'
const LETTER_MS = 150 // time between letters
const HOLD_MS = 700 // pause after the last letter
const EXIT_MS = 800 // slide-away duration of each panel
const STAGGER_MS = 120 // delay between the blue, pink and yellow panels

const BRAND_BLUE = '#3340f5'
const BRAND_PINK = '#d6168f'
const BRAND_YELLOW = '#ffd27a'

const EXIT_EASE = 'cubic-bezier(0.76, 0, 0.24, 1)'

// White glow around the letters
const TEXT_GLOW =
  '0 0 8px rgba(255,255,255,0.8), 0 0 20px rgba(255,255,255,0.55), 0 0 40px rgba(255,255,255,0.35)'

export function IntroLoader({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Skip the animation for people who prefer reduced motion
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onDone()
  }, [onDone])

  // Lock scroll while the intro plays
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  // Let the logo ease in on the first frame
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  // Reveal one letter at a time
  useEffect(() => {
    if (visible >= TEXT.length) return
    const timer = setTimeout(() => setVisible((v) => v + 1), LETTER_MS)
    return () => clearTimeout(timer)
  }, [visible])

  // After the last letter: hold, slide the panels away, then hand over
  useEffect(() => {
    if (visible < TEXT.length) return
    const leave = setTimeout(() => setLeaving(true), HOLD_MS)
    const done = setTimeout(onDone, HOLD_MS + EXIT_MS + STAGGER_MS * 2)
    return () => {
      clearTimeout(leave)
      clearTimeout(done)
    }
  }, [visible, onDone])

  // Each panel slides up; the delay creates the flag-style wipe
  const panel = (delay: number): CSSProperties => ({
    transform: leaving ? 'translateY(-100%)' : 'translateY(0)',
    transition: `transform ${EXIT_MS}ms ${EXIT_EASE} ${delay}ms`,
  })

  return (
    <div
      role="status"
      aria-label="Loading ITYPLC 2027"
      className="fixed inset-0 z-[100]"
    >
      {/* Yellow panel (last to leave) */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: BRAND_YELLOW, ...panel(STAGGER_MS * 2) }}
      />

      {/* Pink panel */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: BRAND_PINK, ...panel(STAGGER_MS) }}
      />

      {/* Blue panel with the logo and text (first to leave) */}
      <div
        className="absolute inset-0 flex items-center justify-center px-4"
        style={{ background: BRAND_BLUE, ...panel(0) }}
      >
        <div className="flex flex-col items-center gap-4 sm:gap-6">
          {/* Really big logo: scales with width and height so it never crowds the text */}
          <img
            src={logo}
            alt=""
            aria-hidden
            className={`h-[clamp(9rem,min(60vw,48vh),28rem)] w-auto shrink-0 drop-shadow-[0_8px_24px_rgba(0,0,0,0.25)] transition-all duration-500 ${
              mounted ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
            }`}
          />

          {/* Always one line, strict white with a glow, extra bold */}
          <p
            aria-hidden
            className="flex flex-nowrap items-center justify-center font-display text-[clamp(1.75rem,9vw,5.5rem)] leading-[0.95] font-extrabold tracking-[0.06em] whitespace-nowrap text-white"
            style={{ textShadow: TEXT_GLOW }}
          >
            {TEXT.split('').map((char, i) =>
              char === ' ' ? (
                <span key={i} className="inline-block w-[0.3em]" />
              ) : (
                <span
                  key={i}
                  className={`inline-block transition-all duration-300 ${
                    i < visible
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-3 opacity-0'
                  }`}
                >
                  {char}
                </span>
              ),
            )}
          </p>
        </div>
      </div>
    </div>
  )
}