import { createHmac, timingSafeEqual } from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { demoReason, getAllProducts } from './catalog';

/**
 * Server-only helpers for Kashmirwale Protect.
 *
 * Online payment needs three server settings (never NEXT_PUBLIC):
 *   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET   from the Razorpay dashboard
 *   SUPABASE_SERVICE_ROLE_KEY              so only this server can mark an order paid
 * Without them, checkout offers cash on delivery only. In demo mode (no database) the
 * payment step is simulated so the whole flow can be tried.
 */

const env = (k: string) => process.env[k]?.trim() || '';

/**
 * True when the shop is showing demo products (no database, or in development the tables
 * are missing). Checkout then keeps orders in the browser and says clearly they are not real.
 */
export async function isDemoCheckout(): Promise<boolean> {
  await getAllProducts().catch(() => []);
  return demoReason() !== null;
}

export async function onlinePaymentMode(): Promise<'razorpay' | 'demo' | 'off'> {
  if (await isDemoCheckout()) return 'demo';
  return env('RAZORPAY_KEY_ID') && env('RAZORPAY_KEY_SECRET') && env('SUPABASE_SERVICE_ROLE_KEY') ? 'razorpay' : 'off';
}

export function anonDb() {
  return createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('NEXT_PUBLIC_SUPABASE_ANON_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function serviceDb() {
  return createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function razorpayAuth() {
  return 'Basic ' + Buffer.from(`${env('RAZORPAY_KEY_ID')}:${env('RAZORPAY_KEY_SECRET')}`).toString('base64');
}

export function razorpayKeyId() {
  return env('RAZORPAY_KEY_ID');
}

/** Creates the payment order at Razorpay. `receipt` is our checkout id, checked again on verify. */
export async function createRazorpayOrder(amountRupees: number, receipt: string) {
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: razorpayAuth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: Math.round(amountRupees * 100), currency: 'INR', receipt, notes: { checkout_id: receipt } }),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error('The payment service did not respond. Try again or choose cash on delivery.');
  return (await res.json()) as { id: string; amount: number };
}

export async function fetchRazorpayOrder(id: string) {
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(id)}`, {
    headers: { Authorization: razorpayAuth() },
    cache: 'no-store',
  });
  if (!res.ok) return null;
  return (await res.json()) as { id: string; receipt: string; status: string; amount: number; amount_paid: number };
}

/** Razorpay's checkout signature: HMAC-SHA256 of "order_id|payment_id" with the key secret. */
export function signatureValid(orderId: string, paymentId: string, signature: string): boolean {
  const expected = createHmac('sha256', env('RAZORPAY_KEY_SECRET')).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature || '');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Supabase errors from our functions carry a buyer-friendly message; anything else gets a generic one. */
export function buyerMessage(err: unknown): string {
  const msg = typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : '';
  if (/function .* does not exist|relation .* does not exist|schema cache/i.test(msg)) {
    return 'Checkout is being set up. Please order on WhatsApp for now.';
  }
  return msg && msg.length < 160 ? msg : 'Something went wrong. Please try again.';
}
