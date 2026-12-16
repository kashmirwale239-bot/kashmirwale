import Link from 'next/link';
import { Banknote, BadgeCheck, ChevronRight, RotateCcw, ShieldCheck } from 'lucide-react';
import type { Product } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ProductCard } from './product-card';

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', className)}>{children}</div>;
}

export function SectionHeading({
  title,
  eyebrow,
  href,
  linkLabel = 'View all',
  as: Tag = 'h2',
}: {
  title: string;
  eyebrow?: string;
  href?: string;
  linkLabel?: string;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
        )}
        <Tag className="font-display text-[26px] font-semibold leading-tight text-foreground sm:text-3xl">
          {title}
        </Tag>
      </div>
      {href && (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-0.5 text-sm font-medium text-secondary hover:underline"
        >
          {linkLabel}
          <ChevronRight className="h-4 w-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** Horizontal swipe rail on phones, grid on larger screens. */
export function ProductRail({
  title,
  eyebrow,
  href,
  products,
  priority = false,
}: {
  title: string;
  eyebrow?: string;
  href?: string;
  products: Product[];
  priority?: boolean;
}) {
  if (products.length === 0) return null;
  return (
    <section className="py-7 sm:py-10">
      <Container>
        <SectionHeading title={title} eyebrow={eyebrow} href={href} />
      </Container>
      <div className="rail mt-4 px-4 sm:hidden">
        {products.map((p, i) => (
          <ProductCard key={p.id} product={p} priority={priority && i < 2} className="w-[44vw] max-w-[190px] shrink-0" />
        ))}
        <div className="w-1 shrink-0" aria-hidden />
      </div>
      <Container className="hidden sm:block">
        <div className="mt-5 grid grid-cols-3 gap-x-5 gap-y-8 lg:grid-cols-4 xl:grid-cols-5">
          {products.slice(0, 10).map((p, i) => (
            <ProductCard key={p.id} product={p} priority={priority && i < 4} />
          ))}
        </div>
      </Container>
    </section>
  );
}

export function ProductGrid({ products, priorityCount = 4 }: { products: Product[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < priorityCount} />
      ))}
    </div>
  );
}

const TRUST = [
  { icon: ShieldCheck, title: 'Money held until delivery', text: 'Kashmirwale Protect on every order', href: '/protect' },
  { icon: RotateCcw, title: '7-day easy returns', text: 'One policy for every seller', href: '/protect' },
  { icon: Banknote, title: 'Cash on delivery', text: 'Check it, then pay', href: '/protect' },
  { icon: BadgeCheck, title: 'Every listing reviewed', text: 'Hand or machine work, labelled', href: '/our-story' },
];

export function TrustStrip({ className }: { className?: string }) {
  return (
    <div className={cn('rail px-4 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0', className)}>
      {TRUST.map(({ icon: Icon, title, text, href }) => (
        <Link
          key={title}
          href={href}
          className="flex w-[64vw] max-w-[260px] shrink-0 items-center gap-3 rounded-xl border bg-card px-3.5 py-3 sm:w-auto sm:max-w-none"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-semibold leading-tight">{title}</span>
            <span className="block truncate text-xs text-muted-foreground">{text}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-scrollbar overflow-x-auto">
      <ol className="flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" aria-hidden />}
            {item.href ? (
              <Link href={item.href} className="hover:text-foreground">
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className="text-foreground/80">
                {item.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
