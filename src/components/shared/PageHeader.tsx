// import { PageContainer } from './PageContainer'

// interface PageHeaderProps {
//   title: string
//   intro?: string
// }

// export function PageHeader({ title, intro }: PageHeaderProps) {
//   return (
//     <PageContainer className="pt-14 pb-8 sm:pt-20">
//       <h1 className="max-w-3xl text-4xl font-bold sm:text-5xl">{title}</h1>
//       {intro ? <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{intro}</p> : null}
//     </PageContainer>
//   )
// }

import { PageContainer } from './PageContainer'

interface PageHeaderProps {
  title: string
  /** Small label above the title, e.g. "About ITYPLC" */
  eyebrow?: string
  /** Supporting line under the title */
  intro?: string
  /** Alias of `intro` */
  description?: string
}

export function PageHeader({ title, eyebrow, intro, description }: PageHeaderProps) {
  const text = intro ?? description

  return (
    <PageContainer className="pt-14 pb-8 sm:pt-20 sm:pb-12">
      {eyebrow ? (
        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-accent px-4 py-1.5 text-sm font-semibold text-primary">
          <span aria-hidden className="size-1.5 rounded-full bg-primary" />
          {eyebrow}
        </p>
      ) : null}

      <h1 className="max-w-4xl text-4xl leading-[1.05] font-bold text-balance sm:text-5xl lg:text-6xl">
        {title}
      </h1>

      {text ? (
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{text}</p>
      ) : null}
    </PageContainer>
  )
}