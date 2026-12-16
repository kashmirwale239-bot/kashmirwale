'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { Banknote, Loader2, Lock, ShieldCheck, ShoppingCart, Smartphone } from 'lucide-react';
import { readBuyer, saveBuyer, saveOrders, updateSavedOrder, useCart, type SavedOrder } from '@/lib/local-store';
import { PROTECT, codAllowed, deliveryFee, isIndianPin, normalizeIndianPhone, type PaymentMethod, type ProtectBuyer, type ProtectOrder } from '@/lib/protect';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/whatsapp';
import { ProtectSeal } from './protect-badge';

const STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];

const EMPTY_BUYER: ProtectBuyer = { name: '', phone: '', email: '', address: '', city: '', state: '', pincode: '' };

type Line = { slug: string; option: string; qty: number; p: Product; unit: number };

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/**
 * Protect checkout. Items come from the cart, or from "Buy now" (?buy=slug|option|qty),
 * which never touches the cart. A cart with several sellers becomes one order per seller,
 * paid together.
 */
export function CheckoutView() {
  const router = useRouter();
  const params = useSearchParams();
  const buy = params.get('buy');
  const cart = useCart();
  const source = useMemo(() => {
    if (buy) {
      const [slug = '', option = '', q = '1'] = buy.split('|');
      return [{ slug, option, qty: Math.min(20, Math.max(1, Number(q) || 1)) }];
    }
    return cart.items;
  }, [buy, cart.items]);

  const [products, setProducts] = useState<Map<string, Product> | null>(null);
  const [online, setOnline] = useState<'razorpay' | 'demo' | 'off' | null>(null);
  const [demo, setDemo] = useState(false);
  const [buyer, setBuyer] = useState<ProtectBuyer>(EMPTY_BUYER);
  const [payment, setPayment] = useState<PaymentMethod | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof ProtectBuyer | 'payment' | 'form', string>>>({});
  const [busy, setBusy] = useState(false);
  const [demoPay, setDemoPay] = useState<{ orders: ProtectOrder[]; amount: number } | null>(null);

  const slugs = useMemo(() => Array.from(new Set(source.map((i) => i.slug))).sort().join(','), [source]);

  useEffect(() => {
    setBuyer(readBuyer(EMPTY_BUYER));
    fetch('/api/checkout')
      .then((r) => r.json())
      .then((d: { online: 'razorpay' | 'demo' | 'off'; demo?: boolean }) => {
        setOnline(d.online);
        setDemo(!!d.demo);
      })
      .catch(() => setOnline('off'));
  }, []);

  useEffect(() => {
    if (!slugs) return setProducts(new Map());
    const ctrl = new AbortController();
    fetch(`/api/products?slugs=${encodeURIComponent(slugs)}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((d: { products: Product[] }) => setProducts(new Map(d.products.map((p) => [p.slug, p]))))
      .catch(() => {});
    return () => ctrl.abort();
  }, [slugs]);

  const lines: Line[] = useMemo(
    () =>
      products
        ? (source
            .map((i) => {
              const p = products.get(i.slug);
              if (!p || !p.available) return null;
              return { ...i, p, unit: p.variants?.find((v) => v.label === i.option)?.price ?? p.price };
            })
            .filter(Boolean) as Line[])
        : [],
    [products, source]
  );

  const groups = useMemo(() => {
    const m = new Map<string, { seller: string; lines: Line[] }>();
    for (const l of lines) {
      const k = l.p.vendor_id ?? 'platform';
      if (!m.has(k)) m.set(k, { seller: l.p.vendor_shop_name || 'KashmirWale', lines: [] });
      m.get(k)!.lines.push(l);
    }
    return Array.from(m.values()).map((g) => {
      const items = g.lines.reduce((s, l) => s + l.unit * l.qty, 0);
      const fee = deliveryFee(items);
      return { ...g, items, fee, total: items + fee };
    });
  }, [lines]);

  const itemsTotal = groups.reduce((s, g) => s + g.items, 0);
  const fees = groups.reduce((s, g) => s + g.fee, 0);
  const grand = itemsTotal + fees;
  const codOk = groups.length > 0 && groups.every((g) => g.total <= PROTECT.codLimit) && (!buyer.pincode || isIndianPin(buyer.pincode));
  const onlineOk = online === 'razorpay' || online === 'demo';

  // Pick a sensible default once we know what is available.
  useEffect(() => {
    if (payment || online === null || !groups.length) return;
    setPayment(onlineOk ? 'online' : codOk ? 'cod' : null);
  }, [online, onlineOk, codOk, groups.length, payment]);

  const set = (k: keyof ProtectBuyer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setBuyer((b) => ({ ...b, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined, form: undefined }));
  };

  function validate() {
    const e: typeof errors = {};
    if (buyer.name.trim().length < 2) e.name = 'Enter your full name';
    if (!normalizeIndianPhone(buyer.phone)) e.phone = 'Enter a 10-digit mobile number';
    if (buyer.email && !/^\S+@\S+\.\S+$/.test(buyer.email)) e.email = 'Check your email';
    if (buyer.address.trim().length < 8) e.address = 'Enter house number, street and area';
    if (!isIndianPin(buyer.pincode)) e.pincode = 'Enter a 6-digit PIN code';
    if (!buyer.city.trim()) e.city = 'Enter your city';
    if (!buyer.state) e.state = 'Choose your state';
    if (!payment) e.payment = 'Choose how you want to pay';
    if (payment === 'cod' && !codAllowed(Math.max(...groups.map((g) => g.total)), buyer.pincode)) e.payment = `Cash on delivery is up to ${formatPrice(PROTECT.codLimit)} per seller. Please pay online.`;
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      document.getElementById(`f-${first}`)?.focus();
      return false;
    }
    return true;
  }

  function finish(saved: SavedOrder[]) {
    saveOrders(saved);
    if (!buy) cart.removeMany(lines);
    const first = saved[0];
    router.replace(saved.length === 1 ? `/orders/${first.ref}?t=${first.token}&new=1` : '/orders?new=1');
  }

  async function placeOrder() {
    if (busy || !validate()) return;
    setBusy(true);
    saveBuyer(buyer);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lines.map((l) => ({ slug: l.slug, option: l.option, qty: l.qty })), buyer, payment }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not place the order');

      // Demo: the whole order lives in this browser.
      if (d.orders) {
        const orders = d.orders as ProtectOrder[];
        const saved = orders.map((o) => ({ ref: o.ref, token: o.token!, total: o.total, seller_name: o.seller_name, created_at: o.created_at, order: o }));
        if (d.pay?.mode === 'demo') {
          saveOrders(saved);
          setDemoPay({ orders, amount: d.pay.amount });
          setBusy(false);
          return;
        }
        return finish(saved);
      }

      const placed = d.placed as { ref: string; token: string; total: number; seller_name: string }[];
      const saved = placed.map((o) => ({ ...o, created_at: new Date().toISOString() }));
      if (!d.pay) return finish(saved);

      // Razorpay
      saveOrders(saved);
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error('Payment window could not open. Check your connection and try again.');
      const rz = new window.Razorpay({
        key: d.pay.key,
        order_id: d.pay.orderId,
        amount: Math.round(d.pay.amount * 100),
        currency: 'INR',
        name: 'KashmirWale',
        description: `${PROTECT.name}: ${placed.map((p) => p.ref).join(', ')}`,
        prefill: { name: buyer.name, contact: `+91${normalizeIndianPhone(buyer.phone)}`, email: buyer.email || undefined },
        theme: { color: '#7a2e2e' },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (r: Record<string, string>) => {
          const v = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ checkoutId: d.checkoutId, ...r }),
          });
          if (!v.ok) {
            const ve = await v.json().catch(() => ({}));
            setErrors({ form: ve.error || 'We could not confirm the payment yet. Check your order page.' });
          }
          finish(saved);
        },
      });
      rz.open();
    } catch (e) {
      setErrors({ form: e instanceof Error ? e.message : 'Could not place the order' });
      setBusy(false);
    }
  }

  // ---------------------------------------------------------------- render

  if (products === null || online === null) {
    return (
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]" aria-busy="true">
        <div className="shimmer h-96 rounded-2xl" />
        <div className="shimmer h-64 rounded-2xl" />
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-14 text-center">
        <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
        <p className="mt-3 text-lg font-semibold">Nothing to check out</p>
        <p className="mt-1 text-sm text-muted-foreground">Your cart is empty, or the items are no longer available.</p>
        <Link href="/shop" className="press mt-5 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground">
          Continue shopping
        </Link>
      </div>
    );
  }

  const field = (k: keyof ProtectBuyer, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={props.className}>
      <label htmlFor={`f-${k}`} className="text-[13px] font-semibold">{label}</label>
      <input
        id={`f-${k}`}
        value={buyer[k] ?? ''}
        onChange={set(k)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `e-${k}` : undefined}
        {...props}
        className={cn('mt-1 h-12 w-full rounded-xl border bg-card px-3.5 text-[15px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20', errors[k] && 'border-destructive')}
      />
      {errors[k] && <p id={`e-${k}`} className="mt-1 text-xs font-medium text-destructive">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[1fr_360px] lg:items-start lg:gap-8">
      <div className="space-y-5">
        {demo && (
          <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span className="font-bold">Preview store.</span> These are sample products and sellers. An order placed here is saved only on this device: nothing is charged or shipped.
          </p>
        )}
        <section className="rounded-2xl border bg-card p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">1</span>
            Delivery address
          </h2>
          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            {field('name', 'Full name', { autoComplete: 'name', className: 'sm:col-span-2' })}
            {field('phone', 'Mobile number', { autoComplete: 'tel-national', inputMode: 'tel', placeholder: '10-digit mobile' })}
            {field('email', 'Email (optional)', { autoComplete: 'email', type: 'email', inputMode: 'email' })}
            <div className="sm:col-span-2">
              <label htmlFor="f-address" className="text-[13px] font-semibold">Address</label>
              <textarea
                id="f-address"
                rows={2}
                value={buyer.address}
                onChange={set('address')}
                autoComplete="street-address"
                placeholder="House no., building, street, area"
                aria-invalid={!!errors.address}
                className={cn('mt-1 w-full rounded-xl border bg-card px-3.5 py-3 text-[15px] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20', errors.address && 'border-destructive')}
              />
              {errors.address && <p className="mt-1 text-xs font-medium text-destructive">{errors.address}</p>}
            </div>
            {field('pincode', 'PIN code', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 6 })}
            {field('city', 'City / town', { autoComplete: 'address-level2' })}
            <div className="sm:col-span-2">
              <label htmlFor="f-state" className="text-[13px] font-semibold">State</label>
              <select
                id="f-state"
                value={buyer.state}
                onChange={set('state')}
                autoComplete="address-level1"
                className={cn('mt-1 h-12 w-full rounded-xl border bg-card px-3 text-[15px]', errors.state && 'border-destructive')}
              >
                <option value="">Choose state</option>
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
              {errors.state && <p className="mt-1 text-xs font-medium text-destructive">{errors.state}</p>}
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Delivering outside India? <Link href="/contact" className="font-semibold underline">Message us</Link> for a shipping quote before you order.
          </p>
        </section>

        <section className="rounded-2xl border bg-card p-4 sm:p-5" id="f-payment" tabIndex={-1}>
          <h2 className="flex items-center gap-2 text-base font-bold">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">2</span>
            Payment
          </h2>
          <div className="mt-4 space-y-2.5" role="radiogroup" aria-label="Payment method">
            <PayOption
              checked={payment === 'online'}
              disabled={!onlineOk}
              onSelect={() => setPayment('online')}
              icon={Smartphone}
              title="Pay online: UPI, card or net banking"
              text={onlineOk ? 'Your money is held by KashmirWale, not the seller, until your return window closes.' : 'Coming soon. Choose cash on delivery for now.'}
              tag={onlineOk ? 'Recommended' : undefined}
            />
            <PayOption
              checked={payment === 'cod'}
              disabled={!codOk}
              onSelect={() => setPayment('cod')}
              icon={Banknote}
              title="Cash on delivery"
              text={codOk ? 'Pay the courier in cash or UPI when the parcel reaches you. Check it before you pay. Returns are refunded, guaranteed by KashmirWale.' : `Available for orders up to ${formatPrice(PROTECT.codLimit)} per seller, in India.`}
            />
          </div>
          {errors.payment && <p className="mt-2 text-xs font-medium text-destructive">{errors.payment}</p>}
        </section>

        <section className="rounded-2xl border bg-card p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">3</span>
            Review items
          </h2>
          <div className="mt-3 space-y-4">
            {groups.map((g) => (
              <div key={g.seller}>
                <p className="text-xs text-muted-foreground">
                  Sold by <span className="font-semibold text-foreground">{g.seller}</span> · {g.fee ? `Delivery ${formatPrice(g.fee)}` : 'Free delivery'}
                </p>
                <ul className="mt-2 divide-y rounded-xl border">
                  {g.lines.map((l) => (
                    <li key={`${l.slug}|${l.option}`} className="flex gap-3 p-3">
                      <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                        <Image src={l.p.image} alt="" fill sizes="64px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="line-clamp-2 font-medium leading-snug">{l.p.name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {l.option && `${l.p.variants?.length ? 'Pack' : 'Size'}: ${l.option} · `}Qty {l.qty}
                        </p>
                        <p className="mt-1 font-bold tabular-nums">{formatPrice(l.unit * l.qty)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {groups.length > 1 && (
            <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              These come from {groups.length} sellers, so you get {groups.length} order numbers and parcels. You pay once.
            </p>
          )}
        </section>
      </div>

      <aside className="mt-5 lg:sticky lg:top-24 lg:mt-0">
        <div className="rounded-2xl border bg-card p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Price details</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Items ({lines.reduce((n, l) => n + l.qty, 0)})</dt><dd className="tabular-nums">{formatPrice(itemsTotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd className={cn('tabular-nums', !fees && 'font-semibold text-success')}>{fees ? formatPrice(fees) : 'Free'}</dd></div>
            <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(grand)}</dd></div>
          </dl>
          {fees > 0 && <p className="mt-2 text-xs text-muted-foreground">Free delivery on orders from {formatPrice(PROTECT.freeDeliveryFrom)} per seller.</p>}

          {errors.form && <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{errors.form}</p>}

          <button
            type="button"
            onClick={() => void placeOrder()}
            disabled={busy}
            className="press mt-4 hidden h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60 lg:inline-flex"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Lock className="h-4 w-4" aria-hidden />}
            {payment === 'cod' ? 'Place order' : `Pay ${formatPrice(grand)}`}
          </button>
          <div className="mt-4">
            <ProtectSeal compact />
          </div>
        </div>
      </aside>

      {/* Mobile sticky pay bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-3 pt-2.5 backdrop-blur lg:hidden">
        <div className="flex items-center gap-3 pb-2.5">
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight tabular-nums">{formatPrice(grand)}</p>
            <p className="flex items-center gap-1 text-[11px] font-semibold text-accent"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> {PROTECT.name}</p>
          </div>
          <button
            type="button"
            onClick={() => void placeOrder()}
            disabled={busy}
            className="press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
            {payment === 'cod' ? 'Place order' : 'Pay now'}
          </button>
        </div>
      </div>

      {demoPay && (
        <DemoPaySheet
          amount={demoPay.amount}
          onPay={() => {
            demoPay.orders.forEach((o) => updateSavedOrder(o.ref, { payment_status: 'held', payment_id: `demo_pay_${Date.now()}` }));
            finish(demoPay.orders.map((o) => ({ ref: o.ref, token: o.token!, total: o.total, seller_name: o.seller_name, created_at: o.created_at, order: { ...o, payment_status: 'held' } })));
          }}
          onCancel={() => setDemoPay(null)}
        />
      )}
    </div>
  );
}

function PayOption({ checked, disabled, onSelect, icon: Icon, title, text, tag }: {
  checked: boolean; disabled?: boolean; onSelect: () => void; icon: React.ElementType; title: string; text: string; tag?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-55',
        checked ? 'border-primary bg-primary/[0.04] ring-1 ring-primary' : 'hover:border-foreground/30'
      )}
    >
      <span className={cn('mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2', checked ? 'border-primary' : 'border-muted-foreground/40')}>
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Icon className="h-4 w-4 text-muted-foreground" aria-hidden /> {title}
          {tag && <span className="rounded-md bg-success/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-success">{tag}</span>}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{text}</span>
      </span>
    </button>
  );
}

/** Demo only: stands in for the payment window. No money moves. */
function DemoPaySheet({ amount, onPay, onCancel }: { amount: number; onPay: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Demo payment">
      <div className="w-full max-w-sm animate-fade-in rounded-t-2xl bg-card p-5 sm:rounded-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Demo payment</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{formatPrice(amount)}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          This preview has no payment gateway connected, so no money moves. On the live site this is the Razorpay window (UPI, cards, net banking).
        </p>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onCancel} className="h-11 flex-1 rounded-xl border text-sm font-semibold">Cancel</button>
          <button type="button" onClick={onPay} className="press h-11 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground">Pay (demo)</button>
        </div>
      </div>
    </div>
  );
}
