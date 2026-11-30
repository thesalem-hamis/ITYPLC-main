// import { useEffect, useRef, useState } from 'react'
// import { Link } from 'react-router-dom'
// import { ArrowUpRight } from 'lucide-react'

// import heroPoster from '@/assets/main.jpg'
// import heroVideo from '@/assets/ITPLC_clip_v5.mp4'
// import { IntroLoader } from '@/components/shared/IntroLoader'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { Section } from '@/components/shared/Section'
// import { paths } from '@/app/router/paths'

// // Plays once per full page load, not every time you navigate back home
// let introPlayed = false

// const steps = [
//   { title: 'Fill in the form', body: 'Choose your zone, add your church or branch, and a parent or guardian’s contact.' },
//   { title: 'Pay through your zone', body: 'Payment happens outside this website, with your zone.' },
//   { title: 'Get confirmed', body: 'Zone staff confirm your payment.' },
// ]

// export default function HomePage() {
//   const [ready, setReady] = useState(introPlayed)
//   const videoRef = useRef<HTMLVideoElement>(null)

//   const handleIntroDone = () => {
//     introPlayed = true
//     setReady(true)
//   }

//   useEffect(() => {
//     if (ready) videoRef.current?.play().catch(() => {})
//   }, [ready])

//   return (
//     <>
//       {!ready && <IntroLoader onDone={handleIntroDone} />}

//       {/* Section 1: Hero. Video is always the background. Colors are fixed (not theme tokens) so it looks the same in light and dark mode */}
//       <section className="relative -mt-[84px] flex min-h-svh flex-col overflow-hidden bg-[#0a0b14] text-white">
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
//         <div
//           aria-hidden
//           className="absolute inset-0 bg-gradient-to-t from-[#0a0b14]/90 via-[#0a0b14]/40 to-[#0a0b14]/25"
//         />

//         <PageContainer className="relative flex flex-1 flex-col justify-end pt-32 pb-12 sm:pb-16">
//           <p className="inline-flex w-fit items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold tracking-wide backdrop-blur-xl">
//             <span aria-hidden className="size-2 rounded-full bg-primary" />
//             ITYPLC 2027
//           </p>

//           {/* The date is the headline */}
//           <h1 className="mt-6 text-5xl leading-[1.05] font-bold tracking-tight sm:text-7xl lg:text-8xl">
//             <span className="inline-block rounded-2xl bg-primary px-4 py-1 whitespace-nowrap text-primary-foreground sm:px-6 sm:py-2">
//               7th – 12th
//             </span>
//             <span className="mt-3 block">January 2027</span>
//           </h1>

//           <p className="mt-6 max-w-xl text-base text-white/80 sm:text-lg">
//             The International Teens, Youth, Pastors and Leaders Conference.
//             Register online with your zone and get ready.
//           </p>

//           <div className="mt-8 flex flex-wrap gap-3">
//             <Link
//               to={paths.public.register}
//               className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground transition-colors duration-300 hover:bg-white hover:text-[#14172b]"
//             >
//               Register now
//               <ArrowUpRight
//                 size={16}
//                 className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
//               />
//             </Link>
//             <Link
//               to={paths.public.about}
//               className="inline-flex h-12 items-center rounded-full border border-white/60 px-6 font-display text-sm font-semibold text-white transition-colors duration-300 hover:bg-white/15"
//             >
//               About the conference
//             </Link>
//           </div>
//         </PageContainer>
//       </section>

//       {/* Section 2: white in light mode, black in dark mode */}
//       <div className="bg-background text-foreground">
//         <Section title="How registration works">
//           <ol className="grid gap-4 md:grid-cols-3">
//             {steps.map((step, index) => (
//               <li
//                 key={step.title}
//                 className="rounded-3xl border border-border bg-card p-6 text-card-foreground"
//               >
//                 <span className="font-display text-sm font-bold text-primary">
//                   Step {index + 1}
//                 </span>
//                 <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
//                 <p className="mt-2 text-muted-foreground">{step.body}</p>
//               </li>
//             ))}
//           </ol>
//         </Section>
//       </div>
//     </>
//   )
// }


// import { useEffect, useRef, useState } from 'react'
// import type { ReactNode } from 'react'
// import { Link } from 'react-router-dom'
// import { ArrowUpRight } from 'lucide-react'

// import heroPoster from '@/assets/main.jpg'
// import heroVideo from '@/assets/ITPLC_clip_v5.mp4'
// import { IntroLoader } from '@/components/shared/IntroLoader'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { Section } from '@/components/shared/Section'
// import { paths } from '@/app/router/paths'

// // Plays once per full page load, not every time you navigate back home
// let introPlayed = false

// // Conference starts 7 January 2027 (Nigeria time, UTC+1)
// const EVENT_START = new Date('2027-01-07T00:00:00+01:00').getTime()

// const steps: { title: string; body: ReactNode }[] = [
//   { title: 'Fill in the form', body: 'Choose your zone, add your church or branch, and a parent or guardian’s contact.' },
//   {
//     title: 'Pay through your zone',
//     body: 'Complete your registration and payment through your Zone or Ministry Centre.',
//   },
//   {
//     title: 'Get confirmed',
//     body: (
//       <>
//         Once you’re confirmed, get ready with the{' '}
//         <Link to={paths.public.about} className="font-semibold text-primary underline underline-offset-4">
//           Delegates’ Handbook
//         </Link>
//         . See you there!
//       </>
//     ),
//   },
// ]

// function useCountdown(target: number) {
//   const [now, setNow] = useState(() => Date.now())

//   useEffect(() => {
//     const id = window.setInterval(() => setNow(Date.now()), 1000)
//     return () => window.clearInterval(id)
//   }, [])

//   const diff = Math.max(0, target - now)
//   const totalSeconds = Math.floor(diff / 1000)

//   return {
//     done: diff === 0,
//     days: Math.floor(totalSeconds / 86400),
//     hours: Math.floor((totalSeconds % 86400) / 3600),
//     minutes: Math.floor((totalSeconds % 3600) / 60),
//     seconds: totalSeconds % 60,
//   }
// }

// function Countdown() {
//   const { done, days, hours, minutes, seconds } = useCountdown(EVENT_START)

//   const units = [
//     { label: 'Days', value: days },
//     { label: 'Hours', value: hours },
//     { label: 'Minutes', value: minutes },
//     { label: 'Seconds', value: seconds },
//   ]

//   return (
//     <div className="mt-6 sm:mt-8">
//       <p className="text-center font-display text-xs font-bold tracking-widest text-white/90 uppercase sm:text-left sm:text-sm">
//         {done ? 'ITYPLC 2027 is here' : 'Countdown to ITYPLC 2027'}
//       </p>

//       {done ? null : (
//         <div
//           role="timer"
//           aria-label="Time left until ITYPLC 2027"
//           className="mt-3 grid max-w-2xl grid-cols-4 gap-2 sm:gap-4"
//         >
//           {units.map((unit) => (
//             <div
//               key={unit.label}
//               className="rounded-2xl bg-primary px-1 py-3 text-center text-primary-foreground sm:py-4"
//             >
//               <p className="font-display text-2xl leading-none font-extrabold tabular-nums sm:text-4xl lg:text-5xl">
//                 {String(unit.value).padStart(2, '0')}
//               </p>
//               <p className="mt-1.5 text-[10px] font-bold tracking-widest uppercase sm:text-xs">{unit.label}</p>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>
//   )
// }

// export default function HomePage() {
//   const [ready, setReady] = useState(introPlayed)
//   const videoRef = useRef<HTMLVideoElement>(null)

//   const handleIntroDone = () => {
//     introPlayed = true
//     setReady(true)
//   }

//   useEffect(() => {
//     if (ready) videoRef.current?.play().catch(() => {})
//   }, [ready])

//   return (
//     <>
//       {!ready && <IntroLoader onDone={handleIntroDone} />}

//       {/* Section 1: Hero. Video is always the background. Colors are fixed (not theme tokens) so it looks the same in light and dark mode */}
//       <section className="relative -mt-[84px] flex min-h-svh flex-col overflow-hidden bg-[#0a0b14] text-white">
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
//         <div
//           aria-hidden
//           className="absolute inset-0 bg-gradient-to-t from-[#0a0b14]/90 via-[#0a0b14]/40 to-[#0a0b14]/25"
//         />

//         {/* Content is pinned to the bottom. On desktop, sm:pt-[45svh] keeps it starting around the halfway point, like mobile */}
//         <PageContainer className="relative flex flex-1 flex-col justify-end pt-32 pb-6 sm:pt-[45svh] sm:pb-12">
//           {/* White glowing line */}
//           <p
//             className="text-xs font-semibold tracking-wide text-white sm:text-base"
//             style={{
//               textShadow:
//                 '0 0 6px rgba(255,255,255,0.9), 0 0 14px rgba(255,255,255,0.6), 0 0 28px rgba(255,255,255,0.4)',
//             }}
//           >
//             ITYPLC 2027 <span aria-hidden className="mx-1 text-white">|</span>
//             LoveWorld City, Asese, Ogun State, Nigeria
//           </p>

//           {/* The date is the headline */}
//           <h1 className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-4xl leading-[1.05] font-bold tracking-tight sm:mt-5 sm:text-6xl lg:text-7xl">
//             <span className="inline-block rounded-xl bg-primary px-3 py-1 whitespace-nowrap text-primary-foreground sm:rounded-2xl sm:px-6 sm:py-2">
//               7th – 10th
//             </span>
//             <span>January 2027</span>
//           </h1>

//           <p className="mt-3 max-w-xl text-sm text-white/80 sm:mt-5 sm:text-lg">
//             The International Teens, Youth, Pastors and Leaders Conference.
//             Register online with your zone and get ready.
//           </p>

//           {/* Register button: centered on mobile, left on larger screens */}
//           <div className="mt-5 flex justify-center sm:mt-6 sm:justify-start">
//             <Link
//               to={paths.public.register}
//               className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-8 font-display text-sm font-bold whitespace-nowrap text-primary-foreground transition-colors duration-300 hover:bg-white hover:text-[#14172b] sm:h-12 sm:px-6"
//             >
//               Register now
//               <ArrowUpRight
//                 size={16}
//                 className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
//               />
//             </Link>
//           </div>

//           {/* Countdown, inside the hero */}
//           <Countdown />
//         </PageContainer>
//       </section>

//       {/* Section 2: white in light mode, black in dark mode */}
//       <div className="bg-background text-foreground">
//         <Section title="How registration works">
//           <ol className="grid gap-4 md:grid-cols-3">
//             {steps.map((step, index) => (
//               <li
//                 key={step.title}
//                 className="rounded-3xl border border-border bg-card p-6 text-card-foreground"
//               >
//                 <span className="font-display text-sm font-bold text-primary">
//                   Step {index + 1}
//                 </span>
//                 <h3 className="mt-2 text-lg font-bold">{step.title}</h3>
//                 <p className="mt-2 text-muted-foreground">{step.body}</p>
//               </li>
//             ))}
//           </ol>

//           {/* About link, under the steps (same look as the Register button) */}
//           <div className="mt-8 flex justify-center sm:justify-start">
//             <Link
//               to={paths.public.about}
//               className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold whitespace-nowrap text-primary-foreground transition-colors duration-300 hover:bg-primary/90"
//             >
//               About the conference
//               <ArrowUpRight
//                 size={16}
//                 className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
//               />
//             </Link>
//           </div>
//         </Section>
//       </div>
//     </>
//   )
// }


import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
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

// Conference starts 7 January 2027 (Nigeria time, UTC+1)
const EVENT_START = new Date('2027-01-07T00:00:00+01:00').getTime()

const steps: { title: string; body: ReactNode }[] = [
  {
    title: 'Fill in the form',
    body: 'Choose your zone, add your church or branch, and a parent or guardian’s contact.',
  },
  {
    title: 'Pay through your zone',
    body: 'Complete your registration and payment through your Zone or Ministry Centre.',
  },
  {
    title: 'Get confirmed',
    body: (
      <>
        Once you’re confirmed, get ready with the{' '}
        <Link
          to={paths.public.about}
          className="font-semibold text-primary underline underline-offset-4"
        >
          Delegates’ Handbook
        </Link>
        . See you there!
      </>
    ),
  },
]

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const diff = Math.max(0, target - now)
  const totalSeconds = Math.floor(diff / 1000)

  return {
    done: diff === 0,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
}

function Countdown() {
  const { done, days, hours, minutes, seconds } = useCountdown(EVENT_START)

  const units = [
    { label: 'Days', value: days },
    { label: 'Hours', value: hours },
    { label: 'Minutes', value: minutes },
    { label: 'Seconds', value: seconds },
  ]

  return (
    <div className="mt-6 sm:mt-8">
      <p className="text-center font-display text-xs font-bold tracking-widest text-white/90 uppercase sm:text-left sm:text-sm">
        {done ? 'ITYPLC 2027 is here' : 'Countdown to ITYPLC 2027'}
      </p>

      {done ? null : (
        <div
          role="timer"
          aria-label="Time left until ITYPLC 2027"
          className="mt-3 grid max-w-2xl grid-cols-4 gap-2 sm:gap-4"
        >
          {units.map((unit) => (
            <div
              key={unit.label}
              className="rounded-2xl bg-primary px-1 py-3 text-center text-primary-foreground sm:py-4"
            >
              <p className="font-display text-2xl leading-none font-extrabold tabular-nums sm:text-4xl lg:text-5xl">
                {String(unit.value).padStart(2, '0')}
              </p>
              <p className="mt-1.5 text-[10px] font-bold tracking-widest uppercase sm:text-xs">
                {unit.label}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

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

      {/* Section 1: Hero */}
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

        <PageContainer className="relative flex flex-1 flex-col justify-end pt-32 pb-2 sm:pt-[45svh] sm:pb-12">

          {/* Simple location text - no glass background */}
          <p
            className="inline-flex w-fit max-w-full items-center gap-1.5 text-[10px] leading-snug font-semibold tracking-wide text-white sm:gap-2 sm:text-sm"
            style={{ textShadow: '0 0 8px rgba(255,255,255,0.35)' }}
          >
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full bg-primary"
            />

            <span className="whitespace-nowrap">
              ITYPLC 2027
              <span aria-hidden className="mx-1 text-white/60">
                |
              </span>
              LoveWorld City, Asese, Ogun State, Nigeria
            </span>
          </p>

          {/* Event date */}
          <h1 className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-4xl leading-[1.05] font-bold tracking-tight sm:mt-5 sm:text-6xl lg:text-7xl">
            <span className="inline-block rounded-xl bg-primary px-3 py-1 whitespace-nowrap text-primary-foreground sm:rounded-2xl sm:px-6 sm:py-2">
              7th – 10th
            </span>
            <span>January 2027</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm text-white/80 sm:mt-5 sm:text-lg">
            The International Teens, Youth, Pastors and Leaders Conference.
            Register online with your zone and get ready.
          </p>

          {/* Register button */}
          <div className="mt-5 flex justify-center sm:mt-6 sm:justify-start">
            <Link
              to={paths.public.register}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-8 font-display text-sm font-bold whitespace-nowrap text-primary-foreground transition-colors duration-300 hover:bg-white hover:text-[#14172b] sm:h-12 sm:px-6"
            >
              Register now
              <ArrowUpRight
                size={16}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>

          {/* Countdown */}
          <Countdown />
        </PageContainer>
      </section>

      {/* Section 2: Registration information */}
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

          {/* About conference button */}
          <div className="mt-8 flex justify-center sm:justify-start">
            <Link
              to={paths.public.about}
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold whitespace-nowrap text-primary-foreground transition-colors duration-300 hover:bg-primary/90"
            >
              About the conference
              <ArrowUpRight
                size={16}
                className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </Link>
          </div>
        </Section>
      </div>
    </>
  )
}
