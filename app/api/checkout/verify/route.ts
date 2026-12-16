import { NextResponse } from 'next/server';
import { fetchRazorpayOrder, onlinePaymentMode, serviceDb, signatureValid } from '@/lib/protect-server';

export const dynamic = 'force-dynamic';

/**
 * Called by the browser after Razorpay reports success. The order is marked paid
 * (money held by Kashmirwale) only if the signature is valid AND Razorpay itself says
 * the payment order belongs to this checkout and is paid.
 */
export async function POST(request: Request) {
  if ((await onlinePaymentMode()) !== 'razorpay') return NextResponse.json({ error: 'Online payment is off' }, { status: 400 });
  const b = (await request.json().catch(() => ({}))) as Record<string, string>;
  const { checkoutId, razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = b;
  if (!checkoutId || !orderId || !paymentId || !signatureValid(orderId, paymentId, signature)) {
    return NextResponse.json({ error: 'We could not confirm this payment. If money was taken, it will be refunded automatically.' }, { status: 400 });
  }
  const rp = await fetchRazorpayOrder(orderId);
  if (!rp || rp.receipt !== checkoutId || rp.status !== 'paid') {
    return NextResponse.json({ error: 'Payment is still processing. Your order page will update shortly.' }, { status: 409 });
  }
  const { error } = await serviceDb().rpc('protect_mark_paid', { p_checkout: checkoutId, p_payment_id: paymentId });
  if (error) return NextResponse.json({ error: 'Payment received, but the order could not be updated. We will fix it and contact you.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
