import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ElementType, ReactNode } from 'react'

type Direction = 'up' | 'down' | 'left' | 'right' | 'none'

const offscreen: Record<Direction, string> = {
  up: 'translate-y-8',
  down: '-translate-y-8',
  left: '-translate-x-12',
  right: 'translate-x-12',
  none: '',
}

interface RevealProps {
  children: ReactNode
  as?: ElementType
  from?: Direction
  delay?: number // ms, applied on the way in only
  once?: boolean // true = animate in a single time, never fade back out
  className?: string
}

export function Reveal({ children, as: Tag = 'div', from = 'up', delay = 0, once = false, className = '' }: RevealProps) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    // setState only happens inside the observer callback (an external system
    // notifying us), never synchronously in the effect body.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          if (once) observer.disconnect()
        } else if (!once) {
          setVisible(false)
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -8% 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [once])

  const style: CSSProperties = { transitionDelay: visible ? `${delay}ms` : '0ms' }

  return (
    <Tag
      ref={ref}
      style={style}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none ${
        visible
          ? 'translate-x-0 translate-y-0 opacity-100'
          : `${offscreen[from]} opacity-0 motion-reduce:translate-x-0 motion-reduce:translate-y-0 motion-reduce:opacity-100`
      } ${className}`}
    >
      {children}
    </Tag>
  )
}