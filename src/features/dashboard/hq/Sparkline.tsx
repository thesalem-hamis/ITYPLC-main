import { useId } from 'react'

/** Tiny decorative trend line. Hidden from assistive tech: the figures beside it carry the meaning. */
export function Sparkline({ values, className = 'text-primary' }: { values: number[]; className?: string }) {
  const gradient = `spark-${useId().replace(/:/g, '')}`
  if (values.length < 2) return null
  const min = Math.min(...values)
  const range = Math.max(Math.max(...values) - min, 1)
  const W = 100
  const H = 36
  const points = values.map((value, i) => [(i / (values.length - 1)) * W, H - 3 - ((value - min) / range) * (H - 8)] as const)
  const line = points.map(([x, y], i) => {
    if (i === 0) return `M${x},${y}`
    const [px, py] = points[i - 1]
    const mid = (px + x) / 2
    return `C${mid},${py} ${mid},${y} ${x},${y}`
  }).join(' ')

  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={`h-9 w-full ${className}`}>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#${gradient})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
