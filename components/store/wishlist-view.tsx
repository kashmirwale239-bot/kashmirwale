'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Heart, MessageCircle } from 'lucide-react';
import type { Product } from '@/lib/types';
import { useWishlist } from '@/lib/local-store';
import { buildWhatsAppGeneralLink, formatPrice } from '@/lib/whatsapp';
import { ProductGrid } from './sections';

export function WishlistView() {
  const { slugs } = useWishlist();
  const [products, setProducts] = useState<Product[] | null>(null);
  const key = slugs.join(',');

  useEffect(() => {
    if (!key) {
      setProducts([]);
      return;
    }
    fetch(`/api/products?slugs=${encodeURIComponent(key)}`)
      .then((r) => r.json())
      .then((d: { products: Product[] }) => setProducts(d.products))
      .catch(() => setProducts([]));
  }, [key]);

  if (products === null) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }

  // Only show items still saved (un-saving from a card updates instantly).
  const visible = products.filter((p) => slugs.includes(p.slug));

  if (visible.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed px-6 py-14 text-center">
        <Heart className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
        <p className="mt-4 font-display text-2xl font-semibold">Nothing saved yet</p>
        <p className="mt-1 text-sm text-muted-foreground">Tap the heart on any design to keep it here.</p>
        <Link href="/shop" className="mt-5 inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">
          Start shopping
        </Link>
      </div>
    );
  }

  const message = [
    'Hello! I would like to ask about these pieces from my wishlist:',
    '',
    ...visible.map((p) => `• ${p.name} (${p.code}), ${formatPrice(p.price)}`),
  ].join('\n');

  return (
    <div>
      <a
        href={buildWhatsAppGeneralLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        className="mb-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-whatsapp text-sm font-semibold text-white sm:inline-flex sm:px-6"
      >
        <MessageCircle className="h-5 w-5" aria-hidden /> Send my wishlist on WhatsApp
      </a>
      <ProductGrid products={visible} />
    </div>
  );
}
