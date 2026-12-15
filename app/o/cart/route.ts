import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { getAllProducts, isDemoCatalog, productUrl } from '@/lib/catalog';
import { siteConfig } from '@/lib/site-config';
import { formatPrice, normalizeWhatsAppNumber } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

/**
 * Cart checkout for ONE seller: /o/cart?i=slug|option|qty&i=…
 * Logs every line as an order (each gets a reference) and opens WhatsApp with one
 * combined message. Prices and the seller come from the catalogue, never from the URL.
 * Lines from another seller are ignored (the cart page sends one request per seller).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const all = await getAllProducts().catch(() => []);
  const bySlug = new Map(all.map((p) => [p.slug, p]));

  const lines = url.searchParams
    .getAll('i')
    .slice(0, 30)
    .map((raw) => {
      const [slug = '', option = '', q = '1'] = raw.split('|');
      const product = bySlug.get(slug);
      if (!product || !product.available) return null;
      const variant = product.variants?.find((v) => v.label === option);
      return {
        product,
        option: option.slice(0, 20),
        qty: Math.min(20, Math.max(1, Number(q) || 1)),
        unit: variant?.price ?? product.price,
      };
    })
    .filter(Boolean) as { product: (typeof all)[number]; option: string; qty: number; unit: number }[];

  if (!lines.length) return NextResponse.redirect(new URL('/cart', url), 302);

  const vendorId = lines[0].product.vendor_id;
  const mine = lines.filter((l) => l.product.vendor_id === vendorId);
  const seller = mine[0].product;

  const refs: string[] = [];
  if (!isDemoCatalog) {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    for (const l of mine) {
      try {
        const { data } = await supabase.rpc('create_order_enquiry', {
          p_slug: l.product.slug,
          p_quantity: l.qty,
          p_size: l.option,
          p_kind: 'order',
          p_source: 'cart',
        });
        refs.push(typeof data === 'string' ? data : '');
      } catch {
        refs.push(''); // logging must never block the buyer from reaching WhatsApp
      }
    }
  }

  const vendorNumber = normalizeWhatsAppNumber(seller.vendor_whatsapp);
  const platformNumber = normalizeWhatsAppNumber(siteConfig.whatsappNumber);
  const number = vendorNumber.length >= 10 ? vendorNumber : platformNumber;
  const greeting = vendorNumber.length >= 10 && seller.vendor_shop_name ? `Hello ${seller.vendor_shop_name}!` : `Hello ${siteConfig.name}!`;
  const optionWord = (p: (typeof all)[number]) => (p.variants?.length ? 'Pack' : 'Size');
  const total = mine.reduce((s, l) => s + l.unit * l.qty, 0);

  const text = [
    `${greeting} I'd like to order ${mine.length} item${mine.length === 1 ? '' : 's'}:`,
    '',
    ...mine.flatMap((l, i) => [
      `${i + 1}. ${l.product.name} (${l.product.code})`,
      `   ${l.option ? `${optionWord(l.product)}: ${l.option} · ` : ''}Qty: ${l.qty} · ${formatPrice(l.unit)} each`,
      `   ${productUrl(l.product)}`,
      refs[i] ? `   Ref: ${refs[i]}` : '',
    ]).filter(Boolean),
    '',
    `Items total: ${formatPrice(total)} (before delivery)`,
  ].join('\n');

  const res = NextResponse.redirect(`https://wa.me/${number}?text=${encodeURIComponent(text)}`, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
