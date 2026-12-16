'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Check, ChevronRight, CircleCheck, Copy, Loader2, MessageCircle, PackageSearch, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { updateSavedOrder, useSavedOrders } from '@/lib/local-store';
import { PAYMENT_LABEL, PROTECT, STATUS_LABEL, returnWindow, type ProtectOrder, type ProtectStatus } from '@/lib/protect';
import { cn } from '@/lib/utils';
import { buildWhatsAppGeneralLink, formatPrice } from '@/lib/whatsapp';

const STEPS: ProtectStatus[] = ['placed', 'confirmed', 'shipped', 'delivered'];
const date = (s?: string | null) => (s ? new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export function MyOrders() {
  const saved = useSavedOrders();
  const fresh = useSearchParams().get('new');
  if (!saved.length) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-14 text-center">
        <PackageSearch className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
        <p className="mt-3 text-lg font-semibold">No orders on this device yet</p>
        <p className="mt-1 text-sm text-muted-foreground">Orders you place with Kashmirwale Protect show up here.</p>
        <Link href="/shop" className="press mt-5 inline-flex h-11 items-center rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground">Start shopping</Link>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {fresh && (
        <div className="flex items-center gap-3 rounded-2xl bg-success/10 p-4 text-success animate-fade-in">
          <CircleCheck className="h-6 w-6 shrink-0" aria-hidden />
          <p className="text-sm font-semibold">Order placed. Your items come from more than one seller, so each has its own order number below.</p>
        </div>
      )}
      {saved.map((o) => {
        const status = o.order?.status;
        return (
          <Link key={o.ref} href={`/orders/${o.ref}?t=${o.token}`} className="flex items-center gap-3 rounded-2xl border bg-card p-4 hover:border-foreground/30">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-bold">
                {o.ref}
                {status && <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-semibold">{STATUS_LABEL[status]}</span>}
              </p>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">{o.seller_name} · {date(o.created_at)}</p>
            </div>
            <p className="font-bold tabular-nums">{formatPrice(o.total)}</p>
            <ChevronRight className="h-5 w-5 text-muted-foreground" aria-hidden />
          </Link>
        );
      })}
    </div>
  );
}

export function OrderView({ refCode }: { refCode: string }) {
  const params = useSearchParams();
  const saved = useSavedOrders().find((o) => o.ref === refCode);
  const token = params.get('t') || saved?.token || '';
  const isNew = params.get('new') === '1';
  const [live, setLive] = useState<ProtectOrder | null>(null);
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading');

  const load = useCallback(async () => {
    if (saved?.order) return setState('ok');
    if (!token) return setState('missing');
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(refCode)}?t=${encodeURIComponent(token)}`, { cache: 'no-store' });
      if (!r.ok) return setState('missing');
      const d = await r.json();
      setLive({ ...d.order, token, items_total: Number(d.order.items_total), delivery_fee: Number(d.order.delivery_fee), total: Number(d.order.total) });
      setState('ok');
    } catch {
      setState('missing');
    }
  }, [refCode, token, saved?.order]);

  useEffect(() => {
    void load();
  }, [load]);

  const order = saved?.order ?? live;

  if (state === 'loading') return <div className="shimmer h-96 rounded-2xl" aria-busy="true" />;
  if (state === 'missing' || !order) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-14 text-center">
        <PackageSearch className="mx-auto h-12 w-12 text-muted-foreground" aria-hidden />
        <p className="mt-3 text-lg font-semibold">We could not open order {refCode}</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Open it from the link in your confirmation, or message us with the order number.</p>
        <a href={buildWhatsAppGeneralLink(`Hello Kashmirwale! I need help with order ${refCode}.`)} target="_blank" rel="noopener noreferrer" className="press mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-whatsapp px-5 text-sm font-semibold text-white">
          <MessageCircle className="h-4 w-4" aria-hidden /> Get help on WhatsApp
        </a>
      </div>
    );
  }

  const stepIndex = STEPS.indexOf(order.status === 'return_requested' || order.status === 'returned' ? 'delivered' : order.status);
  const win = returnWindow(order);

  return (
    <div className="space-y-4">
      {isNew && (
        <div className="flex items-start gap-3 rounded-2xl bg-success/10 p-4 text-success animate-fade-in">
          <CircleCheck className="h-7 w-7 shrink-0" aria-hidden />
          <div>
            <p className="font-bold">Order placed</p>
            <p className="text-sm text-success/90">
              {order.seller_name} will confirm it soon. We&apos;ll keep you updated on {order.buyer.phone ? `+91 ${order.buyer.phone}` : 'WhatsApp'}.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Order</p>
          <h1 className="font-display text-[28px] font-semibold leading-tight">{order.ref}</h1>
          <p className="text-sm text-muted-foreground">Placed {date(order.created_at)} · Sold by {order.seller_name}</p>
        </div>
        <CopyLink />
      </div>

      <MoneyCard order={order} until={win.until} />

      {order.status === 'cancelled' ? (
        <div className="rounded-2xl border bg-card p-4 text-sm"><p className="font-semibold">This order was cancelled.</p></div>
      ) : (
        <section className="rounded-2xl border bg-card p-4">
          <ol className="grid grid-cols-4 gap-1" aria-label="Order progress">
            {STEPS.map((s, i) => (
              <li key={s} className="flex flex-col items-center text-center">
                <span className={cn('flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold', i <= stepIndex ? 'border-success bg-success text-white' : 'border-muted-foreground/30 text-muted-foreground')}>
                  {i <= stepIndex ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
                </span>
                <span className={cn('mt-1.5 text-[11px] font-semibold', i <= stepIndex ? 'text-foreground' : 'text-muted-foreground')}>{STATUS_LABEL[s]}</span>
              </li>
            ))}
          </ol>
          {order.tracking && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm">
              <Truck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span><span className="font-semibold">Tracking:</span> {order.tracking}</span>
            </p>
          )}
          {(order.status === 'return_requested' || order.status === 'returned') && (
            <p className="mt-4 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <span className="font-semibold">{STATUS_LABEL[order.status]}.</span>{' '}
                {order.status === 'return_requested'
                  ? `We will arrange pickup and refund you within ${PROTECT.refundBusinessDays} business days of the item reaching the seller.`
                  : 'Your refund has been sent.'}
                {order.return_reason && <span className="block text-xs opacity-80">Reason: {order.return_reason}</span>}
              </span>
            </p>
          )}
        </section>
      )}

      {(win.open || win.authenticityOpen) && <ReturnForm order={order} canReturn={win.open} onDone={load} />}

      <section className="rounded-2xl border bg-card">
        <ul className="divide-y">
          {order.lines.map((l) => (
            <li key={`${l.slug}|${l.option}`} className="flex gap-3 p-3.5">
              <Link href={`/p/${l.slug}`} className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                {l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-cover" />}
              </Link>
              <div className="min-w-0 flex-1 text-sm">
                <Link href={`/p/${l.slug}`} className="line-clamp-2 font-medium hover:underline">{l.name}</Link>
                <p className="text-xs text-muted-foreground">{l.code}{l.option && ` · ${l.option}`} · Qty {l.qty}</p>
              </div>
              <p className="text-sm font-bold tabular-nums">{formatPrice(l.unit * l.qty)}</p>
            </li>
          ))}
        </ul>
        <dl className="space-y-1.5 border-t p-3.5 text-sm">
          <div className="flex justify-between"><dt>Items</dt><dd className="tabular-nums">{formatPrice(order.items_total)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd className="tabular-nums">{order.delivery_fee ? formatPrice(order.delivery_fee) : 'Free'}</dd></div>
          <div className="flex justify-between border-t pt-1.5 font-bold"><dt>Total</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
        </dl>
      </section>

      <section className="rounded-2xl border bg-card p-4 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Delivering to</p>
        <p className="mt-1.5 font-semibold">{order.buyer.name}</p>
        <p className="text-muted-foreground">{order.buyer.address}, {order.buyer.city}, {order.buyer.state} {order.buyer.pincode}</p>
      </section>

      <a
        href={buildWhatsAppGeneralLink(`Hello Kashmirwale! I have a question about order ${order.ref}.`)}
        target="_blank"
        rel="noopener noreferrer"
        className="press flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-whatsapp text-sm font-semibold text-whatsapp"
      >
        <MessageCircle className="h-4 w-4" aria-hidden /> Help with this order
      </a>
      <p className="text-center text-xs text-muted-foreground">
        Bookmark this page: its link is the key to your order. <Link href="/orders" className="underline">All my orders</Link>
      </p>
    </div>
  );
}

function MoneyCard({ order, until }: { order: ProtectOrder; until: Date | null }) {
  const amount = formatPrice(order.total);
  const text = (() => {
    const { payment_method: m, payment_status: s } = order;
    if (s === 'refunded') return `${amount} has been refunded to you.`;
    if (s === 'released') return m === 'cod' ? 'Your return window has closed. Thank you for shopping.' : `Your return window has closed and ${order.seller_name} has been paid. Thank you for shopping.`;
    if (s === 'collected') return `You paid ${amount} on delivery.${until ? ` You can still ask for a return until ${until.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}.` : ''} If a return is accepted, the seller refunds you by UPI or bank transfer. If they have not within ${PROTECT.refundBusinessDays} business days, Kashmirwale refunds you itself.`;
    if (m === 'online' && s === 'pending') return 'Waiting for your payment. If money left your account, it will show here within a few minutes.';
    if (m === 'cod' && s === 'pending') return `Pay ${amount} in cash or UPI when the parcel arrives. Open and check it first.`;
    return `${amount} is held by Kashmirwale, not the seller.${until ? ` ${order.seller_name} is paid only after your return window closes on ${until.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}.` : ' The seller is paid only after your return window closes.'}`;
  })();
  return (
    <section className="rounded-2xl border border-accent/30 bg-accent/[0.06] p-4">
      <p className="flex items-center gap-2 text-sm font-bold">
        <ShieldCheck className="h-5 w-5 text-accent" aria-hidden /> {PROTECT.name}
        <span className="ml-auto rounded-md bg-card px-2 py-0.5 text-[11px] font-semibold">
          {order.payment_method === 'cod' && order.payment_status === 'pending' ? 'Cash on delivery' : PAYMENT_LABEL[order.payment_status]}
        </span>
      </p>
      <p className="mt-1.5 text-sm">{text}</p>
      <Link href="/protect" className="mt-1.5 inline-block text-xs font-semibold text-accent hover:underline">Your Protect rights</Link>
    </section>
  );
}

function ReturnForm({ order, canReturn, onDone }: { order: ProtectOrder; canReturn: boolean; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<'return' | 'authenticity'>(canReturn ? 'return' : 'authenticity');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (reason.trim().length < 5) return setError('Tell us briefly what is wrong');
    setBusy(true);
    setError('');
    try {
      if (order.demo) {
        updateSavedOrder(order.ref, {
          status: 'return_requested',
          return_reason: `${kind === 'authenticity' ? 'Not genuine as listed: ' : ''}${reason.trim()}`,
        });
      } else {
        const r = await fetch(`/api/orders/${encodeURIComponent(order.ref)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: order.token, kind, reason }),
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not send the request');
      }
      onDone();
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send the request');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="press flex h-12 w-full items-center justify-center gap-2 rounded-xl border bg-card text-sm font-semibold">
        <RotateCcw className="h-4 w-4" aria-hidden /> Return or report a problem
      </button>
    );
  }
  return (
    <section className="rounded-2xl border bg-card p-4">
      <p className="font-bold">What went wrong?</p>
      <div className="mt-3 space-y-2" role="radiogroup">
        {canReturn && (
          <label className={cn('flex cursor-pointer gap-3 rounded-xl border p-3 text-sm', kind === 'return' && 'border-primary ring-1 ring-primary')}>
            <input type="radio" name="kind" checked={kind === 'return'} onChange={() => setKind('return')} className="mt-1" />
            <span><span className="font-semibold">Return it</span><span className="block text-xs text-muted-foreground">Wrong size, not as shown, damaged or wrong item. Within {PROTECT.returnDays} days of delivery.</span></span>
          </label>
        )}
        <label className={cn('flex cursor-pointer gap-3 rounded-xl border p-3 text-sm', kind === 'authenticity' && 'border-primary ring-1 ring-primary')}>
          <input type="radio" name="kind" checked={kind === 'authenticity'} onChange={() => setKind('authenticity')} className="mt-1" />
          <span><span className="font-semibold">It is not genuine as listed</span><span className="block text-xs text-muted-foreground">Full refund if it is not what the listing promised, such as machine work sold as hand embroidery. Within {PROTECT.authenticityDays} days.</span></span>
        </label>
      </div>
      <label htmlFor="ret-reason" className="mt-3 block text-[13px] font-semibold">Tell us more</label>
      <textarea id="ret-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: the colour is very different from the photos" className="mt-1 w-full rounded-xl border bg-card px-3.5 py-3 text-sm" />
      <p className="mt-1 text-xs text-muted-foreground">We may ask for a photo on WhatsApp. Keep the piece unworn and unwashed, with tags.</p>
      {error && <p className="mt-2 text-sm font-medium text-destructive">{error}</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => setOpen(false)} className="h-11 flex-1 rounded-xl border text-sm font-semibold">Cancel</button>
        <button type="button" disabled={busy} onClick={() => void submit()} className="press inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />} Send request
        </button>
      </div>
    </section>
  );
}

function CopyLink() {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard?.writeText(window.location.href.replace(/&?new=1/, ''));
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-semibold"
    >
      {done ? <Check className="h-3.5 w-3.5 text-success" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {done ? 'Link copied' : 'Copy order link'}
    </button>
  );
}
