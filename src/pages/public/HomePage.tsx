// import { useEffect, useRef, useState } from 'react'
// import { Link } from 'react-router-dom'
// import { ArrowUpRight } from 'lucide-react'

// import heroPoster from '@/assets/main.jpg'
// import heroVideo from '@/assets/ITPLC_clip_v5.mp4'
// import { ButtonLink } from '@/components/shared/ButtonLink'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { IntroLoader } from '@/components/shared/IntroLoader'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { Section } from '@/components/shared/Section'
// import { paths } from '@/app/router/paths'
// import { siteContent } from '@/lib/site-content'

// const tbc = 'To be announced'

// // Plays once per full page load, not every time you navigate back home
// let introPlayed = false

// const steps = [
//   { title: 'Fill in the registration form', body: 'Choose your zone, give your church or branch, and add a parent or guardian’s contact details.' },
//   { title: 'Pay through your zone', body: 'Payment happens outside this website, with your zone.' },
//   { title: 'Get your payment confirmed', body: 'Zone staff confirm that you have paid.' },
// ]

// const eventDetails = [
//   { label: 'Dates', value: siteContent.dates ?? tbc },
//   { label: 'Venue', value: siteContent.venue ?? tbc },
//   { label: 'Who can attend', value: 'Ages 13–35, in three age ranges' },
//   { label: 'Registration', value: 'Online, through your zone' },
// ]

// export default function HomePage() {
//   const [ready, setReady] = useState(introPlayed)
//   const videoRef = useRef<HTMLVideoElement>(null)

//   const handleIntroDone = () => {
//     introPlayed = true
//     setReady(true)
//   }

//   // Start the video only once the intro has cleared, so no footage is missed
//   useEffect(() => {
//     if (ready) videoRef.current?.play().catch(() => {})
//   }, [ready])

//   return (
//     <>
//       {!ready && <IntroLoader onDone={handleIntroDone} />}

//       {/* Hero: full-bleed video, sits behind the floating navbar */}
//       <section className="relative -mt-[84px] flex min-h-svh flex-col overflow-hidden bg-foreground text-white">
//         <video
//           ref={videoRef}
//           src={heroVideo}
//           poster={heroPoster}
//           muted
//           loop
//           playsInline
//           preload="auto"
//           aria-hidden
//           className="absolute inset-0 size-full object-cover"
//         />
//         <div aria-hidden className="absolute inset-0 bg-primary/25 mix-blend-multiply" />
//         <div
//           aria-hidden
//           className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/45 to-foreground/30"
//         />

//         <PageContainer className="relative flex flex-1 flex-col justify-end gap-10 pt-32 pb-8 sm:pb-10">
//           <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-16">
//             <h1 className="text-6xl leading-[0.95] font-bold tracking-tight text-balance sm:text-8xl lg:text-9xl">
//               {siteContent.name}
//             </h1>

//             <div className="max-w-md">
//               <p className="text-base text-white/80 sm:text-lg">
//                 {siteContent.fullName}. Register with your zone and get ready.
//               </p>
//               <div className="mt-6 flex flex-wrap gap-3">
//                 <Link
//                   to={paths.public.register}
//                   className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground transition-colors duration-300 hover:bg-white hover:text-foreground"
//                 >
//                   Register now
//                   <ArrowUpRight
//                     size={16}
//                     className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
//                   />
//                 </Link>
//                 <Link
//                   to={paths.public.about}
//                   className="inline-flex h-12 items-center rounded-full border border-white/60 px-6 font-display text-sm font-semibold text-white transition-colors duration-300 hover:bg-white/15"
//                 >
//                   About the conference
//                 </Link>
//               </div>
//             </div>
//           </div>

//           <dl className="grid gap-px overflow-hidden rounded-3xl border border-white/20 bg-white/20 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4">
//             {eventDetails.map((item) => (
//               <div key={item.label} className="bg-white/10 px-5 py-4">
//                 <dt className="text-xs font-medium tracking-wider text-white/60 uppercase">
//                   {item.label}
//                 </dt>
//                 <dd className="mt-1 font-semibold">{item.value}</dd>
//               </div>
//             ))}
//           </dl>
//         </PageContainer>
//       </section>

//       <Section title="How registration works">
//         <ol className="grid gap-4 md:grid-cols-3">
//           {steps.map((step, index) => (
//             <li key={step.title}>
//               <GlassCard className="h-full">
//                 <span className="font-display text-sm font-bold text-primary">Step {index + 1}</span>
//                 <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
//                 <p className="mt-2 text-muted-foreground">{step.body}</p>
//               </GlassCard>
//             </li>
//           ))}
//         </ol>
//       </Section>

//       <Section>
//         <GlassCard className="flex flex-col items-start gap-5 p-8 sm:flex-row sm:items-center sm:justify-between">
//           <div>
//             <h2 className="text-2xl font-bold">Ready to take part?</h2>
//             <p className="mt-1 text-muted-foreground">Check what you need first, then register.</p>
//           </div>
//           <div className="flex flex-wrap gap-3">
//             <ButtonLink to={paths.public.preparation} variant="glass">
//               See what to prepare
//             </ButtonLink>
//             <ButtonLink to={paths.public.register}>Register now</ButtonLink>
//           </div>
//         </GlassCard>
//       </Section>
//     </>
//   )
// }

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

import heroPoster from '@/assets/main.jpg'
import heroVideo from '@/assets/ITPLC_clip_v5.mp4'
import { IntroLoader } from '@/components/shared/IntroLoader'
import { PageContainer } from '@/components/shared/PageContainer'
import { Section } from '@/components/shared/Section'
import { paths } from '@/app/router/paths'

// Plays once per full page load, not every time you navigate back home
let introPlayed = false

const steps = [
  { title: 'Fill in the form', body: 'Choose your zone, add your church or branch, and a parent or guardian’s contact.' },
  { title: 'Pay through your zone', body: 'Payment happens outside this website, with your zone.' },
  { title: 'Get confirmed', body: 'Zone staff confirm your payment.' },
]

export default function HomePage() {
  const [ready, setReady] = useState(introPlayed)
  const videoRef = useRef<HTMLVideoElement>(null)

  const handleIntroDone = () => {
    introPlayed = true
    setReady(true)
  }

  useEffect(() => {
    if (ready) videoRef.current?.play().catch(() => {})
  }, [ready])

  return (
    <>
      {!ready && <IntroLoader onDone={handleIntroDone} />}

      {/* Section 1: Hero. Video is always the background. Colors are fixed (not theme tokens) so it looks the same in light and dark mode */}
      <section className="relative -mt-[84px] flex min-h-svh flex-col overflow-hidden bg-[#0a0b14] text-white">
        <video
          ref={videoRef}
          src={heroVideo}
          poster={heroPoster}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
          className="absolute inset-0 size-full object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-[#0a0b14]/90 via-[#0a0b14]/40 to-[#0a0b14]/25"
        />

        <PageContainer className="relative flex flex-1 flex-col justify-end pt-32 pb-12 sm:pb-16">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold tracking-wide backdrop-blur-xl">
            <span aria-hidden className="size-2 rounded-full bg-primary" />
            ITYPLC 2027
          </p>

          {/* The date is the headline */}
          <h1 className="mt-6 text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl lg:text-8xl">
            <span className="inline-block rounded-2xl bg-primary px-4 py-1 whitespace-nowrap text-primary-foreground sm:px-6 sm:py-2">
              7th – 12th
            </span>
            <span className="mt-3 block">January 2027</span>
          </h1>

          <p className="mt-6 max-w-xl text-base text-white/80 sm:text-lg">
            The International Teens, Youth, Pastors and Leaders Conference.
            Register online with your zone and get ready.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to={paths.public.register}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground transition-colors duration-300 hover:bg-white hover:text-[#14172b]"
            >
              Register now
              <ArrowUpRight
                size={16}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
            <Link
              to={paths.public.about}
              className="inline-flex h-12 items-center rounded-full border border-white/60 px-6 font-display text-sm font-semibold text-white transition-colors duration-300 hover:bg-white/15"
            >
              About the conference
            </Link>
          </div>
        </PageContainer>
      </section>

      {/* Section 2: white in light mode, black in dark mode */}
      <div className="bg-background text-foreground">
        <Section title="How registration works">
          <ol className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="rounded-3xl border border-border bg-card p-6 text-card-foreground"
              >
                <span className="font-display text-sm font-bold text-primary">
                  Step {index + 1}
                </span>
                <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </Section>
      </div>
    </>
  )
}