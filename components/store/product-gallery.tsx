'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/** Swipeable gallery (CSS scroll-snap, no library) with dots on phones and thumbnails on desktop. */
export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  const goTo = (i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="lg:flex lg:gap-3">
      {images.length > 1 && (
        <div className="hidden w-20 shrink-0 flex-col gap-2 lg:flex">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show photo ${i + 1}`}
              className={cn('relative aspect-[3/4] overflow-hidden rounded-lg border-2 bg-muted', i === index ? 'border-foreground' : 'border-transparent')}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative min-w-0 flex-1">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto sm:rounded-2xl"
          aria-roledescription="carousel"
        >
          {images.map((src, i) => (
            <div key={src} className="relative aspect-[3/4] w-full shrink-0 snap-center bg-muted" aria-label={`Photo ${i + 1} of ${images.length}`}>
              <Image
                src={src}
                alt={i === 0 ? alt : `${alt}, photo ${i + 1}`}
                fill
                priority={i === 0}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden">
            {images.map((src, i) => (
              <span key={src} className={cn('h-1.5 rounded-full bg-white/90 shadow transition-all', i === index ? 'w-5' : 'w-1.5 opacity-60')} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
