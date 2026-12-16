import { NextResponse } from 'next/server';
import { anonDb, buyerMessage, isDemoCheckout } from '@/lib/protect-server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

/** Buyer's order page data. Needs the secret token from the buyer's own link. */
export async function GET(request: Request, { params }: { params: { ref: string } }) {
  const token = new URL(request.url).searchParams.get('t') ?? '';
  if (!token || (await isDemoCheckout())) return NextResponse.json({ error: 'not_found' }, { status: 404, headers });
  const { data, error } = await anonDb().rpc('get_protect_order', { p_ref: params.ref, p_token: token });
  if (error || !data) return NextResponse.json({ error: 'not_found' }, { status: 404, headers });
  return NextResponse.json({ order: data }, { headers });
}

/** Buyer asks for a return. Body: { token, kind: 'return' | 'authenticity', reason }. */
export async function POST(request: Request, { params }: { params: { ref: string } }) {
  if (await isDemoCheckout()) return NextResponse.json({ error: 'demo' }, { status: 400, headers });
  const b = (await request.json().catch(() => ({}))) as { token?: string; kind?: string; reason?: string };
  const reason = String(b.reason ?? '').trim();
  if (reason.length < 5) return NextResponse.json({ error: 'Tell us briefly what is wrong' }, { status: 400, headers });
  const { error } = await anonDb().rpc('request_protect_return', {
    p_ref: params.ref,
    p_token: String(b.token ?? ''),
    p_kind: b.kind === 'authenticity' ? 'authenticity' : 'return',
    p_reason: reason.slice(0, 450),
  });
  if (error) return NextResponse.json({ error: buyerMessage(error) }, { status: 400, headers });
  return NextResponse.json({ ok: true }, { headers });
}
