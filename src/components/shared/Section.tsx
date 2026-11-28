import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { PageContainer } from './PageContainer'

interface SectionProps {
  title?: string
  children: ReactNode
  className?: string
}

export function Section({ title, children, className }: SectionProps) {
  return (
    <section className={cn('py-8 sm:py-10', className)}>
      <PageContainer>
        {title ? <h2 className="mb-5 text-2xl font-bold sm:text-3xl">{title}</h2> : null}
        {children}
      </PageContainer>
    </section>
  )
}