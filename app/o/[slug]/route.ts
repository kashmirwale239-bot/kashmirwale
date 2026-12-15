import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { getProduct, isDemoCatalog, productUrl } from '@/lib/catalog';
import { siteConfig } from '@/lib/site-config';
import { formatPrice, normalizeWhatsAppNumber } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

/**
 * Order hand-off: log the order (with a reference code) and redirect to WhatsApp.
 * The price and vendor come from the database, never from the URL.
 */
export async function GET(request: Request, { params }: { params: { slug: string } }) {
  const url = new URL(request.url);
  const product = await getProduct(params.slug).catch(() => null);
  if (!product) {
    return NextResponse.redirect(new URL('/shop', url), 302);
  }

  const qty = Math.min(20, Math.max(1, Number(url.searchParams.get('qty')) || 1));
  const size = (url.searchParams.get('size') ?? '').slice(0, 20);
  const kind = url.searchParams.get('kind') === 'enquiry' ? 'enquiry' : 'order';
  const source = (url.searchParams.get('src') ?? '').slice(0, 60);
  // Pack sizes (food etc.) carry their own price; the chosen one is matched server-side, never trusted from the URL.
  const variant = product.variants?.find((v) => v.label === size);
  const unitPrice = variant?.price ?? product.price;
  const sizeLabel = product.variants?.length ? 'Pack' : 'Size';

  let ref = '';
  if (!isDemoCatalog) {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );
      const { data } = await supabase.rpc('create_order_enquiry', {
        p_slug: product.slug,
        p_quantity: qty,
        p_size: size,
        p_kind: kind,
        p_source: source,
      });
      if (typeof data === 'string') ref = data;
    } catch {
      // Logging must never block the buyer from reaching WhatsApp.
    }
  }

  const vendorNumber = normalizeWhatsAppNumber(product.vendor_whatsapp);
  const platformNumber = normalizeWhatsAppNumber(siteConfig.whatsappNumber);
  const number = vendorNumber.length >= 10 ? vendorNumber : platformNumber;
  const greeting =
    vendorNumber.length >= 10 && product.vendor_shop_name
      ? `Hello ${product.vendor_shop_name}!`
      : `Hello ${siteConfig.name}!`;

  const lines =
    kind === 'enquiry'
      ? [
          `${greeting} I have a question about this:`,
          '',
          `${product.name} (${product.code})`,
          productUrl(product),
          ref ? `Ref: ${ref}` : '',
        ]
      : [
          `${greeting} I'd like to order:`,
          '',
          `${product.name}`,
          `Code: ${product.code}`,
          size ? `${sizeLabel}: ${size}` : '',
          `Quantity: ${qty}`,
          `Price: ${formatPrice(unitPrice)} each`,
          productUrl(product),
          ref ? `Order ref: ${ref}` : '',
        ];
  const text = encodeURIComponent(lines.filter((l, i) => l !== '' || i === 1).join('\n'));
  const target = number ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;

  const res = NextResponse.redirect(target, 302);
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
