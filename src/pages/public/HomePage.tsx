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
//   {
//     title: 'Fill in the form',
//     body: 'Choose your zone, add your church or branch, and a parent or guardian’s contact.',
//   },
//   {
//     title: 'Pay through your zone',
//     body: 'Complete your registration and payment through your Zone or Ministry Centre.',
//   },
//   {
//     title: 'Get confirmed',
//     body: (
//       <>
//         Once you’re confirmed, get ready with the{' '}
//         <Link
//           to={paths.public.about}
//           className="font-semibold text-primary underline underline-offset-4"
//         >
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
//         {done ? 'ITPLC 2027 is here' : 'Countdown to ITPLC 2027'}
//       </p>

//       {done ? null : (
//         <div
//           role="timer"
//           aria-label="Time left until ITPLC 2027"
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
//               <p className="mt-1.5 text-[10px] font-bold tracking-widest uppercase sm:text-xs">
//                 {unit.label}
//               </p>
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

//       {/* Section 1: Hero */}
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

//         <PageContainer className="relative flex flex-1 flex-col justify-end pt-32 pb-2 sm:pt-[45svh] sm:pb-12">

//           {/* Simple location text - no glass background */}
//           <p
//             className="inline-flex w-fit max-w-full items-center gap-1.5 text-[10px] leading-snug font-semibold tracking-wide text-white sm:gap-2 sm:text-sm"
//             style={{ textShadow: '0 0 8px rgba(255,255,255,0.35)' }}
//           >
//             <span
//               aria-hidden
//               className="size-2 shrink-0 rounded-full bg-primary"
//             />

//             <span className="whitespace-nowrap">
//               ITPLC 2027
//               <span aria-hidden className="mx-1 text-white/60">
//                 |
//               </span>
//               LoveWorld City, Asese, Ogun State, Nigeria
//             </span>
//           </p>

//           {/* Event date */}
//           <h1 className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-4xl leading-[1.05] font-bold tracking-tight sm:mt-5 sm:text-6xl lg:text-7xl">
//             <span className="inline-block rounded-xl bg-[#d6168f] px-3 py-1 whitespace-nowrap text-primary-foreground sm:rounded-2xl sm:px-6 sm:py-2">
//               7th – 10th
//             </span>
//             <span>January 2027</span>
//           </h1>

//           <p className="mt-3 max-w-xl text-sm text-white/80 sm:mt-5 sm:text-lg">
//             The International Teens, Youth, Pastors and Leaders Conference.
//             Register online with your zone and get ready.
//           </p>

//           {/* Register button */}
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

//           {/* Countdown */}
//           <Countdown />
//         </PageContainer>
//       </section>

//       {/* Section 2: Registration information */}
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

//           {/* About conference button */}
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

const steps: { title: string; body: string }[] = [
  {
    title: 'Complete Your Registration',
    body: 'Fill in the registration form with your correct personal details, Zone or Ministry Centre, and Church or Chapter. For delegates under 18, a parent’s or guardian’s email address and phone number are required.',
  },
  {
    title: 'Make Payment Through Your Zone',
    body: 'Follow the payment instructions provided by your Zonal Manager or designated registration coordinator. All payments are coordinated centrally through your Zone or Ministry Centre.',
  },
  {
    title: 'Receive Your Conference QR Code',
    body: 'Once your payment has been received and confirmed by the Super Admin, your conference QR code will be issued. Please save it for accreditation at the conference.',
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
            <span className="inline-block rounded-xl bg-[#d6168f] px-3 py-1 whitespace-nowrap text-primary-foreground sm:rounded-2xl sm:px-6 sm:py-2">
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
        <Section title="How Registration Works">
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