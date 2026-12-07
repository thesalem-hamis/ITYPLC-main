import { Trophy } from 'lucide-react'
import { useState, type CSSProperties } from 'react'

/** One deep gold used for the trophy and every spark. */
const GOLD = '#C99700'

// Long and short rays alternate around the trophy; dots fly out further between them.
const RAYS = Array.from({ length: 12 }, (_, i) => ({ angle: i * 30, long: i % 2 === 0 }))
const DOTS = Array.from({ length: 8 }, (_, i) => ({ angle: 15 + i * 45 }))

/**
 * A deep gold trophy that pops in with a heavy burst of rays and dots.
 * Plays on mount and again on hover. Pure CSS, and switched off for anyone who prefers reduced motion.
 */
export function AwardBurst() {
  // Changing the key restarts every animation below.
  const [play, setPlay] = useState(0)

  return (
    <span aria-hidden onMouseEnter={() => setPlay((value) => value + 1)} className="relative grid size-9 shrink-0 place-items-center">
      <style>{`
        @keyframes award-burst-pop {
          0% { transform: scale(.2) rotate(-22deg); opacity: 0; }
          50% { transform: scale(1.35) rotate(8deg); opacity: 1; }
          75% { transform: scale(.94) rotate(-3deg); }
          100% { transform: scale(1) rotate(0); opacity: 1; }
        }
        @keyframes award-burst-ray {
          0% { transform: rotate(var(--a)) translateY(-6px) scaleY(.2); opacity: 0; }
          35% { opacity: 1; }
          100% { transform: rotate(var(--a)) translateY(var(--d)) scaleY(1.15); opacity: 0; }
        }
        @keyframes award-burst-dot {
          0% { transform: rotate(var(--a)) translateY(-6px) scale(.3); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: rotate(var(--a)) translateY(-26px) scale(1); opacity: 0; }
        }
        .award-burst-trophy { animation: award-burst-pop .8s cubic-bezier(.34,1.56,.64,1) both; }
        .award-burst-ray { animation: award-burst-ray .9s ease-out .2s both; }
        .award-burst-dot { animation: award-burst-dot 1s ease-out .3s both; }
        @media (prefers-reduced-motion: reduce) {
          .award-burst-trophy { animation: none; }
          .award-burst-ray, .award-burst-dot { display: none; }
        }
      `}</style>
      <span key={play} className="contents">
        {RAYS.map(({ angle, long }) => (
          <span
            key={angle}
            className="award-burst-ray absolute top-1/2 left-1/2 -ml-[1.5px] rounded-full"
            style={{ '--a': `${angle}deg`, '--d': long ? '-24px' : '-19px', width: 3, height: long ? 10 : 7, marginTop: long ? -5 : -3.5, backgroundColor: GOLD } as CSSProperties}
          />
        ))}
        {DOTS.map(({ angle }) => (
          <span
            key={angle}
            className="award-burst-dot absolute top-1/2 left-1/2 -mt-[2px] -ml-[2px] size-1 rounded-full"
            style={{ '--a': `${angle}deg`, backgroundColor: GOLD } as CSSProperties}
          />
        ))}
        <Trophy className="award-burst-trophy" size={20} strokeWidth={2.1} style={{ color: GOLD }} />
      </span>
    </span>
  )
}