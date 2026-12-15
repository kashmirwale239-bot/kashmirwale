'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock, Search, TrendingUp, X } from 'lucide-react';
import { popularSearches } from '@/lib/site-config';
import { useRecentSearches } from '@/lib/local-store';
import { formatPrice } from '@/lib/whatsapp';

interface Suggestion {
  slug: string;
  name: string;
  image: string;
  price: number;
  code: string;
}

export const OPEN_SEARCH_EVENT = 'ks:open-search';
export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

/** Full-screen search on phones, a centred panel on desktop. Opened from anywhere via openSearch(). */
export function SearchOverlay({ categories }: { categories: { slug: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const recent = useRecentSearches();

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d: { results: Suggestion[] }) => setResults(d.results ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  function go(term: string) {
    const t = term.trim();
    if (!t) return;
    recent.add(t);
    setOpen(false);
    setQ('');
    router.push(`/shop?q=${encodeURIComponent(t)}`);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background sm:bg-black/40 sm:p-6 sm:backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Search">
      <div className="flex h-full flex-col sm:mx-auto sm:h-auto sm:max-h-[80vh] sm:w-full sm:max-w-2xl sm:overflow-hidden sm:rounded-2xl sm:bg-background sm:shadow-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(q);
          }}
          className="flex items-center gap-2 border-b px-2 py-2 sm:px-4"
        >
          <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 sm:hidden" aria-label="Close search">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
          <Search className="hidden h-5 w-5 text-muted-foreground sm:block" aria-hidden />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Search suits, crafts, fabrics or a code"
            className="h-11 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted-foreground"
            aria-label="Search the store"
          />
          {q && (
            <button type="button" onClick={() => setQ('')} className="rounded-full p-2" aria-label="Clear search">
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
          <button type="button" onClick={() => setOpen(false)} className="hidden rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted sm:block">
            Esc
          </button>
        </form>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {q.trim().length >= 2 ? (
            <div>
              {loading && results.length === 0 && <p className="text-sm text-muted-foreground">Searching…</p>}
              {!loading && results.length === 0 && (
                <p className="text-sm text-muted-foreground">No direct matches. Press search to see related items.</p>
              )}
              <ul className="divide-y">
                {results.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/p/${r.slug}`}
                      onClick={() => {
                        recent.add(q);
                        setOpen(false);
                      }}
                      className="flex items-center gap-3 py-2.5"
                    >
                      <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-md bg-muted">
                        <Image src={r.image} alt="" fill sizes="44px" className="object-cover" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{r.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {r.code} · {formatPrice(r.price)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => go(q)} className="mt-3 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground">
                See all results for “{q.trim()}”
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {recent.items.length > 0 && (
                <section>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recent</h3>
                    <button type="button" onClick={recent.clear} className="text-xs text-secondary">
                      Clear
                    </button>
                  </div>
                  <ul className="mt-2">
                    {recent.items.map((t) => (
                      <li key={t}>
                        <button type="button" onClick={() => go(t)} className="flex w-full items-center gap-3 py-2 text-left text-sm">
                          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden /> {t}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Popular</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {popularSearches.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => go(t)}
                      className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm"
                    >
                      <TrendingUp className="h-3.5 w-3.5 text-accent" aria-hidden /> {t}
                    </button>
                  ))}
                </div>
              </section>
              {categories.length > 0 && (
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Browse</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {categories.map((c) => (
                      <Link
                        key={c.slug}
                        href={`/c/${c.slug}`}
                        onClick={() => setOpen(false)}
                        className="rounded-full bg-muted px-3 py-1.5 text-sm"
                      >
                        {c.name}
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
