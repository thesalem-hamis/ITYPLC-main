import { useEffect, useState } from 'react'

const TEXT = 'ITYPLC 2027'
const LETTER_MS = 150 // time between letters
const HOLD_MS = 700 // pause after the last letter
const EXIT_MS = 800 // slide-away duration

export function IntroLoader({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(0)
  const [leaving, setLeaving] = useState(false)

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

  // Reveal one letter at a time
  useEffect(() => {
    if (visible >= TEXT.length) return
    const timer = setTimeout(() => setVisible((v) => v + 1), LETTER_MS)
    return () => clearTimeout(timer)
  }, [visible])

  // After the last letter: hold, slide away, then hand over
  useEffect(() => {
    if (visible < TEXT.length) return
    const leave = setTimeout(() => setLeaving(true), HOLD_MS)
    const done = setTimeout(onDone, HOLD_MS + EXIT_MS)
    return () => {
      clearTimeout(leave)
      clearTimeout(done)
    }
  }, [visible, onDone])

  return (
    <div
      role="status"
      aria-label="Loading ITYPLC 2027"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-foreground px-4 text-white transition-transform ease-[cubic-bezier(0.76,0,0.24,1)] ${
        leaving ? '-translate-y-full' : 'translate-y-0'
      }`}
      style={{ transitionDuration: `${EXIT_MS}ms` }}
    >
      <p
        aria-hidden
        className="font-display text-[clamp(2rem,10vw,6rem)] font-bold tracking-tight whitespace-nowrap"
      >
        {TEXT.split('').map((char, i) => (
          <span
            key={i}
            className={`inline-block transition-all duration-300 ${
              i < visible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
            } ${i >= 6 ? 'text-primary-foreground' : ''}`}
          >
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </p>
    </div>
  )
}