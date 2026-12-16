'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Lock, MessageCircle, Minus, Plus, Ruler, Share2, ShoppingCart, Video } from 'lucide-react';
import { useCart } from '@/lib/local-store';
import { showSnackbar } from './snackbar';
import { cn } from '@/lib/utils';
import { useShare } from '@/lib/use-share';
import { track } from '@/lib/activity';
import type { Variant } from '@/lib/types';
import { buildWhatsAppGeneralLink, orderHref } from '@/lib/whatsapp';
import { ProtectBadge } from './protect-badge';
import { Price } from './price';
import { WishlistButton } from './wishlist-button';

interface BuyBoxProps {
  slug: string;
  name: string;
  price: number;
  mrp?: number | null;
  sizes: string;
  variants?: Variant[];
  department?: string;
  available: boolean;
  url: string;
  code?: string;
  vendorWhatsapp?: string | null;
  shopName?: string | null;
}

export function BuyBox({ slug, name, price, mrp, sizes, variants = [], department = 'clothing', available, url, code, vendorWhatsapp, shopName }: BuyBoxProps) {
  const hasVariants = variants.length > 0;
  const options = hasVariants ? variants.map((v) => v.label) : sizes.split(',').map((s) => s.trim()).filter(Boolean);
  // Pack sizes: preselect the first available one so the price is concrete. Clothing sizes: buyer must choose.
  const [size, setSize] = useState(hasVariants ? (variants.find((v) => v.available !== false) ?? variants[0]).label : '');
  const variant = variants.find((v) => v.label === size);
  const shownPrice = variant?.price ?? price;
  const shownMrp = variant ? variant.mrp : mrp;
  const optionWord = hasVariants ? 'pack size' : 'size';
  const [qty, setQty] = useState(1);
  const [needSize, setNeedSize] = useState(false);
  const { share, copied } = useShare();

  // Available: "Buy now" goes to the protected checkout. Sold out: ask the seller on WhatsApp.
  const href = available
    ? `/checkout?buy=${encodeURIComponent(`${slug}|${size}|${qty}`)}`
    : orderHref(slug, { kind: 'enquiry', source: 'pdp' });
  const videoHref = buildWhatsAppGeneralLink(
    `Hello${shopName ? ` ${shopName}` : ''}! Before I order on Kashmirwale, could you send a short video of the actual piece${department === 'clothing' ? ', including the back of the embroidery' : ''}?\n\n${name}${code ? ` (${code})` : ''}${size ? `\n${hasVariants ? 'Pack' : 'Size'}: ${size}` : ''}\n${url}`,
    vendorWhatsapp
  );

  const cart = useCart();
  const askForSize = () => {
    setNeedSize(true);
    document.getElementById('size-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const addToCart = () => {
    if (options.length > 0 && !size) return askForSize();
    cart.add(slug, size, qty);
    showSnackbar(`Added to cart${size ? ` · ${size}` : ''}`, { label: 'View cart', href: '/cart' });
  };
  const cartButton = (className?: string) =>
    available ? (
      <button
        type="button"
        onClick={addToCart}
        className={cn('press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-primary bg-card text-[15px] font-semibold text-primary hover:bg-primary/5', className)}
      >
        <ShoppingCart className="h-5 w-5" aria-hidden /> Add to cart
      </button>
    ) : null;

  const onOrder = (e: React.MouseEvent) => {
    if (available && options.length > 0 && !size) {
      e.preventDefault();
      setNeedSize(true);
      document.getElementById('size-picker')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    track({ type: 'order', slug });
  };

  const orderButton = (className?: string) =>
    available ? (
      <Link
        href={href}
        onClick={onOrder}
        rel="nofollow"
        className={cn('press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-semibold text-primary-foreground hover:brightness-110', className)}
      >
        <Lock className="h-4 w-4" aria-hidden /> Buy now
      </Link>
    ) : (
      <a
        href={href}
        onClick={onOrder}
        target="_blank"
        rel="nofollow noopener noreferrer"
        className={cn('press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border-2 border-whatsapp text-[15px] font-semibold text-whatsapp', className)}
      >
        <MessageCircle className="h-5 w-5" aria-hidden /> Ask about restock
      </a>
    );

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <Price price={shownPrice} mrp={shownMrp} size="lg" />
        <div className="flex gap-1.5 lg:hidden">
          <WishlistButton slug={slug} name={name} variant="outline" />
          <button
            type="button"
            onClick={() => void share({ title: name, text: name, url })}
            aria-label={copied ? 'Link copied' : 'Share'}
            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border bg-card"
          >
            {copied ? <Check className="h-[18px] w-[18px] text-success" aria-hidden /> : <Share2 className="h-[18px] w-[18px]" aria-hidden />}
          </button>
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes</p>
      {available && <ProtectBadge className="mt-2" food={department === 'food'} />}

      {options.length > 0 && (
        <div id="size-picker" className="mt-6">
          <div className="flex items-center justify-between">
            <p className={cn('text-sm font-semibold', needSize && 'text-destructive')}>
              {needSize ? `Please choose a ${optionWord}` : `Select ${optionWord}`}
            </p>
            {department === 'clothing' && (
              <Link href="/guides/kashmiri-suit-size-guide" className="inline-flex items-center gap-1 text-sm font-medium text-secondary">
                <Ruler className="h-4 w-4" aria-hidden /> Size guide
              </Link>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label={hasVariants ? 'Pack size' : 'Size'}>
            {options.map((s) => {
              const v = variants.find((x) => x.label === s);
              const off = v?.available === false;
              return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={size === s}
                disabled={off}
                onClick={() => {
                  setSize(s);
                  setNeedSize(false);
                }}
                className={cn(
                  'min-w-[3.25rem] rounded-xl border px-3 text-sm font-medium transition disabled:opacity-40 disabled:line-through',
                  v ? 'flex h-14 flex-col items-center justify-center leading-tight' : 'h-11',
                  size === s ? 'border-foreground bg-foreground text-background' : 'bg-card hover:border-foreground/40',
                  needSize && 'border-destructive/50'
                )}
              >
                {s}
                {v && <span className={cn('text-[11px] font-normal', size === s ? 'opacity-80' : 'text-muted-foreground')}>₹{v.price.toLocaleString('en-IN')}</span>}
              </button>
              );
            })}
          </div>
        </div>
      )}

      {available && (
        <div className="mt-5 flex items-center gap-3">
          <p className="text-sm font-semibold">Quantity</p>
          <div className="flex items-center rounded-xl border bg-card">
            <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3 disabled:opacity-30">
              <Minus className="h-4 w-4" aria-hidden />
            </button>
            <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
              {qty}
            </span>
            <button type="button" aria-label="Increase quantity" disabled={qty >= 10} onClick={() => setQty((q) => Math.min(10, q + 1))} className="p-3 disabled:opacity-30">
              <Plus className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}

      {available && (
        <a
          href={videoHref}
          target="_blank"
          rel="nofollow noopener noreferrer"
          onClick={() => track({ type: 'order', slug })}
          className="mt-5 flex items-center gap-3 rounded-xl border border-whatsapp/40 bg-whatsapp/5 p-3 text-sm hover:bg-whatsapp/10"
        >
          <Video className="h-5 w-5 shrink-0 text-whatsapp" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="font-semibold">Ask for a video of this piece</span>
            <span className="block text-xs text-muted-foreground">The seller sends a video of the actual item on WhatsApp before you buy.</span>
          </span>
        </a>
      )}

      {/* Desktop actions */}
      <div className="mt-6 hidden gap-2.5 lg:flex">
        {cartButton()}
        {orderButton()}
        <WishlistButton slug={slug} name={name} variant="outline" />
        <button
          type="button"
          onClick={() => void share({ title: name, text: name, url })}
          aria-label={copied ? 'Link copied' : 'Share'}
          className="inline-flex h-12 w-12 items-center justify-center rounded-xl border bg-card hover:border-foreground/30"
        >
          {copied ? <Check className="h-[18px] w-[18px] text-success" aria-hidden /> : <Share2 className="h-[18px] w-[18px]" aria-hidden />}
        </button>
      </div>
      <p className="mt-3 hidden text-xs text-muted-foreground lg:block">
        Pay online or choose cash on delivery. Your money is held by Kashmirwale until your return window closes, never paid to the seller up front.
      </p>

      {/* Mobile sticky bar */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 px-3 pt-2.5 backdrop-blur lg:hidden">
        <div className="flex gap-2 pb-2.5">
          {cartButton()}
          {orderButton()}
        </div>
      </div>
    </div>
  );
}
