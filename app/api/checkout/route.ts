import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getAllProducts } from '@/lib/catalog';
import {
  PROTECT, type PaymentMethod, type ProtectBuyer, type ProtectLine, type ProtectOrder,
  codAllowed, deliveryFee, isIndianPin, normalizeIndianPhone,
} from '@/lib/protect';
import { anonDb, buyerMessage, createRazorpayOrder, isDemoCheckout, onlinePaymentMode, razorpayKeyId } from '@/lib/protect-server';

export const dynamic = 'force-dynamic';

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store' } });

/** What checkout can offer right now (online payment needs the gateway keys). */
export async function GET() {
  return NextResponse.json({ online: await onlinePaymentMode(), demo: await isDemoCheckout(), codLimit: PROTECT.codLimit }, { headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Places a Protect order. Body: { items: [{slug, option, qty}], buyer, payment }.
 * The cart is split into one order per seller. Prices always come from the catalogue
 * (and, with a database, are computed again inside create_protect_order).
 */
export async function POST(request: Request) {
  let body: { items?: unknown; buyer?: Partial<ProtectBuyer>; payment?: string };
  try {
    body = await request.json();
  } catch {
    return fail('Bad request');
  }

  const payment = body.payment as PaymentMethod;
  if (payment !== 'cod' && payment !== 'online') return fail('Choose how you want to pay');
  const b = body.buyer ?? {};
  const phone = normalizeIndianPhone(String(b.phone ?? ''));
  const buyer: ProtectBuyer = {
    name: String(b.name ?? '').trim().slice(0, 80),
    phone: phone ?? '',
    email: String(b.email ?? '').trim().slice(0, 120),
    address: String(b.address ?? '').trim().slice(0, 300),
    city: String(b.city ?? '').trim().slice(0, 60),
    state: String(b.state ?? '').trim().slice(0, 60),
    pincode: String(b.pincode ?? '').trim(),
  };
  if (buyer.name.length < 2) return fail('Enter your name');
  if (!phone) return fail('Enter a valid 10-digit mobile number');
  if (!isIndianPin(buyer.pincode)) return fail('Enter a valid 6-digit PIN code');
  if (buyer.address.length < 8) return fail('Enter your full address');
  if (!buyer.city || !buyer.state) return fail('Enter your city and state');

  const raw = Array.isArray(body.items) ? body.items.slice(0, 30) : [];
  const all = await getAllProducts().catch(() => []);
  const bySlug = new Map(all.map((p) => [p.slug, p]));

  // Price every line from the catalogue and group by seller.
  const groups = new Map<string, { vendorId: string | null; seller: string; items: { slug: string; option: string; qty: number }[]; lines: ProtectLine[] }>();
  for (const r of raw as { slug?: unknown; option?: unknown; qty?: unknown }[]) {
    const p = bySlug.get(String(r?.slug ?? ''));
    if (!p || !p.available) return fail('An item in your cart is no longer available. Please check your cart.');
    const option = String(r.option ?? '').slice(0, 20);
    const qty = Math.min(20, Math.max(1, Math.floor(Number(r.qty) || 1)));
    const unit = p.variants?.find((v) => v.label === option)?.price ?? p.price;
    const key = p.vendor_id ?? 'platform';
    if (!groups.has(key)) groups.set(key, { vendorId: p.vendor_id, seller: p.vendor_shop_name || 'KashmirWale', items: [], lines: [] });
    const g = groups.get(key)!;
    g.items.push({ slug: p.slug, option, qty });
    g.lines.push({ slug: p.slug, code: p.code, name: p.name, option, qty, unit, image: p.image });
  }
  if (!groups.size) return fail('Your cart is empty');

  const totals = Array.from(groups.values()).map((g) => {
    const items = g.lines.reduce((s, l) => s + l.unit * l.qty, 0);
    return items + deliveryFee(items);
  });
  const grand = totals.reduce((s, t) => s + t, 0);

  if (payment === 'cod' && !totals.every((t) => codAllowed(t, buyer.pincode))) {
    return fail(`Cash on delivery is available for orders up to ₹${PROTECT.codLimit.toLocaleString('en-IN')} per seller. Please pay online.`);
  }
  const mode = await onlinePaymentMode();
  if (payment === 'online' && mode === 'off') return fail('Online payment is not switched on yet. Please choose cash on delivery.');

  const checkoutId = randomUUID();

  // Demo mode (no database): build the orders here; the browser keeps them.
  if (await isDemoCheckout()) {
    const now = new Date().toISOString();
    const orders: ProtectOrder[] = Array.from(groups.values()).map((g, i) => {
      const items = g.lines.reduce((s, l) => s + l.unit * l.qty, 0);
      const fee = deliveryFee(items);
      return {
        id: `${checkoutId}-${i}`,
        ref: `KW-D${String(Date.now()).slice(-5)}${i}`,
        token: randomUUID().replace(/-/g, ''),
        vendor_id: g.vendorId,
        seller_name: g.seller,
        lines: g.lines,
        items_total: items,
        delivery_fee: fee,
        total: items + fee,
        payment_method: payment,
        payment_status: 'pending',
        status: 'placed',
        buyer,
        created_at: now,
        demo: true,
      };
    });
    return NextResponse.json({ checkoutId, orders, pay: payment === 'online' ? { mode: 'demo', amount: grand } : null }, { headers: { 'Cache-Control': 'no-store' } });
  }

  // Live: one database order per seller.
  const db = anonDb();
  const placed: { ref: string; token: string; total: number; seller_name: string }[] = [];
  for (const g of Array.from(groups.values())) {
    const { data, error } = await db.rpc('create_protect_order', { p_checkout: checkoutId, p_items: g.items, p_payment: payment, p_buyer: buyer });
    if (error) return fail(buyerMessage(error));
    const d = data as { ref: string; token: string; total: number };
    placed.push({ ref: d.ref, token: d.token, total: Number(d.total), seller_name: g.seller });
  }

  let pay: { mode: 'razorpay'; key: string; orderId: string; amount: number } | null = null;
  if (payment === 'online') {
    const amount = placed.reduce((s, o) => s + o.total, 0);
    try {
      const rp = await createRazorpayOrder(amount, checkoutId);
      pay = { mode: 'razorpay', key: razorpayKeyId(), orderId: rp.id, amount };
    } catch (e) {
      return fail(e instanceof Error ? e.message : 'Payment could not start');
    }
  }
  return NextResponse.json({ checkoutId, placed, pay }, { headers: { 'Cache-Control': 'no-store' } });
}
