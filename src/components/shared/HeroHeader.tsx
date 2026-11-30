// import { PageContainer } from './PageContainer'
// import { Reveal } from './Reveal'

// interface HeroHeaderProps {
//   title: string
//   /** Small label above the title, e.g. "About ITPLC" */
//   eyebrow?: string
//   /** Supporting line under the title */
//   intro?: string
//   /** Alias of `intro` */
//   description?: string
// }

// export function HeroHeader({ title, eyebrow, intro, description }: HeroHeaderProps) {
//   const text = intro ?? description

//   return (
//     <header className="relative isolate overflow-x-clip">
//       {/* Stripes: sit behind the text (z-0), text sits above (z-10).
//           The inner wrapper shifts the artwork up so it runs to the very top of the page. */}
//       <Reveal
//         from="right"
//         className="pointer-events-none absolute top-0 right-0 z-0 w-[65vw] max-w-[560px] opacity-60 sm:w-[44vw] sm:opacity-100"
//       >
//         <div className="-translate-y-[31.9%]">
//           <svg viewBox="0 -300 600 940" aria-hidden className="block h-auto w-full">
//             {/* blue triangle (edges continued upward) */}
//             <polygon points="600,-300 78,-300 600,560" fill="#2a45e6" />
//             {/* pink stripe */}
//             <polygon points="8,-300 46,-300 653,700 615,700" fill="#d6168f" />
//             {/* yellow line */}
//             <rect x="70" y="36" width="110" height="6" rx="3" fill="#ffd27a" />
//             {/* dots */}
//             <circle cx="120" cy="150" r="9" fill="#ffd27a" />
//             <circle cx="330" cy="300" r="7" fill="#d6168f" opacity="0.9" />
//             <circle cx="90" cy="260" r="6" fill="#2a45e6" />
//           </svg>
//         </div>
//       </Reveal>

//       {/* Same spacing as your original PageHeader, left aligned */}
//       <PageContainer className="relative z-10 pt-14 pb-8 sm:pt-20 sm:pb-12">
//         {eyebrow ? (
//           <Reveal>
//             <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-accent px-4 py-1.5 text-sm font-semibold text-primary">
//               <span aria-hidden className="size-1.5 rounded-full bg-primary" />
//               {eyebrow}
//             </p>
//           </Reveal>
//         ) : null}

//         <Reveal delay={100}>
//           <h1 className="max-w-4xl text-4xl leading-[1.05] font-bold text-balance sm:text-5xl lg:text-6xl">
//             {title}
//           </h1>
//         </Reveal>

//         {text ? (
//           <Reveal delay={220}>
//             <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{text}</p>
//           </Reveal>
//         ) : null}
//       </PageContainer>
//     </header>
//   )
// }
import { PageContainer } from './PageContainer'
import { Reveal } from './Reveal'

interface HeroHeaderProps {
  title: string
  /** Small label above the title, e.g. "About ITYPLC" */
  eyebrow?: string
  /** Supporting line under the title */
  intro?: string
  /** Alias of `intro` */
  description?: string
}

export function HeroHeader({ title, eyebrow, intro, description }: HeroHeaderProps) {
  const text = intro ?? description

  return (
    <header className="relative isolate overflow-x-clip">
      {/* Stripes: sit behind the text (z-0), text sits above (z-10).
          The inner wrapper shifts the artwork up so it runs to the very top of the page. */}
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

      {/* Same spacing as your original PageHeader, left aligned */}
      <PageContainer className="relative z-10 pt-14 pb-8 sm:pt-20 sm:pb-12">
        {eyebrow ? (
          <Reveal>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-accent px-4 py-1.5 text-sm font-semibold text-primary">
              <span aria-hidden className="size-1.5 rounded-full bg-primary" />
              {eyebrow}
            </p>
          </Reveal>
        ) : null}

        <Reveal delay={100}>
          <h1 className="max-w-4xl text-3xl leading-[1.1] font-bold text-balance sm:text-5xl sm:leading-[1.05] lg:text-6xl">
            {title}
          </h1>
        </Reveal>

        {text ? (
          <Reveal delay={220}>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">{text}</p>
          </Reveal>
        ) : null}
      </PageContainer>
    </header>
  )
}