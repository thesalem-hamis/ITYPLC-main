import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { PageHeader } from '@/components/shared/PageHeader'

// Every image placed in src/assets/gallery/ shows up here automatically.
// Upper-case extensions are included because the match is case-sensitive.
const modules = import.meta.glob(
  '/src/assets/gallery/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
) as Record<string, string>

const photos = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, src]) => src)

/* ------------------------------------------------------------------ */
/* Highlights (auto-scrolling columns)                                 */
/* ------------------------------------------------------------------ */

type ColumnItem =
  | { kind: 'photo'; index: number }
  | { kind: 'text'; text: string; tone: string }

const MARQUEE_COUNT = 15
const MIN_PHOTOS_FOR_MARQUEE = 6

const textCards = [
  { text: 'Be inspired.', tone: 'bg-primary text-primary-foreground', after: 1 },
  { text: 'Be equipped.', tone: 'bg-[#d6168f] text-white', after: 2 },
  { text: 'For greater impact.', tone: 'bg-[#ffd27a] text-neutral-900', after: 1 },
]

const columnMotion = [
  { direction: 'up', duration: 80 },
  { direction: 'down', duration: 95 },
  { direction: 'up', duration: 85 },
] as const

const aspects = ['aspect-[4/5]', 'aspect-square', 'aspect-[3/4]', 'aspect-[5/6]']

const marqueeColumns: ColumnItem[][] = Array.from({ length: 3 }, (_, column) => {
  const items: ColumnItem[] = photos
    .slice(0, MARQUEE_COUNT)
    .map((_, index) => index)
    .filter((index) => index % 3 === column)
    .map((index) => ({ kind: 'photo', index }))

  const card = textCards[column]
  items.splice(Math.min(card.after, items.length), 0, {
    kind: 'text',
    text: card.text,
    tone: card.tone,
  })

  return items
})

// Skeleton shimmer + marquee motion.
const css = `
@keyframes itplc-shimmer {
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
}
.itplc-shimmer {
  animation: itplc-shimmer 1.8s ease-in-out infinite;
  background: linear-gradient(
    105deg,
    transparent 20%,
    rgba(42, 69, 230, 0.14) 45%,
    rgba(214, 22, 143, 0.1) 60%,
    transparent 80%
  );
}

@keyframes itplc-scroll-up {
  from { transform: translateY(0); }
  to { transform: translateY(-50%); }
}
@keyframes itplc-scroll-down {
  from { transform: translateY(-50%); }
  to { transform: translateY(0); }
}
.itplc-col-up { animation: itplc-scroll-up var(--dur, 80s) linear infinite; }
.itplc-col-down { animation: itplc-scroll-down var(--dur, 80s) linear infinite; }
.itplc-marquee:hover .itplc-col-up,
.itplc-marquee:hover .itplc-col-down { animation-play-state: paused; }

@media (prefers-reduced-motion: reduce) {
  .itplc-shimmer,
  .itplc-col-up,
  .itplc-col-down { animation: none; }
}
`

const fadeMask: CSSProperties = {
  maskImage:
    'linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)',
  WebkitMaskImage:
    'linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)',
}

/* ------------------------------------------------------------------ */
/* Shared photo button with skeleton                                   */
/* ------------------------------------------------------------------ */

function PhotoButton({
  src,
  index,
  aspect,
  eager,
  duplicate,
  onOpen,
}: {
  src: string
  index: number
  aspect: string
  eager?: boolean
  duplicate?: boolean
  onOpen: () => void
}) {
  const [loaded, setLoaded] = useState(false)

  return (
    <button
      type="button"
      onClick={onOpen}
      tabIndex={duplicate ? -1 : undefined}
      aria-label={`Open photo ${index + 1}`}
      className={`group relative block w-full overflow-hidden rounded-2xl border border-border bg-muted transition-colors duration-300 hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${aspect}`}
    >
      {/* Skeleton */}
      <span
        aria-hidden
        className={`absolute inset-0 overflow-hidden transition-opacity duration-500 ${
          loaded ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <span className="itplc-shimmer absolute inset-0" />
      </span>

      <img
        ref={(el) => {
          // Covers images that were already cached before React attached onLoad
          if (el && el.complete && el.naturalWidth > 0) setLoaded(true)
        }}
        src={src}
        alt={duplicate ? '' : `ITPLC gallery photo ${index + 1}`}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`absolute inset-0 size-full object-cover transition-all duration-700 ease-out ${
          loaded
            ? 'scale-100 opacity-100 group-hover:scale-105'
            : 'scale-110 opacity-0'
        }`}
      />

      {/* Hover treatment */}
      <span
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(to_top,rgba(20,26,90,0.55),transparent_55%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
      <span
        aria-hidden
        className="absolute right-3 bottom-3 flex size-9 translate-y-1 items-center justify-center rounded-full bg-white/90 text-primary opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
      >
        <Maximize2 size={16} strokeWidth={2} />
      </span>
    </button>
  )
}

function MarqueeColumn({
  items,
  column,
  onOpen,
  className = '',
}: {
  items: ColumnItem[]
  column: number
  onOpen: (index: number) => void
  className?: string
}) {
  const { direction, duration } = columnMotion[column]

  const renderSet = (duplicate: boolean) => (
    <div
      aria-hidden={duplicate || undefined}
      className="flex flex-col gap-3 pb-3 sm:gap-4 sm:pb-4"
    >
      {items.map((item, k) =>
        item.kind === 'text' ? (
          <div
            key={`text-${k}`}
            className={`flex aspect-[4/3] items-end rounded-2xl p-5 ${item.tone}`}
          >
            <p className="font-display text-2xl leading-tight font-extrabold tracking-tight">
              {item.text}
            </p>
          </div>
        ) : (
          <PhotoButton
            key={`photo-${item.index}`}
            src={photos[item.index]}
            index={item.index}
            aspect={aspects[(k + column) % aspects.length]}
            eager
            duplicate={duplicate}
            onOpen={() => onOpen(item.index)}
          />
        ),
      )}
    </div>
  )

  return (
    <div className={`min-w-0 flex-1 overflow-hidden ${className}`}>
      <div
        className={direction === 'up' ? 'itplc-col-up' : 'itplc-col-down'}
        style={{ '--dur': `${duration}s` } as CSSProperties}
      >
        {renderSet(false)}
        {renderSet(true)}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Grid tile                                                           */
/* ------------------------------------------------------------------ */

function GalleryTile({
  src,
  index,
  featured,
  onOpen,
}: {
  src: string
  index: number
  featured: boolean
  onOpen: () => void
}) {
  return (
    <li className={featured ? 'md:col-span-2 md:row-span-2' : undefined}>
      <PhotoButton
        src={src}
        index={index}
        aspect="aspect-[4/5]"
        eager={index < 4}
        onOpen={onOpen}
      />
    </li>
  )
}

/* ------------------------------------------------------------------ */
/* Lightbox image                                                      */
/* ------------------------------------------------------------------ */

function LightboxImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false)

  return (
    <div
      className="relative flex min-h-24 min-w-24 max-w-full items-center justify-center"
      onClick={(e) => e.stopPropagation()}
    >
      {!loaded && (
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 animate-spin rounded-full border-2 border-white/20 border-t-[#ffd27a]"
        />
      )}
      <img
        ref={(el) => {
          if (el && el.complete && el.naturalWidth > 0) setLoaded(true)
        }}
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        className={`max-h-[85vh] max-w-full rounded-2xl object-contain transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function GalleryPage() {
  const [active, setActive] = useState<number | null>(null)
  const open = active !== null
  const showMarquee = photos.length >= MIN_PHOTOS_FOR_MARQUEE

  useEffect(() => {
    if (!open) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
      if (e.key === 'ArrowRight')
        setActive((i) => (i === null ? i : (i + 1) % photos.length))
      if (e.key === 'ArrowLeft')
        setActive((i) => (i === null ? i : (i - 1 + photos.length) % photos.length))
    }

    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  const step = (direction: 1 | -1) =>
    setActive((i) =>
      i === null ? i : (i + direction + photos.length) % photos.length,
    )

  return (
    <>
      <style>{css}</style>

      <PageHeader
        eyebrow="Gallery"
        title="Moments from ITYPLC 2026"
        description="Photos from the conference, in one place."
      />

      {/* Part 1: highlights */}
      {showMarquee && (
        <section aria-label="Highlights from ITPLC 2026">
          <PageContainer className="pt-6 pb-4 sm:pt-10">
            <div
              className="itplc-marquee flex h-[520px] gap-3 sm:h-[640px] sm:gap-4"
              style={fadeMask}
            >
              <MarqueeColumn
                items={marqueeColumns[0]}
                column={0}
                onOpen={setActive}
              />
              <MarqueeColumn
                items={marqueeColumns[1]}
                column={1}
                onOpen={setActive}
              />
              <MarqueeColumn
                items={marqueeColumns[2]}
                column={2}
                onOpen={setActive}
                className="hidden sm:block"
              />
            </div>
          </PageContainer>
        </section>
      )}

      {/* Part 2: all photos */}
      <PageContainer className="py-14 sm:py-20">
        {photos.length > 0 ? (
          <>
            <div className="mb-8">
              <span
                aria-hidden
                className="mb-4 block h-1 w-10 rounded-full bg-[#d6168f]"
              />
              <h2 className="text-2xl font-bold sm:text-3xl">Inspiring moments</h2>
            </div>

            <ul className="grid grid-flow-dense grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
              {photos.map((src, index) => (
                <GalleryTile
                  key={src}
                  src={src}
                  index={index}
                  featured={index % 8 === 0}
                  onOpen={() => setActive(index)}
                />
              ))}
            </ul>
          </>
        ) : (
          <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
            <h2 className="text-2xl font-bold">Photos are on the way.</h2>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">
              Moments from the conference will be shared here. Check back soon.
            </p>
          </div>
        )}
      </PageContainer>

      {/* Lightbox */}
      {active !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setActive(null)}
        >
          {/* Brand strip */}
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
            <span className="flex-1 bg-primary" />
            <span className="flex-1 bg-[#d6168f]" />
            <span className="flex-1 bg-[#ffd27a]" />
          </div>

          <button
            type="button"
            aria-label="Close photo viewer"
            onClick={() => setActive(null)}
            className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <X size={22} />
          </button>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={(e) => {
                  e.stopPropagation()
                  step(-1)
                }}
                className="absolute left-3 flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:left-6"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={(e) => {
                  e.stopPropagation()
                  step(1)
                }}
                className="absolute right-3 flex size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 sm:right-6"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}

          <LightboxImage
            key={photos[active]}
            src={photos[active]}
            alt={`ITPLC gallery photo ${active + 1}`}
          />

          <p
            aria-live="polite"
            className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-4 py-1.5 font-display text-sm font-semibold text-white"
          >
            {active + 1} / {photos.length}
          </p>
        </div>
      )}
    </>
  )
}