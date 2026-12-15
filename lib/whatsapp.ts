import { siteConfig } from './site-config';

export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

export function discountPercent(price: number, mrp?: number | null): number {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

/**
 * Link for every "Order / Enquire on WhatsApp" button. It goes through /o/[slug], which
 * logs the order with a reference code and then redirects to WhatsApp.
 */
export function orderHref(
  slug: string,
  opts: { size?: string; qty?: number; kind?: 'order' | 'enquiry'; source?: string } = {}
): string {
  const params = new URLSearchParams();
  if (opts.size) params.set('size', opts.size);
  if (opts.qty && opts.qty > 1) params.set('qty', String(opts.qty));
  if (opts.kind === 'enquiry') params.set('kind', 'enquiry');
  if (opts.source) params.set('src', opts.source);
  const qs = params.toString();
  return `/o/${slug}${qs ? `?${qs}` : ''}`;
}

export function getWhatsAppNumber(): string {
  return siteConfig.whatsappNumber.replace(/[^0-9]/g, '');
}

export function isWhatsAppConfigured(): boolean {
  return getWhatsAppNumber().length >= 10;
}

export function normalizeWhatsAppNumber(number: string | null | undefined): string {
  return (number ?? '').replace(/[^0-9]/g, '');
}

export interface WhatsAppOrderMessage {
  code: string;
  name: string;
  price: number;
  productUrl: string;
  quantity?: number;
  size?: string;
  vendorWhatsapp?: string | null;
  shopName?: string | null;
}

export function buildWhatsAppOrderLink({
  code,
  name,
  price,
  productUrl,
  quantity = 1,
  size,
  vendorWhatsapp,
  shopName,
}: WhatsAppOrderMessage): string {
  const vendorNumber = normalizeWhatsAppNumber(vendorWhatsapp);
  const number = vendorNumber.length >= 10 ? vendorNumber : getWhatsAppNumber();
  const greeting = vendorNumber.length >= 10
    ? `Hello ${shopName || 'there'}!`
    : `Hello ${siteConfig.name}!`;
  const message = [
    `${greeting} I'd like to order:`,
    '',
    `Product: ${name}`,
    `Code: ${code}`,
    `Price: ${formatPrice(price)} each`,
    `Quantity: ${quantity}`,
    size ? `Size: ${size}` : '',
    `Link: ${productUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppGeneralLink(message?: string, vendorWhatsapp?: string | null): string {
  const vendorNumber = normalizeWhatsAppNumber(vendorWhatsapp);
  const number = vendorNumber.length >= 10 ? vendorNumber : getWhatsAppNumber();
  const text = message || `Hello ${siteConfig.name}! I have a question about your suits.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}
