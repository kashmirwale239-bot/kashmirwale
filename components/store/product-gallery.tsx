'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X, ZoomIn, ZoomOut } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * One slide in the gallery. A "zoom" slide shows part of the same photo enlarged
 * (neckline, border): used when a listing has a single photo, so buyers can still swipe
 * to see the embroidery up close. It is labelled, never passed off as a separate photo.
 */
interface Slide {
  src: string;
  zoom?: { x: number; y: number; scale: number; label: string };
}

function buildSlides(images: string[], closeups: 'clothing' | 'food' | false): Slide[] {
  const slides: Slide[] = images.map((src) => ({ src }));
  if (closeups && images.length === 1) {
    if (closeups === 'clothing') {
      slides.push(
        { src: images[0], zoom: { x: 50, y: 32, scale: 2.2, label: 'Zoomed view: neckline' } },
        { src: images[0], zoom: { x: 50, y: 78, scale: 2.2, label: 'Zoomed view: border' } }
      );
    } else {
      slides.push({ src: images[0], zoom: { x: 50, y: 50, scale: 2.4, label: 'Zoomed view: close-up' } });
    }
  }
  return slides;
}

function SlideImage({ s, alt, sizes, priority, contain }: { s: Slide; alt: string; sizes: string; priority?: boolean; contain?: boolean }) {
  return (
    <Image
      src={s.src}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={contain && !s.zoom ? 'object-contain' : 'object-cover'}
      style={s.zoom ? { transform: `scale(${s.zoom.scale})`, transformOrigin: `${s.zoom.x}% ${s.zoom.y}%` } : undefined}
    />
  );
}

/**
 * Product photos: big, swipeable (CSS scroll-snap, no library), dots and a counter on
 * phones, thumbnails and arrows on desktop. Tap a photo to open it full screen, where
 * double-tap zooms in to check the embroidery.
 */
export function ProductGallery({ images, alt, closeups = 'clothing' }: { images: string[]; alt: string; closeups?: 'clothing' | 'food' | false }) {
  const slides = buildSlides(images.length ? images : [''], closeups).filter((s) => s.src);
  const [index, setIndex] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);

  const goTo = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  }, []);

  const altFor = (s: Slide, i: number) => (s.zoom ? `${alt}, ${s.zoom.label.toLowerCase()}` : i === 0 ? alt : `${alt}, photo ${i + 1}`);

  return (
    <div className="lg:flex lg:gap-3">
      {slides.length > 1 && (
        <div className="hidden w-20 shrink-0 flex-col gap-2 lg:flex">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show ${s.zoom ? s.zoom.label.toLowerCase() : `photo ${i + 1}`}`}
              className={cn('relative aspect-[3/4] overflow-hidden rounded-lg border-2 bg-muted', i === index ? 'border-foreground' : 'border-transparent opacity-80 hover:opacity-100')}
            >
              <SlideImage s={s} alt="" sizes="80px" />
            </button>
          ))}
        </div>
      )}
      <div className="group relative min-w-0 flex-1">
        <div
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto sm:rounded-2xl"
          aria-roledescription="carousel"
          aria-label="Product photos"
        >
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setViewer(i)}
              className="relative aspect-[3/4] w-full shrink-0 cursor-zoom-in snap-center overflow-hidden bg-muted"
              aria-label={`Open ${s.zoom ? s.zoom.label.toLowerCase() : `photo ${i + 1} of ${slides.length}`} full screen`}
            >
              <SlideImage s={s} alt={altFor(s, i)} sizes="(max-width: 1024px) 100vw, 50vw" priority={i === 0} />
              {s.zoom && (
                <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white">{s.zoom.label}</span>
              )}
            </button>
          ))}
        </div>

        {slides.length > 1 && (
          <>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-white">
              {index + 1} / {slides.length}
            </span>
            <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 lg:hidden">
              {slides.map((_, i) => (
                <span key={i} className={cn('h-1.5 rounded-full bg-white/90 shadow transition-all', i === index ? 'w-5' : 'w-1.5 opacity-60')} />
              ))}
            </div>
            <button
              type="button"
              aria-label="Previous photo"
              disabled={index === 0}
              onClick={() => goTo(index - 1)}
              className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow transition disabled:opacity-0 group-hover:flex"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              disabled={index === slides.length - 1}
              onClick={() => goTo(index + 1)}
              className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow transition disabled:opacity-0 group-hover:flex"
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </>
        )}
        <span className="pointer-events-none absolute bottom-3 right-3 hidden items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white sm:flex">
          <Expand className="h-3.5 w-3.5" aria-hidden /> Tap to enlarge
        </span>
      </div>

      {viewer !== null && (
        <Viewer
          slides={slides}
          start={viewer}
          altFor={altFor}
          onClose={(i) => {
            setViewer(null);
            goTo(i);
          }}
        />
      )}
    </div>
  );
}

/** Full-screen photo viewer: swipe between photos, double-tap (or the button) to zoom, drag to look around. */
function Viewer({ slides, start, altFor, onClose }: { slides: Slide[]; start: number; altFor: (s: Slide, i: number) => string; onClose: (i: number) => void }) {
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);

  useEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [start]);

  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el || i < 0 || i >= slides.length) return;
    setZoomed(false);
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  }, [slides.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(index);
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, go, onClose]);

  // Zoom into the point that was tapped.
  const zoomAt = (box: HTMLElement, clientX: number, clientY: number) => {
    const r = box.getBoundingClientRect();
    const fx = (clientX - r.left) / r.width;
    const fy = (clientY - r.top) / r.height;
    setZoomed(true);
    requestAnimationFrame(() => {
      box.scrollLeft = fx * box.scrollWidth - r.width / 2;
      box.scrollTop = fy * box.scrollHeight - r.height / 2;
    });
  };

  const onTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const now = Date.now();
    const double = now - lastTap.current < 300;
    lastTap.current = now;
    if (!double && e.detail < 2) return;
    if (zoomed) setZoomed(false);
    else zoomAt(e.currentTarget, e.clientX, e.clientY);
  };

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-black animate-fade-in" role="dialog" aria-modal="true" aria-label="Photo viewer">
      <div className="flex items-center justify-between px-3 py-2 text-white">
        <span className="text-sm font-semibold tabular-nums">{index + 1} / {slides.length}</span>
        <div className="flex gap-1">
          <button type="button" onClick={() => setZoomed((z) => !z)} aria-label={zoomed ? 'Zoom out' : 'Zoom in'} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
            {zoomed ? <ZoomOut className="h-5 w-5" aria-hidden /> : <ZoomIn className="h-5 w-5" aria-hidden />}
          </button>
          <button type="button" onClick={() => onClose(index)} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
            <X className="h-6 w-6" aria-hidden />
          </button>
        </div>
      </div>

      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Math.round(el.scrollLeft / el.clientWidth);
          if (i !== index) {
            setIndex(i);
            setZoomed(false);
          }
        }}
        className={cn('no-scrollbar flex flex-1 snap-x snap-mandatory', zoomed ? 'overflow-hidden' : 'overflow-x-auto')}
      >
        {slides.map((s, i) => (
          <div
            key={i}
            onClick={onTap}
            className={cn('relative h-full w-full shrink-0 snap-center', i === index && zoomed ? 'overflow-auto' : 'overflow-hidden', zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in')}
          >
            <div className={cn('relative', i === index && zoomed ? 'h-[250%] w-[250%]' : 'h-full w-full')}>
              <SlideImage s={s} alt={altFor(s, i)} sizes={zoomed ? '250vw' : '100vw'} contain />
            </div>
            {s.zoom && <span className="absolute left-3 top-3 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white">{s.zoom.label}</span>}
          </div>
        ))}
      </div>

      <div className="pb-safe flex items-center justify-center gap-2 px-3 py-3">
        {slides.map((s, i) => (
          <button
            key={i}
            type="button"
            onClick={() => go(i)}
            aria-label={`Photo ${i + 1}`}
            className={cn('relative h-14 w-11 overflow-hidden rounded-md border-2 bg-white/10', i === index ? 'border-white' : 'border-transparent opacity-60')}
          >
            <SlideImage s={s} alt="" sizes="44px" />
          </button>
        ))}
      </div>
      <p className="pb-2 text-center text-[11px] text-white/60">{zoomed ? 'Drag to look around · double-tap to zoom out' : 'Swipe for more · double-tap to zoom'}</p>
    </div>
  );
}
