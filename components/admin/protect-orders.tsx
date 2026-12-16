'use client';

import { useMemo, useState } from 'react';
import { MapPin, MessageCircle, Phone, ShieldCheck, Truck } from 'lucide-react';
import type { AdminApi } from '@/lib/admin-api';
import {
  PAYMENT_LABEL, PROTECT, STATUS_LABEL, payoutDue, sellerPayout,
  type PaymentStatus, type ProtectOrder, type ProtectStatus,
} from '@/lib/protect';
import { cn } from '@/lib/utils';
import { siteConfig } from '@/lib/site-config';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';
import { Btn, Card, Empty, Segmented, StatCard, inr, timeAgo } from './kit';

type Filter = 'act' | 'all' | 'transit' | 'delivered' | 'returns' | 'closed';
const DAY = 86_400_000;

const STATUS_CLS: Record<ProtectStatus, string> = {
  placed: 'bg-blue-50 text-blue-700',
  confirmed: 'bg-indigo-50 text-indigo-700',
  shipped: 'bg-amber-50 text-amber-800',
  delivered: 'bg-emerald-50 text-emerald-700',
  return_requested: 'bg-red-50 text-red-700',
  returned: 'bg-muted text-muted-foreground',
  cancelled: 'bg-muted text-muted-foreground',
};
const PAY_CLS: Record<PaymentStatus, string> = {
  pending: 'bg-muted text-muted-foreground',
  held: 'bg-accent/10 text-accent',
  collected: 'bg-amber-50 text-amber-800',
  released: 'bg-emerald-50 text-emerald-700',
  refunded: 'bg-muted text-muted-foreground',
};

const awaitingPayment = (o: ProtectOrder) => o.payment_method === 'online' && o.payment_status === 'pending';

/** What needs someone's attention: the seller ships, the owner handles returns and payouts. */
function needsAction(o: ProtectOrder, owner: boolean) {
  if (awaitingPayment(o)) return false;
  if (o.status === 'placed' || o.status === 'confirmed') return true;
  if (owner && o.status === 'return_requested') return true;
  if (owner && payoutDue(o)) return true;
  if (owner && o.status === 'cancelled' && o.payment_status === 'held') return true;
  return false;
}

/**
 * Kashmirwale Protect orders for the owner (all sellers, money controls) and for a
 * seller (their own orders: confirm, ship with tracking, mark delivered).
 */
export function ProtectOrdersView({
  api,
  orders,
  role,
  onChanged,
  sellerWhatsapp,
}: {
  api: AdminApi;
  orders: ProtectOrder[];
  role: 'owner' | 'seller';
  onChanged: (msg: string) => void;
  /** Owner only: seller id -> WhatsApp number, for sellers who work on WhatsApp only. */
  sellerWhatsapp?: Map<string, string>;
}) {
  const owner = role === 'owner';
  const [filter, setFilter] = useState<Filter>('act');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; msg: string } | null>(null);

  const groups = useMemo(() => {
    const by = (f: (o: ProtectOrder) => boolean) => orders.filter(f);
    return {
      act: by((o) => needsAction(o, owner)),
      all: orders,
      transit: by((o) => o.status === 'shipped'),
      delivered: by((o) => o.status === 'delivered'),
      returns: by((o) => o.status === 'return_requested' || o.status === 'returned'),
      closed: by((o) => o.status === 'cancelled' || o.payment_status === 'released' || o.payment_status === 'refunded'),
    } satisfies Record<Filter, ProtectOrder[]>;
  }, [orders, owner]);

  // Online payments: Kashmirwale holds the money and pays sellers. Cash on delivery: sellers collect it and owe the commission.
  const held = orders.filter((o) => o.payment_status === 'held');
  const due = held.filter((o) => payoutDue(o));
  const heldTotal = held.reduce((s, o) => s + o.total, 0);
  const dueTotal = due.reduce((s, o) => s + sellerPayout(o.total, o.delivery_fee).payout, 0);
  const paidOut = orders
    .filter((o) => o.payment_status === 'released' && o.payment_method === 'online')
    .reduce((s, o) => s + sellerPayout(o.total, o.delivery_fee).payout, 0);
  const pendingPayout = held.filter((o) => o.status !== 'return_requested').reduce((s, o) => s + sellerPayout(o.total, o.delivery_fee).payout, 0);
  const collected = orders.filter((o) => o.payment_status === 'collected' && o.status === 'delivered');
  const commissionOwed = collected.reduce((s, o) => s + sellerPayout(o.total, o.delivery_fee).commission, 0);

  async function run(o: ProtectOrder, fn: () => Promise<void>, msg: string) {
    setBusy(o.id);
    setError(null);
    try {
      await fn();
      onChanged(msg);
    } catch (e) {
      setError({ id: o.id, msg: e instanceof Error ? e.message : 'Something went wrong' });
    } finally {
      setBusy(null);
    }
  }

  const list = groups[filter];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {owner ? (
          <>
            <StatCard label="Held by Kashmirwale" value={inr(heldTotal)} hint={`${held.length} orders`} />
            <StatCard label="Payouts due now" value={inr(dueTotal)} hint={`${due.length} sellers to pay`} tone={due.length ? 'warn' : 'default'} onClick={() => setFilter('act')} />
            <StatCard label="Returns to handle" value={orders.filter((o) => o.status === 'return_requested').length} tone={orders.some((o) => o.status === 'return_requested') ? 'warn' : 'default'} onClick={() => setFilter('returns')} />
            <StatCard label="Commission owed by sellers" value={inr(commissionOwed)} hint={`${collected.length} cash-on-delivery order${collected.length === 1 ? '' : 's'}`} />
          </>
        ) : (
          <>
            <StatCard label="To confirm or ship" value={orders.filter((o) => (o.status === 'placed' || o.status === 'confirmed') && !awaitingPayment(o)).length} tone="warn" onClick={() => setFilter('act')} />
            <StatCard label="In transit" value={groups.transit.length} onClick={() => setFilter('transit')} />
            <StatCard label="Your payouts on the way" value={inr(pendingPayout)} hint="Paid after the return window" />
            {commissionOwed > 0 ? (
              <StatCard label="Commission you owe" value={inr(commissionOwed)} hint="On cash-on-delivery orders" tone="warn" />
            ) : (
              <StatCard label="Paid to you" value={inr(paidOut)} tone="good" />
            )}
          </>
        )}
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'act', label: 'Needs action', count: groups.act.length },
          { value: 'all', label: 'All', count: groups.all.length },
          { value: 'transit', label: 'Shipped', count: groups.transit.length },
          { value: 'delivered', label: 'Delivered', count: groups.delivered.length },
          { value: 'returns', label: 'Returns', count: groups.returns.length },
          { value: 'closed', label: 'Closed', count: groups.closed.length },
        ]}
      />

      {list.length === 0 ? (
        <Empty
          icon={ShieldCheck}
          title={filter === 'act' ? 'Nothing needs you right now' : 'No orders here'}
          text="Orders placed through checkout appear here. Online payments are held by Kashmirwale until the return window closes; cash on delivery is collected by the seller."
        />
      ) : (
        <div className="space-y-2.5">
          {list.map((o) => (
            <OrderCard
              key={o.id}
              o={o}
              owner={owner}
              sellerPhone={o.vendor_id ? sellerWhatsapp?.get(o.vendor_id) : undefined}
              busy={busy === o.id}
              error={error?.id === o.id ? error.msg : null}
              onStatus={(s, tracking) => run(o, () => api.setProtectStatus(o.id, s, tracking), `${o.ref} marked ${STATUS_LABEL[s].toLowerCase()}`)}
              onPayment={(p) => run(o, () => api.setProtectPayment(o.id, p), p === 'released' ? `${o.ref}: payout released to ${o.seller_name}` : `${o.ref}: refund recorded`)}
            />
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {owner
          ? `Kashmirwale keeps ${Math.round(PROTECT.commissionRate * 100)}% commission on items when a payout is released (change it in lib/protect.ts). Pay sellers by bank transfer or UPI, then tap “Release”.`
          : `You are paid for each order ${PROTECT.returnDays} days after delivery, less the Kashmirwale commission, unless the buyer returns it. Never ask a buyer to pay you directly.`}
      </p>
    </div>
  );
}

/** The order as a WhatsApp message to the seller: everything needed to pack and ship. */
function sellerMessage(o: ProtectOrder) {
  const pay =
    o.payment_method === 'online'
      ? `PREPAID to Kashmirwale (${inr(o.total)}). Do not collect any money from the buyer.`
      : `Cash on delivery: collect ${inr(o.total)} from the buyer. Kashmirwale commission on this order: ${inr(sellerPayout(o.total, o.delivery_fee).commission)}.`;
  return [
    `New ${siteConfig.name} order ${o.ref}`,
    '',
    ...o.lines.map((l) => `• ${l.name} (${l.code})${l.option ? `, ${l.option}` : ''} × ${l.qty}`),
    '',
    `Ship to: ${o.buyer.name}`,
    `${o.buyer.address}, ${o.buyer.city}, ${o.buyer.state} ${o.buyer.pincode}`,
    `Phone: +91 ${o.buyer.phone}`,
    '',
    `Payment: ${pay}`,
    '',
    'Please reply "OK" to confirm, then send the courier name and tracking number once shipped.',
  ].join('\n');
}

function OrderCard({
  o, owner, sellerPhone, busy, error, onStatus, onPayment,
}: {
  o: ProtectOrder;
  owner: boolean;
  sellerPhone?: string;
  busy: boolean;
  error: string | null;
  onStatus: (s: ProtectStatus, tracking?: string) => void;
  onPayment: (p: 'released' | 'refunded') => void;
}) {
  const [tracking, setTracking] = useState(o.tracking ?? '');
  const { commission, payout } = sellerPayout(o.total, o.delivery_fee);
  const releaseOn = o.delivered_at ? new Date(new Date(o.delivered_at).getTime() + PROTECT.returnDays * DAY) : null;
  const waiting = awaitingPayment(o);
  const confirmMoney = (text: string, fn: () => void) => {
    if (window.confirm(text)) fn();
  };

  return (
    <Card className="p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-1.5 text-sm font-bold">
            {o.ref}
            <span className={cn('rounded-md px-1.5 py-0.5 text-[11px] font-semibold', STATUS_CLS[o.status])}>{STATUS_LABEL[o.status]}</span>
            <span className={cn('rounded-md px-1.5 py-0.5 text-[11px] font-semibold', PAY_CLS[o.payment_status])}>
              {o.payment_method === 'cod' && o.payment_status === 'pending' ? 'Cash on delivery' : waiting ? 'Awaiting payment' : PAYMENT_LABEL[o.payment_status]}
            </span>
          </p>
          <p className="mt-1 text-sm">
            {o.lines.map((l) => `${l.name}${l.option ? ` (${l.option})` : ''} × ${l.qty}`).join(', ')}
          </p>
          {owner && <p className="text-xs text-muted-foreground">Seller: {o.seller_name}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-bold tabular-nums">{inr(o.total)}</p>
          <p className="text-xs text-muted-foreground">{timeAgo(o.created_at)}</p>
        </div>
      </div>

      {!waiting && o.status !== 'cancelled' && (
        <div className="mt-2.5 space-y-1 rounded-lg bg-muted/60 px-3 py-2 text-[13px]">
          <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> <span><span className="font-semibold">{o.buyer.name}</span>, {o.buyer.address}, {o.buyer.city}, {o.buyer.state} {o.buyer.pincode}</span></p>
          <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" aria-hidden /> <a href={`tel:+91${o.buyer.phone}`} className="font-medium underline">+91 {o.buyer.phone}</a></p>
          {o.tracking && <p className="flex items-center gap-2"><Truck className="h-3.5 w-3.5 shrink-0" aria-hidden /> {o.tracking}</p>}
        </div>
      )}

      {owner && !awaitingPayment(o) && o.status !== 'cancelled' && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {normalizeWhatsAppNumber(sellerPhone).length >= 10 && (
            <a
              href={`https://wa.me/${normalizeWhatsAppNumber(sellerPhone)}?text=${encodeURIComponent(sellerMessage(o))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="press inline-flex h-9 items-center gap-1.5 rounded-lg bg-whatsapp px-3 text-[13px] font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> Send to seller
            </a>
          )}
          <a
            href={`https://wa.me/91${o.buyer.phone}?text=${encodeURIComponent(`Hello ${o.buyer.name.split(' ')[0]}, this is ${siteConfig.name} about your order ${o.ref}.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-whatsapp px-3 text-[13px] font-semibold text-whatsapp"
          >
            <MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp buyer
          </a>
        </div>
      )}

      {o.return_reason && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800"><span className="font-semibold">Return reason:</span> {o.return_reason}</p>
      )}

      {waiting && <p className="mt-2 text-xs text-muted-foreground">The buyer has not finished paying. Do not ship until this shows as held by Kashmirwale.</p>}

      {/* Seller (and owner) moves the order forward */}
      {!waiting && o.status === 'placed' && (
        <div className="mt-3 flex gap-2">
          <Btn size="sm" disabled={busy} onClick={() => onStatus('confirmed')}>Confirm order</Btn>
          <Btn size="sm" variant="ghost" disabled={busy} onClick={() => confirmMoney(`Cancel ${o.ref}?${o.payment_status === 'held' ? ' The buyer will be refunded.' : ''}`, () => onStatus('cancelled'))}>Cancel</Btn>
        </div>
      )}
      {o.status === 'confirmed' && (
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor={`trk-${o.id}`}>Courier and tracking number for {o.ref}</label>
          <input
            id={`trk-${o.id}`}
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            placeholder="Courier and tracking number"
            className="h-9 min-w-0 flex-1 rounded-lg border bg-card px-2.5 text-sm"
          />
          <Btn size="sm" disabled={busy || !tracking.trim()} onClick={() => onStatus('shipped', tracking)}>Mark shipped</Btn>
        </div>
      )}
      {o.status === 'shipped' && (
        <div className="mt-3">
          <Btn size="sm" disabled={busy} onClick={() => onStatus('delivered')}>Mark delivered</Btn>
        </div>
      )}

      {/* Money: cash on delivery, the seller has the cash and owes the commission */}
      {o.status === 'delivered' && o.payment_status === 'collected' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2 text-[13px]">
          <span>
            {owner ? `${o.seller_name} collected ${inr(o.total)} in cash. Commission to collect: ` : `You collected ${inr(o.total)} in cash. Commission to pay Kashmirwale: `}
            <span className="font-semibold">{inr(commission)}</span>
            {!payoutDue(o) && releaseOn && <span className="text-muted-foreground"> · after {releaseOn.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
          </span>
          {owner && payoutDue(o) && (
            <Btn size="sm" variant="good" disabled={busy} onClick={() => confirmMoney(`Mark the ${inr(commission)} commission for ${o.ref} as received from ${o.seller_name}?`, () => onPayment('released'))}>
              Commission received
            </Btn>
          )}
        </div>
      )}

      {/* Money: online, Kashmirwale holds it */}
      {o.status === 'delivered' && o.payment_status === 'held' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2 text-[13px]">
          <span>
            Payout {inr(payout)}
            {owner && <span className="text-muted-foreground"> (commission {inr(commission)})</span>}
            {!payoutDue(o) && releaseOn && <span className="text-muted-foreground"> · due {releaseOn.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>}
          </span>
          {owner && payoutDue(o) && (
            <Btn size="sm" variant="good" disabled={busy} onClick={() => confirmMoney(`Release ${inr(payout)} to ${o.seller_name} for ${o.ref}? Do this after you have sent the money.`, () => onPayment('released'))}>
              Release payout
            </Btn>
          )}
        </div>
      )}
      {owner && o.payment_status === 'collected' && o.status === 'return_requested' && (
        <p className="mt-2 text-xs text-muted-foreground">
          Cash on delivery: the seller has the money and must refund the buyer within {PROTECT.refundBusinessDays} business days of the parcel coming back.
          If they do not, Kashmirwale refunds the buyer (our promise) and recovers {inr(o.total)} from the seller.
        </p>
      )}
      {owner && (o.payment_status === 'held' || o.payment_status === 'collected') && (o.status === 'return_requested' || o.status === 'cancelled') && (
        <div className="mt-3 flex gap-2">
          <Btn
            size="sm"
            variant="danger"
            disabled={busy}
            onClick={() =>
              confirmMoney(
                o.payment_status === 'collected'
                  ? `Mark ${o.ref} as refunded? Do this once ${o.buyer.name} confirms the seller returned ${inr(o.total)}.`
                  : `Refund ${inr(o.total)} to ${o.buyer.name} for ${o.ref}? Do this after the refund has been sent.`,
                () => onPayment('refunded')
              )
            }
          >
            {o.payment_status === 'collected' ? 'Seller refunded buyer' : `Refund ${inr(o.total)}`}
          </Btn>
          {o.payment_status === 'collected' && (
            <Btn
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                confirmMoney(
                  `Kashmirwale refunds ${inr(o.total)} to ${o.buyer.name} for ${o.ref}? Do this after you have sent the money, then recover ${inr(o.total)} from ${o.seller_name}.`,
                  () => onPayment('refunded')
                )
              }
            >
              We refunded ({inr(o.total)} to recover)
            </Btn>
          )}
          {o.status === 'return_requested' && (
            <Btn size="sm" variant="ghost" disabled={busy} onClick={() => onStatus('delivered')}>Reject return</Btn>
          )}
        </div>
      )}
      {owner && o.payment_method === 'cod' && o.payment_status === 'pending' && o.status === 'cancelled' && (
        <p className="mt-2 text-xs text-muted-foreground">Cancelled before payment. Nothing to refund.</p>
      )}
      {error && <p className="mt-2 text-xs font-medium text-destructive">{error}</p>}
    </Card>
  );
}
