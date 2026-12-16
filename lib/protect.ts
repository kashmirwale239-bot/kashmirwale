/**
 * KashmirWale Protect: the platform-backed promise behind every checkout order.
 *
 * Why it exists: in the 100-buyer panel, 93 of 100 passed because of trust. They would
 * not pay a stranger on WhatsApp with returns "agreed with the seller". Protect moves the
 * money and the promise to KashmirWale: buyers pay KashmirWale (or pay cash on delivery),
 * KashmirWale holds the money until the return window closes, and one written policy
 * applies to every seller.
 *
 * Every rule lives here so the policy page, checkout, server routes and the owner panel
 * can never disagree. Shared by client and server code: no secrets in this file.
 */

export const PROTECT = {
  name: 'KashmirWale Protect',
  /** Days after delivery to ask for a return (size, fit, not as shown). */
  returnDays: 7,
  /** Days after delivery to claim "this is not hand-embroidered as listed": full refund. */
  authenticityDays: 30,
  /** Days to report a damaged, wrong or spoiled parcel (food included). */
  damageHours: 48,
  /** Refund is sent within this many business days of the return reaching the seller. */
  refundBusinessDays: 5,
  /** Cash on delivery: India only, orders up to this total. */
  codLimit: 15000,
  /** Free delivery in India at or above this order total; below it, the flat fee. */
  freeDeliveryFrom: 5000,
  deliveryFee: 99,
  /**
   * KashmirWale's commission on each seller order, kept when the payout is released.
   * NOT DECIDED YET (founder/CFO): change it here; it is shown only in the owner panel.
   */
  commissionRate: 0.1,
} as const;

export type PaymentMethod = 'cod' | 'online';
export type ProtectStatus = 'placed' | 'confirmed' | 'shipped' | 'delivered' | 'return_requested' | 'returned' | 'cancelled';
/** 'collected': cash on delivery, the seller's courier collected it, so the seller has the money. */
export type PaymentStatus = 'pending' | 'held' | 'collected' | 'released' | 'refunded';

export interface ProtectLine {
  slug: string;
  code: string;
  name: string;
  option: string;
  qty: number;
  unit: number;
  image?: string;
}

export interface ProtectBuyer {
  name: string;
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

/** One seller's part of a checkout. A cart with two sellers becomes two orders. */
export interface ProtectOrder {
  id: string;
  ref: string;
  token?: string;
  vendor_id: string | null;
  seller_name: string;
  lines: ProtectLine[];
  items_total: number;
  delivery_fee: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_id?: string | null;
  status: ProtectStatus;
  buyer: ProtectBuyer;
  tracking?: string | null;
  return_reason?: string | null;
  created_at: string;
  delivered_at?: string | null;
  /** Demo-only orders live in this browser, not in the database. */
  demo?: boolean;
}

export const STATUS_LABEL: Record<ProtectStatus, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  return_requested: 'Return requested',
  returned: 'Returned',
  cancelled: 'Cancelled',
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: 'Not paid yet',
  held: 'Held by KashmirWale',
  collected: 'Paid to seller (cash)',
  released: 'Settled with seller',
  refunded: 'Refunded',
};

export function deliveryFee(itemsTotal: number): number {
  return itemsTotal >= PROTECT.freeDeliveryFrom ? 0 : PROTECT.deliveryFee;
}

/** India PIN code: six digits, not starting with 0. */
export function isIndianPin(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

/** Indian mobile number: 10 digits starting 6-9, with or without +91 / 0. */
export function normalizeIndianPhone(raw: string): string | null {
  const d = raw.replace(/\D/g, '').replace(/^(91|0)(?=[6-9]\d{9}$)/, '');
  return /^[6-9]\d{9}$/.test(d) ? d : null;
}

export function codAllowed(total: number, pin: string): boolean {
  return isIndianPin(pin) && total <= PROTECT.codLimit;
}

const DAY = 86_400_000;

/** Whether a delivered order can still be returned, and until when. */
export function returnWindow(o: Pick<ProtectOrder, 'status' | 'delivered_at'>, now = Date.now()) {
  if (o.status !== 'delivered' || !o.delivered_at) return { open: false, authenticityOpen: false, until: null as Date | null };
  const at = new Date(o.delivered_at).getTime();
  return {
    open: now <= at + PROTECT.returnDays * DAY,
    authenticityOpen: now <= at + PROTECT.authenticityDays * DAY,
    until: new Date(at + PROTECT.returnDays * DAY),
  };
}

/**
 * Settling with the seller is due once the order is delivered and the return window has closed:
 * online ('held'): KashmirWale pays the seller; cash on delivery ('collected'): the seller pays KashmirWale its commission.
 */
export function payoutDue(o: Pick<ProtectOrder, 'status' | 'payment_status' | 'delivered_at'>, now = Date.now()): boolean {
  if ((o.payment_status !== 'held' && o.payment_status !== 'collected') || o.status !== 'delivered' || !o.delivered_at) return false;
  return now > new Date(o.delivered_at).getTime() + PROTECT.returnDays * DAY;
}

export function sellerPayout(total: number, fee: number): { commission: number; payout: number } {
  const items = total - fee;
  const commission = Math.round(items * PROTECT.commissionRate);
  return { commission, payout: total - commission };
}
