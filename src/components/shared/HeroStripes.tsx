import { Reveal } from './Reveal'

/**
 * The HeroHeader stripe artwork on its own, with no title or text.
 * Use it where you want the design only (e.g. above a form).
 */
export function HeroStripes() {
  return (
    <div aria-hidden className="relative isolate h-20 overflow-x-clip sm:h-28">
      {/* The inner wrapper shifts the artwork up so it runs to the very top of the page. */}
      <Reveal
        from="right"
        className="pointer-events-none absolute top-0 right-0 z-0 w-[65vw] max-w-[560px] opacity-60 sm:w-[44vw] sm:opacity-100"
      >
        <div className="-translate-y-[31.9%]">
          <svg viewBox="0 -300 600 940" aria-hidden className="block h-auto w-full">
            {/* blue triangle (edges continued upward) */}
            <polygon points="600,-300 78,-300 600,560" fill="#2a45e6" />
            {/* pink stripe */}
            <polygon points="8,-300 46,-300 653,700 615,700" fill="#d6168f" />
            {/* yellow line */}
            <rect x="70" y="36" width="110" height="6" rx="3" fill="#ffd27a" />
            {/* dots */}
            <circle cx="120" cy="150" r="9" fill="#ffd27a" />
            <circle cx="330" cy="300" r="7" fill="#d6168f" opacity="0.9" />
            <circle cx="90" cy="260" r="6" fill="#2a45e6" />
          </svg>
        </div>
      </Reveal>
    </div>
  )
}