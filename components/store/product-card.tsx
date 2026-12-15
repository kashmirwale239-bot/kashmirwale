import Image from 'next/image';
import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Price } from './price';
import { WishlistButton } from './wishlist-button';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
}

/**
 * Clean marketplace card: photo first, no buy button on the grid (it competes with the
 * photo and lowers click-through to the product page, where the order happens).
 */
export function ProductCard({ product, priority = false, className }: ProductCardProps) {
  const second = product.images?.[1];
  return (
    <article className={cn('card-lift group relative flex flex-col', className)}>
      <Link
        href={`/p/${product.slug}`}
        className="relative block aspect-[3/4] overflow-hidden rounded-xl bg-muted"
      >
        <Image
          src={product.image}
          alt={`${product.name}${product.craft ? `, ${product.craft} work` : ''}${product.colour ? `, ${product.colour}` : ''}`}
          fill
          sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
          className={cn(
            'object-cover transition duration-500 group-hover:scale-[1.03]',
            second && 'group-hover:opacity-0'
          )}
          priority={priority}
        />
        {second && (
          <Image
            src={second}
            alt=""
            fill
            sizes="(max-width: 640px) 48vw, (max-width: 1024px) 31vw, 23vw"
            className="object-cover opacity-0 transition duration-500 group-hover:opacity-100"
          />
        )}
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {product.featured && (
            <span className="rounded-md bg-white/95 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground shadow-sm">
              Bestseller
            </span>
          )}
          {product.gi_certified && (
            <span className="rounded-md bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
              GI certified
            </span>
          )}
        </div>
        {!product.available && (
          <span className="absolute inset-x-0 bottom-0 bg-black/60 py-1.5 text-center text-[11px] font-medium uppercase tracking-wider text-white">
            Sold out · Enquire
          </span>
        )}
      </Link>
      <WishlistButton slug={product.slug} name={product.name} className="absolute right-2 top-2" />

      <div className="flex flex-1 flex-col px-0.5 pt-2.5">
        {product.vendor_shop_name && (
          <p className="flex items-center gap-1 truncate text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            <span className="truncate">{product.vendor_shop_name}</span>
            {product.vendor_verified && <BadgeCheck className="h-3 w-3 shrink-0 text-accent" aria-label="Verified seller" />}
          </p>
        )}
        <Link href={`/p/${product.slug}`} className="mt-0.5">
          <h3 className="line-clamp-2 text-[13.5px] leading-snug text-foreground/90 group-hover:text-foreground sm:text-sm">
            {product.name}
          </h3>
        </Link>
        <Price price={product.price} mrp={product.mrp} className="mt-1" />
      </div>
    </article>
  );
}
