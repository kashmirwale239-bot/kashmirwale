'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, MessageCircle, Minus, Plus, ShieldCheck, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '@/lib/local-store';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/whatsapp';
import { showSnackbar } from './snackbar';

/**
 * The cart. Items from different sellers are grouped, because each seller confirms and
 * ships their own order on WhatsApp: one "Order" button per seller, one message each.
 */
export function CartView() {
  const cart = useCart();
  const [products, setProducts] = useState<Map<string, Product> | null>(null);
  const slugs = useMemo(() => Array.from(new Set(cart.items.map((i) => i.slug))).sort().join(','), [cart.items]);

  useEffect(() => {
    if (!slugs) {
      setProducts(new Map());
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/products?slugs=${encodeURIComponent(slugs)}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d: { products: Product[] }) => setProducts(new Map(d.products.map((p) => [p.slug, p]))))
      .catch(() => {});
    return () => ctrl.abort();
  }, [slugs]);

  if (products === null) {
    return (
      <div className="space-y-3" aria-busy="true">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-3 rounded-2xl border bg-card p-3">
            <div className="shimmer h-28 w-[84px] rounded-xl" />
            <div className="flex-1 space-y-2 py-1">
              <div className="shimmer h-4 w-3/4 rounded" />
              <div className="shimmer h-4 w-1/3 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const lines = cart.items
    .map((i) => {
      const p = products.get(i.slug);
      if (!p) return null;
      const v = p.variants?.find((x) => x.label === i.option);
      return { ...i, p, unit: v?.price ?? p.price, mrp: v ? v.mrp : p.mrp };
    })
    .filter(Boolean) as { slug: string; option: string; qty: number; p: Product; unit: number; mrp?: number | null }[];

  if (!lines.length) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-14 text-center">
        <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
        <p className="mt-3 text-lg font-semibold">Your cart is empty</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Add suits, saffron or dry fruits, then order them together on WhatsApp.</p>
        <Link href="/shop" className="press mt-5 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground">
          Start shopping
        </Link>
      </div>
    );
  }

  // Group by seller, keeping cart order.
  const groups: { key: string; name: string; verified: boolean; store?: string | null; lines: typeof lines }[] = [];
  for (const l of lines) {
    const key = l.p.vendor_id ?? 'platform';
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, name: l.p.vendor_shop_name ?? 'Kashmirwale', verified: !!l.p.vendor_verified, store: l.p.vendor_store_slug, lines: [] };
      groups.push(g);
    }
    g.lines.push(l);
  }
  const grand = lines.reduce((s, l) => s + l.unit * l.qty, 0);
  const savings = lines.reduce((s, l) => s + (l.mrp && l.mrp > l.unit ? (l.mrp - l.unit) * l.qty : 0), 0);

  return (
    <div className="lg:grid lg:grid-cols-[1fr_340px] lg:items-start lg:gap-8">
      <div className="space-y-5">
        {groups.map((g) => {
          const subtotal = g.lines.reduce((s, l) => s + l.unit * l.qty, 0);
          const href = `/o/cart?${g.lines.map((l) => `i=${encodeURIComponent(`${l.slug}|${l.option}|${l.qty}`)}`).join('&')}`;
          return (
            <section key={g.key} className="overflow-hidden rounded-2xl border bg-card">
              <header className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3">
                <p className="flex min-w-0 items-center gap-1.5 text-sm">
                  <span className="text-muted-foreground">Sold by</span>
                  {g.store ? (
                    <Link href={`/store/${g.store}`} className="truncate font-semibold hover:underline">{g.name}</Link>
                  ) : (
                    <span className="truncate font-semibold">{g.name}</span>
                  )}
                  {g.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Verified seller" />}
                </p>
                <span className="shrink-0 text-xs text-muted-foreground">{g.lines.length} item{g.lines.length === 1 ? '' : 's'}</span>
              </header>
              <ul className="divide-y">
                {g.lines.map((l) => (
                  <li key={`${l.slug}|${l.option}`} className="flex gap-3 p-3.5 animate-fade-in">
                    <Link href={`/p/${l.slug}`} className="relative h-28 w-[84px] shrink-0 overflow-hidden rounded-xl bg-muted">
                      <Image src={l.p.image} alt="" fill sizes="84px" className="object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Link href={`/p/${l.slug}`} className="line-clamp-2 text-sm font-medium leading-snug hover:underline">{l.p.name}</Link>
                      {l.option && <p className="mt-0.5 text-xs text-muted-foreground">{l.p.variants?.length ? 'Pack' : 'Size'}: {l.option}</p>}
                      <p className="mt-1 flex items-baseline gap-1.5">
                        <span className="font-bold tabular-nums">{formatPrice(l.unit)}</span>
                        {l.mrp && l.mrp > l.unit ? <span className="text-xs text-muted-foreground line-through">{formatPrice(l.mrp)}</span> : null}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-2">
                        <div className="flex items-center rounded-lg border">
                          <button type="button" aria-label="Decrease quantity" onClick={() => cart.setQty(l.slug, l.option, l.qty - 1)} className="p-2">
                            <Minus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">{l.qty}</span>
                          <button type="button" aria-label="Increase quantity" disabled={l.qty >= 20} onClick={() => cart.setQty(l.slug, l.option, l.qty + 1)} className="p-2 disabled:opacity-30">
                            <Plus className="h-3.5 w-3.5" aria-hidden />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            cart.remove(l.slug, l.option);
                            showSnackbar('Removed from cart');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <footer className="flex items-center justify-between gap-3 border-t px-4 py-3">
                <div>
                  <p className="text-xs text-muted-foreground">Subtotal</p>
                  <p className="text-lg font-bold tabular-nums">{formatPrice(subtotal)}</p>
                </div>
                <a
                  href={href}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  onClick={() => {
                    // The order is now with the seller on WhatsApp: clear these lines from the cart.
                    setTimeout(() => cart.removeMany(g.lines), 400);
                    showSnackbar(`Order sent to ${g.name} on WhatsApp`);
                  }}
                  className="press inline-flex h-11 items-center gap-2 rounded-xl bg-whatsapp px-4 text-sm font-semibold text-white hover:brightness-105"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                  {groups.length > 1 ? `Order from this seller` : 'Order on WhatsApp'}
                </a>
              </footer>
            </section>
          );
        })}
      </div>

      <aside className="mt-5 lg:sticky lg:top-24 lg:mt-0">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Price details</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Items ({cart.count})</dt><dd className="tabular-nums">{formatPrice(grand + savings)}</dd></div>
            {savings > 0 && <div className="flex justify-between text-success"><dt>Discount</dt><dd className="tabular-nums">− {formatPrice(savings)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd className="text-muted-foreground">Confirmed by seller</dd></div>
            <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(grand)}</dd></div>
          </dl>
          {savings > 0 && <p className="mt-2 rounded-lg bg-success/10 px-3 py-2 text-xs font-semibold text-success">You save {formatPrice(savings)} on this order</p>}
          {groups.length > 1 && (
            <p className={cn('mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900')}>
              Your cart has items from {groups.length} sellers. Each seller confirms and ships their own order, so tap “Order” once for each seller.
            </p>
          )}
          <p className="mt-3 flex gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden />
            Every listing is reviewed. The seller confirms stock, delivery and payment on WhatsApp before you pay.
          </p>
        </div>
      </aside>
    </div>
  );
}
