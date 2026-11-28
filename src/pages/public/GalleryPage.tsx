import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { PageHeader } from '@/components/shared/PageHeader'

// Every image placed in src/assets/gallery/ shows up here automatically.
const modules = import.meta.glob('/src/assets/gallery/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const photos = Object.entries(modules)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([, src]) => src)

export default function GalleryPage() {
  const [active, setActive] = useState<number | null>(null)
  const open = active !== null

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
      <PageHeader
        eyebrow="Gallery"
        title="Moments from ITYPLC."
        description="Photos from the conference, in one place."
      />

      <PageContainer className="py-14 sm:py-20">
        {photos.length > 0 ? (
          <ul className="columns-2 gap-3 sm:columns-3 lg:columns-4">
            {photos.map((src, index) => (
              <li key={src} className="mb-3 break-inside-avoid">
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-label={`Open photo ${index + 1}`}
                  className="block w-full overflow-hidden rounded-2xl border border-border"
                >
                  <img
                    src={src}
                    alt={`ITYPLC gallery photo ${index + 1}`}
                    loading="lazy"
                    className="w-full transition-transform duration-500 hover:scale-105"
                  />
                </button>
              </li>
            ))}
          </ul>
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
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setActive(null)}
        >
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

          <img
            src={photos[active]}
            alt={`ITYPLC gallery photo ${active + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </>
  )
}