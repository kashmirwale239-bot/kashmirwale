'use client';

/**
 * On-device shopping memory: what this shopper viewed, searched, wishlisted and ordered.
 *
 * Privacy by design: it lives only in this browser's localStorage. Nothing is stored on
 * our servers; the recommendation API receives a short summary per request and keeps
 * nothing. Clearing site data, or `clearActivity()`, forgets everything.
 */

const KEY = 'ks:activity';
const SEARCHES = 'ks:recent-searches';
const WISHLIST = 'ks:wishlist';
const MAX_VIEWS = 40;

export interface ViewEvent {
  slug: string;
  category: string;
  craft: string;
  department: string;
  price: number;
  t: number;
}

interface ActivityState {
  views: ViewEvent[];
  ordered: string[];
}

export type TrackEvent = ({ type: 'view' } & Omit<ViewEvent, 't'>) | { type: 'order'; slug: string };

/** What the recommender needs: compact and anonymous. */
export interface Signals {
  viewed: string[];
  categories: string[];
  crafts: string[];
  departments: string[];
  searches: string[];
  wishlist: string[];
  ordered: string[];
  priceMid: number | null;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function load(): ActivityState {
  const s = read<Partial<ActivityState>>(KEY, {});
  return { views: Array.isArray(s.views) ? s.views : [], ordered: Array.isArray(s.ordered) ? s.ordered : [] };
}

export function track(e: TrackEvent) {
  if (typeof window === 'undefined') return;
  const s = load();
  if (e.type === 'view') {
    const { type: _type, ...v } = e;
    s.views = [{ ...v, t: Date.now() }, ...s.views.filter((x) => x.slug !== v.slug)].slice(0, MAX_VIEWS);
  } else {
    s.ordered = [e.slug, ...s.ordered.filter((x) => x !== e.slug)].slice(0, 20);
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // storage full or blocked: personalisation just stays off
  }
}

export function clearActivity() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(SEARCHES);
  } catch {}
}

/** Counts ordered by weight, recent views counting more than old ones. */
function ranked(views: ViewEvent[], pick: (v: ViewEvent) => string) {
  const m = new Map<string, number>();
  views.forEach((v, i) => {
    const k = pick(v);
    if (k) m.set(k, (m.get(k) ?? 0) + 1 / (1 + i * 0.15));
  });
  return Array.from(m.entries()).sort((a, b) => b[1] - a[1]).map(([k]) => k);
}

export function getSignals(): Signals | null {
  if (typeof window === 'undefined') return null;
  const { views, ordered } = load();
  const searches = read<string[]>(SEARCHES, []);
  const wishlist = read<string[]>(WISHLIST, []);
  if (!views.length && !searches.length && !wishlist.length) return null;
  const prices = views.slice(0, 10).map((v) => v.price).filter((p) => p > 0).sort((a, b) => a - b);
  return {
    viewed: views.slice(0, 12).map((v) => v.slug),
    categories: ranked(views, (v) => v.category).slice(0, 4),
    crafts: ranked(views, (v) => v.craft).slice(0, 3),
    departments: ranked(views, (v) => v.department).slice(0, 3),
    searches: searches.slice(0, 5),
    wishlist: wishlist.slice(0, 20),
    ordered: ordered.slice(0, 10),
    priceMid: prices.length ? prices[Math.floor(prices.length / 2)] : null,
  };
}
