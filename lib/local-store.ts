'use client';

/**
 * Tiny localStorage-backed stores shared across components (wishlist, currency,
 * recent searches). No login needed: the wishlist is the main way a shopper comes back.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { displayCurrencies } from './site-config';
import type { ProtectOrder } from './protect';

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or blocked (private mode): the UI still works for this visit
  }
  cache.delete(key);
  listeners.get(key)?.forEach((l) => l());
}

// useSyncExternalStore needs a stable snapshot per key.
const cache = new Map<string, { raw: string | null; value: unknown }>();
function snapshot<T>(key: string, fallback: T): T {
  const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  const value = read(key, fallback);
  cache.set(key, { raw, value });
  return value;
}

const subscribers = new Map<string, (l: Listener) => () => void>();
function subscribe(key: string) {
  if (!subscribers.has(key)) subscribers.set(key, makeSubscribe(key));
  return subscribers.get(key)!;
}

function makeSubscribe(key: string) {
  return (l: Listener) => {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(l);
    const onStorage = (e: StorageEvent) => e.key === key && (cache.delete(key), l());
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.get(key)!.delete(l);
      window.removeEventListener('storage', onStorage);
    };
  };
}

function useStored<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    subscribe(key),
    () => snapshot(key, fallback),
    () => fallback
  );
  return [value, (v: T) => write(key, v)] as const;
}

// ---------- wishlist ----------
const WISHLIST = 'ks:wishlist';
const EMPTY: string[] = [];

export function useWishlist() {
  const [slugs, set] = useStored<string[]>(WISHLIST, EMPTY);
  const toggle = useCallback(
    (slug: string) => {
      const cur = read<string[]>(WISHLIST, []);
      set(cur.includes(slug) ? cur.filter((s) => s !== slug) : [slug, ...cur].slice(0, 100));
    },
    [set]
  );
  return { slugs, has: (slug: string) => slugs.includes(slug), toggle, count: slugs.length };
}

// ---------- display currency ----------
const CURRENCY = 'ks:currency';

export function useCurrency() {
  const [code, set] = useStored<string>(CURRENCY, 'INR');
  const currency = displayCurrencies.find((c) => c.code === code) ?? displayCurrencies[0];
  return { currency, setCurrency: set };
}

// ---------- recent searches ----------
const RECENT = 'ks:recent-searches';

export function useRecentSearches() {
  const [items, set] = useStored<string[]>(RECENT, EMPTY);
  return {
    items,
    add: (q: string) => {
      const t = q.trim();
      if (!t) return;
      const cur = read<string[]>(RECENT, []);
      set([t, ...cur.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6));
    },
    clear: () => set([]),
  };
}

// ---------- cart ----------
const CART = 'ks:cart';
const EMPTY_CART: CartItem[] = [];

/** One line in the cart: a product, the chosen size or pack, and how many. */
export interface CartItem {
  slug: string;
  option: string;
  qty: number;
}

const sameLine = (a: CartItem, slug: string, option: string) => a.slug === slug && a.option === option;

export function useCart() {
  const [items, set] = useStored<CartItem[]>(CART, EMPTY_CART);
  return {
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    add: (slug: string, option: string, qty = 1) => {
      const cur = read<CartItem[]>(CART, []);
      const hit = cur.find((i) => sameLine(i, slug, option));
      set(
        hit
          ? cur.map((i) => (sameLine(i, slug, option) ? { ...i, qty: Math.min(20, i.qty + qty) } : i))
          : [{ slug, option, qty: Math.min(20, qty) }, ...cur].slice(0, 50)
      );
    },
    setQty: (slug: string, option: string, qty: number) => {
      const cur = read<CartItem[]>(CART, []);
      set(qty <= 0 ? cur.filter((i) => !sameLine(i, slug, option)) : cur.map((i) => (sameLine(i, slug, option) ? { ...i, qty: Math.min(20, qty) } : i)));
    },
    remove: (slug: string, option: string) => set(read<CartItem[]>(CART, []).filter((i) => !sameLine(i, slug, option))),
    removeMany: (lines: { slug: string; option: string }[]) =>
      set(read<CartItem[]>(CART, []).filter((i) => !lines.some((l) => sameLine(i, l.slug, l.option)))),
  };
}

// ---------- Protect orders placed on this device ----------
const ORDERS = 'ks:orders';
const BUYER = 'ks:buyer';

/**
 * The buyer's own order links (ref + secret token), so "My orders" works without a login.
 * In demo mode (no database) the whole order is kept here too, and the demo owner and
 * seller panels on the same browser read and update it.
 */
export interface SavedOrder {
  ref: string;
  token: string;
  total: number;
  seller_name: string;
  created_at: string;
  order?: ProtectOrder;
}
const NO_ORDERS: SavedOrder[] = [];

export function readSavedOrders(): SavedOrder[] {
  return read<SavedOrder[]>(ORDERS, []);
}

export function saveOrders(list: SavedOrder[]) {
  const cur = readSavedOrders().filter((o) => !list.some((n) => n.ref === o.ref));
  write(ORDERS, [...list, ...cur].slice(0, 100));
}

/** Demo only: change a demo order kept in this browser. */
export function updateSavedOrder(ref: string, patch: Partial<ProtectOrder>) {
  write(
    ORDERS,
    readSavedOrders().map((o) => (o.ref === ref && o.order ? { ...o, order: { ...o.order, ...patch } } : o))
  );
}

export function useSavedOrders() {
  const [orders] = useStored<SavedOrder[]>(ORDERS, NO_ORDERS);
  return orders;
}

/** Delivery details remembered on this device for the next checkout. */
export function readBuyer<T>(fallback: T): T {
  return read<T>(BUYER, fallback);
}
export function saveBuyer<T>(b: T) {
  write(BUYER, b);
}
