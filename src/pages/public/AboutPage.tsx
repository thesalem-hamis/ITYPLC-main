// import { useEffect, useRef, useState } from 'react'
// import type { ReactNode } from 'react'
// import { Link } from 'react-router-dom'
// import { ArrowUpRight } from 'lucide-react'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { HeroHeader } from '@/components/shared/HeroHeader'
// import { Reveal } from '@/components/shared/Reveal'
// import { HandbookDownload } from '@/features/registration/HandbookDownload'
// import { paths } from '@/app/router/paths'
// import aboutVideo from '@/assets/aboutvideo.mp4'

// /* Handbook colour cycle: blue → pink → yellow */
// const BLUE = '#2a45e6'
// const PINK = '#d6168f'
// const YELLOW = '#ffd27a'
// const NAVY = '#14172b'

// const cycle = [
//   { bg: BLUE, fg: '#ffffff' },
//   { bg: PINK, fg: '#ffffff' },
//   { bg: YELLOW, fg: NAVY },
// ]

// const expectations = [
//   {
//     title: 'Revelation and Impartation',
//     body: 'Receive the ministry of the Word and the Holy Spirit, bringing greater understanding of God’s purpose for Teenagers and Youth and equipping you to fulfil your calling in these last days.',
//   },
//   {
//     title: 'Training for Effective Ministry',
//     body: 'Receive divine instructions and practical ministry strategies to reach, win, build and develop Teenagers and Youth, strengthening their participation in the work of the ministry in this Kingdom Era and the end-time harvest.',
//   },
//   {
//     title: 'Equipping for Greater Works',
//     body: 'Be strengthened through the ministry of our dear Man of God Pastor Chris and seasoned ministers of the Gospel, receiving fresh inspiration and increased grace for greater effectiveness in your life and ministry.',
//   },
// ]

// const ageGroups = [
//   { label: 'Teenagers', range: '13–18 years' },
//   { label: 'Youth', range: '19–25 years, 26–35 years and 36-above' },
// ]

// const categories = [
//   'Zonal Managers',
//   'Teens and Youth Church Pastors',
//   'Teens and Youth Coordinators',
//   'TeeVo Club Presidents and Leaders/Executives',
//   'Royalties Fellowship Leaders',
//   'Cell Leaders',
// ]

// const milestones = [
//   {
//     when: '2018',
//     title: 'The inaugural edition',
//     body: 'The first gathering in Lagos welcomed delegates from 50 zones across 20 countries, laying a foundation for successive gatherings.',
//     stat: '2,330 delegates',
//     current: false,
//   },
//   {
//     when: 'January 2026',
//     title: 'A significant milestone',
//     body: 'The January 2026 edition marked a significant milestone in the conference’s growing reach.',
//     stat: '10,000 delegates',
//     current: false,
//   },
//   {
//     when: '7–10 January 2027',
//     title: 'ITPLC 2027: the landmark 10th edition',
//     body: 'Building on this legacy, equipping pastors, leaders, Teenagers and Youth for greater participation in the end-time harvest and preparation for the Lord’s soon return.',
//     stat: 'LoveWorld City, Asese',
//     current: true,
//   },
// ]

// /* Tri-colour bar echoing the handbook's corner decoration */
// function TriBar() {
//   return (
//     <div aria-hidden className="mb-4 flex h-1.5 w-16 overflow-hidden rounded-full">
//       <span className="flex-1" style={{ backgroundColor: BLUE }} />
//       <span className="flex-1" style={{ backgroundColor: PINK }} />
//       <span className="flex-1" style={{ backgroundColor: YELLOW }} />
//     </div>
//   )
// }

// function SectionHeading({ children }: { children: ReactNode }) {
//   return (
//     <Reveal>
//       <TriBar />
//       <h2 className="text-3xl font-extrabold tracking-tight text-primary uppercase sm:text-4xl">{children}</h2>
//     </Reveal>
//   )
// }

// function NumberBadge({ index, size = 'md' }: { index: number; size?: 'md' | 'lg' }) {
//   const c = cycle[index % cycle.length]
//   return (
//     <span
//       aria-hidden
//       className={`grid shrink-0 place-items-center rounded-2xl font-display font-extrabold ${
//         size === 'lg' ? 'size-16 text-2xl' : 'size-12 text-lg'
//       }`}
//       style={{ backgroundColor: c.bg, color: c.fg }}
//     >
//       {String(index + 1).padStart(2, '0')}
//     </span>
//   )
// }

// /**
//  * Lazy, looping video.
//  * - Nothing downloads until the player is near the screen.
//  * - It tries to play WITH sound when it scrolls into view.
//  * - Browsers often block autoplay with sound until the visitor has interacted
//  *   with the page. If that happens it falls back to muted autoplay, and the
//  *   visitor can unmute with the player controls.
//  * - It pauses when scrolled away and resumes when it comes back.
//  */
// function LazyVideo({ src }: { src: string }) {
//   const wrapperRef = useRef<HTMLDivElement>(null)
//   const videoRef = useRef<HTMLVideoElement>(null)
//   const [inView, setInView] = useState(false)

//   function tryPlay() {
//     const video = videoRef.current
//     if (!video) return

//     video.muted = false
//     video.play().catch(() => {
//       // Sound was blocked by the browser, so fall back to muted autoplay
//       video.muted = true
//       video.play().catch(() => {})
//     })
//   }

//   useEffect(() => {
//     const el = wrapperRef.current
//     if (!el) return

//     const observer = new IntersectionObserver(
//       ([entry]) => {
//         if (entry.isIntersecting) {
//           setInView(true)
//           tryPlay()
//         } else {
//           videoRef.current?.pause()
//         }
//       },
//       { rootMargin: '300px 0px', threshold: 0.35 },
//     )

//     observer.observe(el)
//     return () => observer.disconnect()
//   }, [])

//   // First time the video element exists, start it
//   useEffect(() => {
//     if (inView) tryPlay()
//   }, [inView])

//   return (
//     <div ref={wrapperRef} className="aspect-video w-full bg-black">
//       {inView ? (
//         <video
//           ref={videoRef}
//           src={src}
//           controls
//           loop
//           autoPlay
//           playsInline
//           preload="auto"
//           className="size-full object-cover"
//         >
//           Your browser does not support the video tag.
//         </video>
//       ) : null}
//     </div>
//   )
// }

// /* Plain glass card for the video */
// function GlassVideoCard({ children, caption }: { children: ReactNode; caption: string }) {
//   return (
//     <div className="relative mx-auto w-full max-w-xl">
//       <div className="relative overflow-hidden rounded-3xl border border-border bg-card/60 p-3 shadow-xl shadow-foreground/10 backdrop-blur-xl sm:p-4">
//         <div aria-hidden className="mb-3 flex h-1.5 w-14 overflow-hidden rounded-full">
//           <span className="flex-1" style={{ backgroundColor: BLUE }} />
//           <span className="flex-1" style={{ backgroundColor: PINK }} />
//           <span className="flex-1" style={{ backgroundColor: YELLOW }} />
//         </div>

//         <div className="overflow-hidden rounded-2xl border border-border">{children}</div>

//         <p className="mt-3 px-1 text-center text-sm text-muted-foreground">{caption}</p>
//       </div>
//     </div>
//   )
// }

// export default function AboutPage() {
//   return (
//     <>
//       <HeroHeader
//         eyebrow="About ITPLC"
//         title="The 10th Edition: Equipping Teenagers and Youth for the End-Time Harvest"
//         description="ITPLC 2027 marks the landmark 10th edition of the conference, building on successive gatherings dedicated to strengthening pastors and leaders and equipping Teenagers and Youth to fulfil their calling in Christ."
//       />

//       {/* Intro */}
//       <PageContainer className="py-14 sm:py-20">
//         <Reveal>
//           <p className="max-w-3xl text-lg text-muted-foreground sm:text-xl mt-[-50px]">
//             With a consciousness of the Lord’s soon return, this edition highlights the strategic place of Teenagers and
//             Youth in God’s Kingdom agenda: winning souls, establishing young people from different walks of life in the
//             Word and taking the Gospel to their generation.
//           </p>
//         </Reveal>
//       </PageContainer>

//       {/* What is ITPLC */}
//       <section className="border-y border-border bg-muted/50">
//         <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
//           <SectionHeading>What is ITPLC?</SectionHeading>
//           <Reveal delay={150} className="space-y-5 text-lg text-muted-foreground">
//             <p>
//               The{' '}
//               <strong className="text-foreground">
//                 International Teens, Youth Pastors &amp; Leaders Conference (ITPLC) with Pastor Chris
//               </strong>{' '}
//               is a global gathering of pastors, leaders, Teenagers and Youth for the teaching of God’s Word, ministry
//               training and impartation.
//             </p>
//             <p>
//               The conference equips participants with spiritual understanding, practical ministry strategies and renewed
//               commitment to reach, disciple and raise Teenagers and Youth for effective participation in the end-time
//               harvest.
//             </p>
//           </Reveal>
//         </PageContainer>
//       </section>

//       {/* About video: small, centered, in a glass card, just before "What to expect" */}
//       <PageContainer className="pt-14 sm:pt-20">
//         <Reveal>
//           <GlassVideoCard caption="Watch: a glimpse of what awaits you at ITPLC 2027.">
//             <LazyVideo src={aboutVideo} />
//           </GlassVideoCard>
//         </Reveal>
//       </PageContainer>

//       {/* What to expect */}
//       <PageContainer className="py-14 sm:py-20">
//         <SectionHeading>What to expect</SectionHeading>
//         <ol className="mt-10 grid gap-5">
//           {expectations.map((item, index) => (
//             <Reveal
//               as="li"
//               key={item.title}
//               delay={index * 120}
//               className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 text-card-foreground sm:flex-row sm:items-start sm:p-8"
//             >
//               <NumberBadge index={index} size="lg" />
//               <div>
//                 <h3 className="text-xl font-extrabold tracking-tight text-primary uppercase sm:text-2xl">
//                   {item.title}
//                 </h3>
//                 <p className="mt-3 max-w-3xl text-muted-foreground">{item.body}</p>
//               </div>
//             </Reveal>
//           ))}
//         </ol>
//       </PageContainer>

//       {/* Handbook download (gated behind registration) */}
//       <HandbookDownload />

//       {/* Who should attend */}
//       <section className="border-y border-border bg-muted/50">
//         <PageContainer className="py-14 sm:py-20">
//           <SectionHeading>Who should attend?</SectionHeading>
//           <Reveal delay={100}>
//             <p className="mt-6 max-w-3xl text-lg text-muted-foreground">
//               ITPLC 2027 is for all pastors, zonal managers, coordinators and leaders serving in the LoveWorld Ministry
//               of Teens and Youth, alongside delegates nominated by their Church or Zonal leadership.
//             </p>
//           </Reveal>

//           <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
//             {/* Age groups */}
//             <div>
//               <h3 className="font-display text-sm font-bold tracking-wider text-primary uppercase">Age groups</h3>
//               <ul className="mt-4 grid gap-3">
//                 {ageGroups.map((group, index) => (
//                   <Reveal
//                     as="li"
//                     key={group.label}
//                     delay={index * 120}
//                     className="flex items-center gap-4 rounded-2xl border border-border bg-card px-5 py-4"
//                   >
//                     <NumberBadge index={index} />
//                     <div>
//                       <p className="font-bold">{group.label}</p>
//                       <p className="text-muted-foreground">{group.range}</p>
//                     </div>
//                   </Reveal>
//                 ))}
//               </ul>
//             </div>

//             {/* Participation categories: handbook table style */}
//             <div>
//               <h3 className="font-display text-sm font-bold tracking-wider text-primary uppercase">
//                 Participation categories
//               </h3>
//               <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
//                 <div className="bg-primary px-5 py-3 text-sm font-bold tracking-wider text-primary-foreground uppercase">
//                   Category
//                 </div>
//                 <ul className="divide-y divide-border">
//                   {categories.map((category) => (
//                     <li key={category} className="px-5 py-3 font-semibold">
//                       {category}
//                     </li>
//                   ))}
//                   <li className="px-5 py-3">
//                     <span className="font-semibold">Nominated Delegates</span>
//                     <span className="text-muted-foreground">
//                       {' '}
//                       — Teenagers and Youth selected by their Church or Zonal leadership to participate in the
//                       conference.
//                     </span>
//                   </li>
//                 </ul>
//               </div>
//             </div>
//           </div>
//         </PageContainer>
//       </section>

//       {/* Journey */}
//       <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
//         <div>
//           <SectionHeading>The journey so far</SectionHeading>
//           <Reveal delay={100}>
//             <p className="mt-4 font-display text-lg font-bold">From the Inaugural Gathering to a Landmark 10th Edition</p>
//             <div className="mt-5 space-y-4 text-muted-foreground">
//               <p>
//                 Since its inaugural edition in 2018, the International Teens Pastors &amp; Leaders Conference with Pastor
//                 Chris has provided a platform for spiritual impartation, leadership development and ministry training.
//               </p>
//               <p>
//                 Through the years, the conference has advanced in step with the ministry’s direction and agenda,
//                 inspiring greater commitment to the Word, soul winning and effective leadership.
//               </p>
//             </div>
//           </Reveal>
//         </div>

//         <ol className="relative space-y-10 border-l border-border pl-8">
//           {milestones.map((item, index) => (
//             <Reveal as="li" key={item.when} delay={index * 150} className="relative">
//               <span
//                 aria-hidden
//                 className="absolute top-1.5 -left-[39px] size-3 rounded-full"
//                 style={{
//                   backgroundColor: item.current ? PINK : cycle[index % cycle.length].bg,
//                   boxShadow: item.current ? `0 0 0 4px ${PINK}33` : undefined,
//                   opacity: item.current ? 1 : 0.6,
//                 }}
//               />
//               <p className="text-sm font-semibold text-primary">{item.when}</p>
//               <h3 className="mt-1 text-xl font-bold">{item.title}</h3>
//               <p className="mt-2 text-muted-foreground">{item.body}</p>
//               <p
//                 className="mt-3 inline-block rounded-full px-4 py-1.5 text-sm font-bold"
//                 style={{ backgroundColor: cycle[index % cycle.length].bg, color: cycle[index % cycle.length].fg }}
//               >
//                 {item.stat}
//               </p>
//             </Reveal>
//           ))}
//         </ol>
//       </PageContainer>

//       {/* CTA */}
//       <PageContainer className="pb-16 sm:pb-24">
//         <Reveal className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-12">
//           <div className="mb-6 flex h-1.5 w-20 overflow-hidden rounded-full" aria-hidden>
//             <span className="flex-1 bg-white/60" />
//             <span className="flex-1" style={{ backgroundColor: PINK }} />
//             <span className="flex-1" style={{ backgroundColor: YELLOW }} />
//           </div>

//           <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
//             <div className="max-w-2xl">
//               <h2 className="text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
//                 Be part of the landmark 10th edition
//               </h2>
//               <p className="mt-4 text-lg text-primary-foreground/85">
//                 Join pastors, leaders, Teenagers and Youth from around the world for ITPLC 2027 with Pastor Chris. Be
//                 equipped through the Word, training and impartation for greater effectiveness in the end-time harvest.
//               </p>
//               <p className="mt-5 font-display text-lg font-bold" style={{ color: YELLOW }}>
//                 7–10 January 2027 | LoveWorld City, Asese, Nigeria
//               </p>
//             </div>

//             <Link
//               to={paths.public.register}
//               className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 font-display text-sm font-bold text-[#14172b] uppercase transition-colors duration-300 hover:bg-[#14172b] hover:text-white"
//             >
//               Register now
//               <ArrowUpRight
//                 size={16}
//                 className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
//               />
//             </Link>
//           </div>

//           <p className="mt-8 text-xs font-semibold tracking-widest text-primary-foreground/70 uppercase">
//             Be inspired. Be equipped. For greater impact.
//           </p>
//         </Reveal>
//       </PageContainer>
//     </>
//   )
// }



import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { HeroHeader } from '@/components/shared/HeroHeader'
import { Reveal } from '@/components/shared/Reveal'
import { HandbookDownload } from '@/features/registration/HandbookDownload'
import { paths } from '@/app/router/paths'
import aboutVideo from '@/assets/aboutvideo.mp4'

/* Handbook colour cycle: blue → pink → yellow */
const BLUE = '#2a45e6'
const PINK = '#d6168f'
const YELLOW = '#ffd27a'
const NAVY = '#14172b'

const cycle = [
  { bg: BLUE, fg: '#ffffff' },
  { bg: PINK, fg: '#ffffff' },
  { bg: YELLOW, fg: NAVY },
]

const expectations = [
  {
    title: 'Revelation and Impartation',
    body: 'Receive the ministry of the Word and the Holy Spirit, bringing greater understanding of God’s purpose for Teenagers and Youth and equipping you to fulfil your calling in these last days.',
  },
  {
    title: 'Training for Effective Ministry',
    body: 'Receive divine instructions and practical ministry strategies to reach, win, build and develop Teenagers and Youth, strengthening their participation in the work of the ministry in this Kingdom Era and the end-time harvest.',
  },
  {
    title: 'Equipping for Greater Works',
    body: 'Be strengthened through the ministry of our dear Man of God Pastor Chris and seasoned ministers of the Gospel, receiving fresh inspiration and increased grace for greater effectiveness in your life and ministry.',
  },
]

const ageGroups = [
  { label: 'Teenagers', range: '13–18 years' },
  { label: 'Youth', range: '19–25 years, 26–35 years and 36-above' },
]

const categories = [
  'Zonal Managers',
  'Teens and Youth Church Pastors',
  'Loveworld Graduate Network Coordinators/Leaders',
  'Inner City Missions for Youth Coordinators/Leaders',
  'Teens and Youth Coordinators',
  'TeeVo Club Presidents and Leaders/Executives',
  'Royalties Fellowship Leaders',
  'Cell Leaders',
]

const feeCategories = [
  {
    title: 'Zonal Managers',
    roles: [] as string[],
    fee: 25,
    bg: BLUE,
    fg: '#ffffff',
  },
  {
    title: 'LoveWorld Graduate Network Coordinators/Leaders',
    roles: [] as string[],
    fee: 25,
    bg: PINK,
    fg: '#ffffff',
  },
  {
    title: 'Inner City Missions for Youth Coordinators/Leaders',
    roles: [] as string[],
    fee: 25,
    bg: NAVY,
    fg: '#ffffff',
  },
  {
    title: 'Group Pastors & Teens/Youth Church Pastors and Coordinators',
    roles: [
      'Group Pastors',
      'Teens Church Pastors',
      'Youth Church Pastors',
      'Teens Church Coordinators',
      'Youth Church Coordinators',
    ],
    fee: 20,
    bg: YELLOW,
    fg: NAVY,
  },
  {
    title: 'Club & Cell Leaders',
    roles: [
      'TeeVo Club Presidents',
      'Royalties Fellowship Leaders',
      'Cell Leaders',
    ],
    fee: 10,
    bg: '#fbd3ea',
    fg: PINK,
  },
  {
    title: 'Nominated Delegates',
    roles: [] as string[],
    fee: 5,
    bg: '#dbe1ff',
    fg: BLUE,
  },
]

const milestones = [
  {
    when: '2018',
    title: 'The inaugural edition',
    body: 'The first gathering in Lagos welcomed delegates from 50 zones across 20 countries, laying a foundation for successive gatherings.',
    stat: '2,330 delegates',
    current: false,
  },
  {
    when: 'January 2026',
    title: 'A significant milestone',
    body: 'The January 2026 edition marked a significant milestone in the conference’s growing reach.',
    stat: '10,000 delegates',
    current: false,
  },
  {
    when: '7–10 January 2027',
    title: 'ITYPLC 2027: the landmark 10th edition',
    body: 'Building on this legacy, equipping pastors, leaders, Teenagers and Youth for greater participation in the end-time harvest and preparation for the Lord’s soon return.',
    stat: 'LoveWorld City, Asese',
    current: true,
  },
]

/* Tri-colour bar echoing the handbook's corner decoration */
function TriBar() {
  return (
    <div
      aria-hidden
      className="mb-4 flex h-1.5 w-16 overflow-hidden rounded-full"
    >
      <span className="flex-1" style={{ backgroundColor: BLUE }} />
      <span className="flex-1" style={{ backgroundColor: PINK }} />
      <span className="flex-1" style={{ backgroundColor: YELLOW }} />
    </div>
  )
}

function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <Reveal>
      <TriBar />
      <h2 className="text-3xl font-extrabold tracking-tight text-primary uppercase sm:text-4xl">
        {children}
      </h2>
    </Reveal>
  )
}

function NumberBadge({
  index,
  size = 'md',
}: {
  index: number
  size?: 'md' | 'lg'
}) {
  const c = cycle[index % cycle.length]

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-2xl font-display font-extrabold ${
        size === 'lg' ? 'size-16 text-2xl' : 'size-12 text-lg'
      }`}
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      {String(index + 1).padStart(2, '0')}
    </span>
  )
}

/**
 * Lazy, looping video.
 * - Nothing downloads until the player is near the screen.
 * - It tries to play WITH sound when it scrolls into view.
 * - Browsers often block autoplay with sound until the visitor has interacted
 *   with the page. If that happens it falls back to muted autoplay.
 * - It pauses when scrolled away and resumes when it comes back.
 */
function LazyVideo({ src }: { src: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [inView, setInView] = useState(false)

  function tryPlay() {
    const video = videoRef.current
    if (!video) return

    video.muted = false

    video.play().catch(() => {
      video.muted = true
      video.play().catch(() => {})
    })
  }

  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          tryPlay()
        } else {
          videoRef.current?.pause()
        }
      },
      { rootMargin: '300px 0px', threshold: 0.35 },
    )

    observer.observe(el)

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (inView) tryPlay()
  }, [inView])

  return (
    <div ref={wrapperRef} className="aspect-video w-full bg-black">
      {inView ? (
        <video
          ref={videoRef}
          src={src}
          controls
          loop
          autoPlay
          playsInline
          preload="auto"
          className="size-full object-cover"
        >
          Your browser does not support the video tag.
        </video>
      ) : null}
    </div>
  )
}

/* Plain glass card for the video */
function GlassVideoCard({
  children,
  caption,
}: {
  children: ReactNode
  caption: string
}) {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card/60 p-3 shadow-xl shadow-foreground/10 backdrop-blur-xl sm:p-4">
        <div
          aria-hidden
          className="mb-3 flex h-1.5 w-14 overflow-hidden rounded-full"
        >
          <span className="flex-1" style={{ backgroundColor: BLUE }} />
          <span className="flex-1" style={{ backgroundColor: PINK }} />
          <span className="flex-1" style={{ backgroundColor: YELLOW }} />
        </div>

        <div className="overflow-hidden rounded-2xl border border-border">
          {children}
        </div>

        <p className="mt-3 px-1 text-center text-sm text-muted-foreground">
          {caption}
        </p>
      </div>
    </div>
  )
}

export default function AboutPage() {
  return (
    <>
      <HeroHeader
        eyebrow="About ITYPLC"
        title="The 10th Edition: Equipping Teenagers and Youth for the End-Time Harvest"
        description="ITYPLC 2027 marks the landmark 10th edition of the conference, building on successive gatherings dedicated to strengthening pastors and leaders and equipping Teenagers and Youth to fulfil their calling in Christ."
      />

      {/* Intro */}
      <PageContainer className="py-14 sm:py-20">
        <Reveal>
          <p className="mt-[-50px] max-w-3xl text-lg text-muted-foreground sm:text-xl">
            With a consciousness of the Lord’s soon return, this edition
            highlights the strategic place of Teenagers and Youth in God’s
            Kingdom agenda: winning souls, establishing young people from
            different walks of life in the Word and taking the Gospel to
            their generation.
          </p>
        </Reveal>
      </PageContainer>

      {/* What is ITPLC */}
      <section className="border-y border-border bg-muted/50">
        <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <SectionHeading>What is ITYPLC?</SectionHeading>

          <Reveal
            delay={150}
            className="space-y-5 text-lg text-muted-foreground"
          >
            <p>
              The{' '}
              <strong className="text-foreground">
                International Teens, Youth Pastors &amp; Leaders Conference
                (ITYPLC) with Pastor Chris
              </strong>{' '}
              is a global gathering of pastors, leaders, Teenagers and Youth
              for the teaching of God’s Word, ministry training and
              impartation.
            </p>

            <p>
              The conference equips participants with spiritual
              understanding, practical ministry strategies and renewed
              commitment to reach, disciple and raise Teenagers and Youth
              for effective participation in the end-time harvest.
            </p>
          </Reveal>
        </PageContainer>
      </section>

      {/* About video */}
      <PageContainer className="pt-14 sm:pt-20">
        <Reveal>
          <GlassVideoCard caption="Watch: a glimpse of what awaits you at ITYPLC 2027.">
            <LazyVideo src={aboutVideo} />
          </GlassVideoCard>
        </Reveal>
      </PageContainer>

      {/* What to expect */}
      <PageContainer className="py-14 sm:py-20">
        <SectionHeading>What to expect</SectionHeading>

        <ol className="mt-10 grid gap-5">
          {expectations.map((item, index) => (
            <Reveal
              as="li"
              key={item.title}
              delay={index * 120}
              className="flex flex-col gap-5 rounded-3xl border border-border bg-card p-6 text-card-foreground sm:flex-row sm:items-start sm:p-8"
            >
              <NumberBadge index={index} size="lg" />

              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-primary uppercase sm:text-2xl">
                  {item.title}
                </h3>

                <p className="mt-3 max-w-3xl text-muted-foreground">
                  {item.body}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </PageContainer>

      {/* Handbook download */}
      <HandbookDownload />

      {/* Who should attend */}
      <section className="border-y border-border bg-muted/50">
        <PageContainer className="py-14 sm:py-20">
          <SectionHeading>Who should attend?</SectionHeading>

          <Reveal delay={100}>
            <p className="mt-6 max-w-3xl text-lg text-muted-foreground">
              ITYPLC 2027 is for all pastors, zonal managers, coordinators
              and leaders serving in the LoveWorld Ministry of Teens and
              Youth, alongside delegates nominated by their Church or Zonal
              leadership.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.4fr]">
            {/* Age groups */}
            <div>
              <h3 className="font-display text-sm font-bold tracking-wider text-primary uppercase">
                Age groups
              </h3>

              <ul className="mt-4 grid gap-3">
                {ageGroups.map((group, index) => (
                  <Reveal
                    as="li"
                    key={group.label}
                    delay={index * 120}
                    className="flex items-center gap-4 rounded-2xl border border-border bg-card px-5 py-4"
                  >
                    <NumberBadge index={index} />

                    <div className="min-w-0">
                      <p className="font-bold">{group.label}</p>
                      <p className="text-muted-foreground">{group.range}</p>
                    </div>
                  </Reveal>
                ))}
              </ul>
            </div>

            {/* Participation categories */}
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold tracking-wider text-primary uppercase">
                Participation categories
              </h3>

              <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
                <div className="bg-primary px-5 py-3 text-sm font-bold tracking-wider text-primary-foreground uppercase">
                  Category
                </div>

                <ul className="divide-y divide-border">
                  {categories.map((category) => (
                    <li
                      key={category}
                      className="break-words px-5 py-3 font-semibold"
                    >
                      {category}
                    </li>
                  ))}

                  <li className="px-5 py-3">
                    <span className="font-semibold">
                      Nominated Delegates
                    </span>

                    <span className="text-muted-foreground">
                      {' '}
                      — Teenagers and Youth selected by their Church or
                      Zonal leadership to participate in the conference.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Registration categories */}
      <PageContainer className="py-12 sm:py-20">
        <Reveal>
          <TriBar />

          <h2 className="max-w-4xl text-2xl leading-tight font-extrabold tracking-tight text-primary uppercase sm:text-4xl">
            Registration categories for ITYPLC January 2027
          </h2>
        </Reveal>

        <ul className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:gap-5 md:grid-cols-2">
          {feeCategories.map((item, index) => (
            <Reveal
              as="li"
              key={item.title}
              delay={index * 120}
              className="min-w-0"
            >
              <div className="relative flex min-h-36 w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-md shadow-foreground/5 sm:min-h-44">

                {/* Fee stub */}
                <div
                  className="flex w-24 shrink-0 flex-col items-center justify-center px-2 py-5 text-center sm:w-36"
                  style={{
                    backgroundColor: item.bg,
                    color: item.fg,
                  }}
                >
                  <span className="font-display text-5xl leading-none font-extrabold tracking-tight sm:text-7xl">
                    {item.fee}
                  </span>

                  <span className="mt-2 text-[10px] font-bold tracking-widest uppercase sm:text-xs">
                    Espees
                  </span>
                </div>

                {/* Perforation */}
                <div
                  aria-hidden
                  className="w-0 shrink-0 border-l-2 border-dashed border-border"
                />

                {/* Ticket notches */}
                <span
                  aria-hidden
                  className="absolute -top-3 left-24 size-6 -translate-x-1/2 rounded-full border border-border bg-background sm:left-36"
                />

                <span
                  aria-hidden
                  className="absolute -bottom-3 left-24 size-6 -translate-x-1/2 rounded-full border border-border bg-background sm:left-36"
                />

                {/* Ticket body */}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-5 p-3.5 sm:p-6">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold tracking-widest text-muted-foreground uppercase sm:text-xs">
                      ITYPLC 2027
                    </p>

                    <h3 className="mt-2 text-base leading-snug font-extrabold text-primary uppercase break-words sm:text-lg">
                      {item.title}
                    </h3>

                    {item.roles.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs leading-relaxed font-semibold text-muted-foreground sm:text-sm">
                        {item.roles.map((role) => (
                          <li key={role} className="break-words">
                            • {role}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Registration fee footer */}
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <span className="text-[9px] font-bold tracking-widest text-muted-foreground uppercase sm:text-xs">
                      Registration Fee
                    </span>

                    <span
                      aria-hidden
                      className="flex h-1.5 w-10 shrink-0 overflow-hidden rounded-full sm:w-12"
                    >
                      <span
                        className="flex-1"
                        style={{ backgroundColor: BLUE }}
                      />
                      <span
                        className="flex-1"
                        style={{ backgroundColor: PINK }}
                      />
                      <span
                        className="flex-1"
                        style={{ backgroundColor: YELLOW }}
                      />
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      </PageContainer>

      {/* Journey */}
      <PageContainer className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <div>
          <SectionHeading>The journey so far</SectionHeading>

          <Reveal delay={100}>
            <p className="mt-4 font-display text-lg font-bold">
              From the Inaugural Gathering to a Landmark 10th Edition
            </p>

            <div className="mt-5 space-y-4 text-muted-foreground">
              <p>
                Since its inaugural edition in 2018, the International Teens
                Pastors &amp; Leaders Conference with Pastor Chris has
                provided a platform for spiritual impartation, leadership
                development and ministry training.
              </p>

              <p>
                Through the years, the conference has advanced in step with
                the ministry’s direction and agenda, inspiring greater
                commitment to the Word, soul winning and effective
                leadership.
              </p>
            </div>
          </Reveal>
        </div>

        <ol className="relative space-y-10 border-l border-border pl-8">
          {milestones.map((item, index) => (
            <Reveal
              as="li"
              key={item.when}
              delay={index * 150}
              className="relative"
            >
              <span
                aria-hidden
                className="absolute top-1.5 -left-[39px] size-3 rounded-full"
                style={{
                  backgroundColor: item.current
                    ? PINK
                    : cycle[index % cycle.length].bg,
                  boxShadow: item.current
                    ? `0 0 0 4px ${PINK}33`
                    : undefined,
                  opacity: item.current ? 1 : 0.6,
                }}
              />

              <p className="text-sm font-semibold text-primary">
                {item.when}
              </p>

              <h3 className="mt-1 text-xl font-bold">{item.title}</h3>

              <p className="mt-2 text-muted-foreground">{item.body}</p>

              <p
                className="mt-3 inline-block rounded-full px-4 py-1.5 text-sm font-bold"
                style={{
                  backgroundColor: cycle[index % cycle.length].bg,
                  color: cycle[index % cycle.length].fg,
                }}
              >
                {item.stat}
              </p>
            </Reveal>
          ))}
        </ol>
      </PageContainer>

      {/* CTA */}
      <PageContainer className="pb-16 sm:pb-24">
        <Reveal className="rounded-3xl bg-primary p-8 text-primary-foreground sm:p-12">
          <div
            className="mb-6 flex h-1.5 w-20 overflow-hidden rounded-full"
            aria-hidden
          >
            <span className="flex-1 bg-white/60" />
            <span
              className="flex-1"
              style={{ backgroundColor: PINK }}
            />
            <span
              className="flex-1"
              style={{ backgroundColor: YELLOW }}
            />
          </div>

          <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
                Be part of the landmark 10th edition
              </h2>

              <p className="mt-4 text-lg text-primary-foreground/85">
                Join pastors, leaders, Teenagers and Youth from around the
                world for ITYPLC 2027 with Pastor Chris. Be equipped through
                the Word, training and impartation for greater
                effectiveness in the end-time harvest.
              </p>

              <p
                className="mt-5 font-display text-lg font-bold"
                style={{ color: YELLOW }}
              >
                7–10 January 2027 | LoveWorld City, Asese, Nigeria
              </p>
            </div>

            <Link
              to={paths.public.register}
              className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-white px-6 font-display text-sm font-bold text-[#14172b] uppercase transition-colors duration-300 hover:bg-[#14172b] hover:text-white"
            >
              Register now

              <ArrowUpRight
                size={16}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          <p className="mt-8 text-xs font-semibold tracking-widest text-primary-foreground/70 uppercase">
            Be inspired. Be equipped. For greater impact.
          </p>
        </Reveal>
      </PageContainer>
    </>
  )
}
