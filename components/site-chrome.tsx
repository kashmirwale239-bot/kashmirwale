import Link from 'next/link';
import { demoReason, getCategories } from '@/lib/catalog';
import { siteConfig } from '@/lib/site-config';
import type { Category } from '@/lib/types';
import { SearchOverlay } from './store/search-overlay';
import {
  BottomNav,
  CurrencySelect,
  MenuSheet,
  SearchButton,
  SearchField,
  CartLink,
} from './store/header-parts';
import { Container } from './store/sections';
import { WhatsAppFab } from './whatsapp-fab';

export function categoryTree(categories: Category[]) {
  const top = categories.filter((c) => !c.parent_slug);
  return top.map((c) => ({
    slug: c.slug,
    name: c.name,
    department: c.department ?? 'clothing',
    children: categories.filter((ch) => ch.parent_slug === c.slug).map((ch) => ({ slug: ch.slug, name: ch.name })),
  }));
}

export async function SiteChrome({ children }: { children: React.ReactNode }) {
  const categories = await getCategories().catch(() => [] as Category[]);
  const tree = categoryTree(categories);
  const demo = process.env.NODE_ENV !== 'production' ? demoReason() : null;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Skip to content
      </a>
      {demo && (
        <div className="bg-amber-100 px-4 py-1 text-center text-[11px] text-amber-900">
          Demo catalogue (dev only): {demo}
        </div>
      )}
      <div className="hidden bg-primary text-primary-foreground lg:block">
        <Container className="flex h-8 items-center justify-between text-xs">
          <p className="opacity-90">{siteConfig.announcement}</p>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="opacity-90 hover:opacity-100">
              Sell with us
            </Link>
            <Link href="/wishlist" className="opacity-90 hover:opacity-100">
              Wishlist
            </Link>
            <Link href="/contact" className="opacity-90 hover:opacity-100">
              Help
            </Link>
            <CurrencySelect className="[&_select]:bg-primary [&_select]:text-primary-foreground" />
          </div>
        </Container>
      </div>

      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
        <Container className="flex h-[var(--header-h)] items-center gap-2 lg:h-[4.25rem] lg:gap-6">
          <MenuSheet categories={tree} />
          <Link href="/" className="font-brand text-[24px] font-semibold lg:text-[28px]" aria-label={`${siteConfig.name} home`}>
            {siteConfig.name}
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-5 lg:flex">
            {tree.slice(0, 5).map((c) => (
              <Link key={c.slug} href={`/c/${c.slug}`} className="text-sm font-medium text-foreground/75 hover:text-foreground">
                {c.name}
              </Link>
            ))}
            <Link href="/guides" className="text-sm font-medium text-foreground/75 hover:text-foreground">
              Guides
            </Link>
          </nav>
          <div className="ml-auto hidden w-full max-w-sm lg:block">
            <SearchField className="h-10 shadow-none" />
          </div>
          <div className="ml-auto flex items-center lg:ml-0">
            <SearchButton className="lg:hidden" />
            <CartLink />
          </div>
        </Container>
      </header>

      <main id="main" className="pb-bottom-nav flex-1">
        {children}
      </main>
      <BottomNav />
      <WhatsAppFab />
      <SearchOverlay categories={categories.map((c) => ({ slug: c.slug, name: c.name }))} />
    </div>
  );
}
