'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { ChevronRight, Grid2X2, Heart, Home, Menu, MessageCircle, Package, Search, ShieldCheck, ShoppingCart, Store } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { displayCurrencies, navLinks, siteConfig } from '@/lib/site-config';
import { useCart, useCurrency, useWishlist } from '@/lib/local-store';
import { buildWhatsAppGeneralLink } from '@/lib/whatsapp';
import { openSearch } from './search-overlay';

interface NavCategory {
  slug: string;
  name: string;
  children: { slug: string; name: string }[];
}

export function SearchButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openSearch} aria-label="Search" className={cn('rounded-full p-2 hover:bg-muted', className)}>
      <Search className="h-[21px] w-[21px]" aria-hidden />
    </button>
  );
}

/** Looks like an input; opens the search overlay. Used in the desktop header and on mobile pages. */
export function SearchField({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openSearch}
      className={cn(
        'flex h-11 w-full items-center gap-2.5 rounded-xl border bg-card px-3.5 text-left text-[15px] text-muted-foreground shadow-sm transition hover:border-foreground/25',
        className
      )}
    >
      <Search className="h-[18px] w-[18px] shrink-0" aria-hidden />
      <span className="truncate">Search suits, crafts or a product code</span>
    </button>
  );
}

/** Header cart button: the count badge pops whenever something is added. */
export function CartLink({ className }: { className?: string }) {
  const { count } = useCart();
  return (
    <Link href="/cart" aria-label={`Cart${count ? `, ${count} item${count === 1 ? '' : 's'}` : ''}`} className={cn('relative rounded-full p-2 hover:bg-muted', className)}>
      <ShoppingCart className="h-[22px] w-[22px]" aria-hidden />
      {count > 0 && (
        <span key={count} className="animate-heart-pop absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-secondary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}

export function WishlistLink({ className }: { className?: string }) {
  const { count } = useWishlist();
  return (
    <Link href="/wishlist" aria-label={`Wishlist${count ? `, ${count} saved` : ''}`} className={cn('relative rounded-full p-2 hover:bg-muted', className)}>
      <Heart className="h-[21px] w-[21px]" aria-hidden />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-secondary-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}

export function CurrencySelect({ className }: { className?: string }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <label className={cn('inline-flex items-center gap-1.5 text-xs', className)}>
      <span className="sr-only">Show prices in</span>
      <select
        value={currency.code}
        onChange={(e) => setCurrency(e.target.value)}
        className="rounded-md border-0 bg-transparent py-1 pr-1 text-xs font-medium outline-none"
      >
        {displayCurrencies.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function MenuSheet({ categories }: { categories: NavCategory[] }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button type="button" aria-label="Open menu" className="-ml-2 rounded-full p-2 hover:bg-muted lg:hidden">
          <Menu className="h-[22px] w-[22px]" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[86vw] max-w-sm flex-col gap-0 overflow-y-auto p-0">
        <div className="border-b px-5 pb-4 pt-5">
          <SheetTitle className="font-brand text-2xl font-semibold">{siteConfig.name}</SheetTitle>
          <p className="mt-0.5 text-xs text-muted-foreground">{siteConfig.tagline}</p>
        </div>
        <nav aria-label="Categories" className="px-2 py-3">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Shop by category</p>
          {categories.map((c) => (
            <div key={c.slug}>
              <Link href={`/c/${c.slug}`} onClick={close} className="flex items-center justify-between rounded-lg px-3 py-3 text-[15px] font-medium hover:bg-muted">
                {c.name}
                <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
              </Link>
              {c.children.length > 0 && (
                <div className="mb-1 ml-3 border-l pl-2">
                  {c.children.map((ch) => (
                    <Link key={ch.slug} href={`/c/${ch.slug}`} onClick={close} className="block rounded-lg px-3 py-2 text-sm text-foreground/80 hover:bg-muted">
                      {ch.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
        <nav aria-label="Site" className="border-t px-2 py-3">
          {navLinks.filter((l) => l.href !== '/').map((l) => (
            <Link key={l.href} href={l.href} onClick={close} className="block rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
              {l.label}
            </Link>
          ))}
          <Link href="/wishlist" onClick={close} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
            <Heart className="h-4 w-4" aria-hidden /> My wishlist
          </Link>
          <Link href="/orders" onClick={close} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
            <Package className="h-4 w-4" aria-hidden /> My orders
          </Link>
          <Link href="/protect" onClick={close} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm hover:bg-muted">
            <ShieldCheck className="h-4 w-4 text-accent" aria-hidden /> Kashmirwale Protect
          </Link>
          <Link href="/admin" onClick={close} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-secondary hover:bg-muted">
            <Store className="h-4 w-4" aria-hidden /> Sell on {siteConfig.name}
          </Link>
        </nav>
        <div className="mt-auto flex items-center justify-between border-t px-5 py-4">
          <span className="text-xs text-muted-foreground">Currency</span>
          <CurrencySelect />
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** App-style bottom tab bar on phones. Hidden on product pages, which have their own buy bar. */
export function BottomNav() {
  const pathname = usePathname();
  const { count } = useCart();
  if (pathname.startsWith('/p/') || pathname.startsWith('/admin') || pathname.startsWith('/checkout')) return null;
  const item = 'flex flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium';
  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  return (
    <nav
      aria-label="Quick navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur lg:hidden"
    >
      <div className="flex h-[var(--bottom-nav-h)] items-stretch">
        <Link href="/" className={cn(item, active('/') ? 'text-foreground' : 'text-muted-foreground')}>
          <Home key={String(active('/'))} className={cn('h-[22px] w-[22px]', active('/') && 'tab-pop')} aria-hidden /> Home
        </Link>
        <Link href="/categories" className={cn(item, active('/categories') || active('/c/') ? 'text-foreground' : 'text-muted-foreground')}>
          <Grid2X2 key={String(active('/categories') || active('/c/'))} className={cn('h-[22px] w-[22px]', (active('/categories') || active('/c/')) && 'tab-pop')} aria-hidden /> Categories
        </Link>
        <button type="button" onClick={openSearch} className={cn(item, 'text-muted-foreground')}>
          <Search className="h-[22px] w-[22px]" aria-hidden /> Search
        </button>
        <Link href="/cart" className={cn(item, 'relative', active('/cart') ? 'text-foreground' : 'text-muted-foreground')}>
          <ShoppingCart key={String(active('/cart'))} className={cn('h-[22px] w-[22px]', active('/cart') && 'tab-pop')} aria-hidden /> Cart
          {count > 0 && (
            <span key={count} className="animate-heart-pop absolute left-1/2 top-1.5 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-secondary-foreground">
              {count}
            </span>
          )}
        </Link>
        <a href={buildWhatsAppGeneralLink()} target="_blank" rel="noopener noreferrer" className={cn(item, 'text-whatsapp')}>
          <MessageCircle className="h-[22px] w-[22px]" aria-hidden /> Chat
        </a>
      </div>
    </nav>
  );
}
