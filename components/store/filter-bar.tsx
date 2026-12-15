'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowUpDown, Check, SlidersHorizontal, X } from 'lucide-react';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

export interface FacetData {
  crafts: [string, number][];
  sizes: [string, number][];
}

const SORTS = [
  { value: '', label: 'Recommended' },
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
];

const PRICES = [
  { min: '', max: '3000', label: 'Under ₹3,000' },
  { min: '3000', max: '5000', label: '₹3,000 – ₹5,000' },
  { min: '5000', max: '8000', label: '₹5,000 – ₹8,000' },
  { min: '8000', max: '', label: '₹8,000 and above' },
];

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free size'];

function useParamsState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    start(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { params, set, pending };
}

function FilterGroups({ facets, onDone }: { facets: FacetData; onDone?: () => void }) {
  const { params, set } = useParamsState();
  const craft = params.get('craft');
  const size = params.get('size');
  const min = params.get('min') ?? '';
  const max = params.get('max') ?? '';
  const inStock = params.get('stock') === '1';
  const sizes = [...facets.sizes].sort(
    (a, b) => (SIZE_ORDER.indexOf(a[0]) + 99) % 99 - (SIZE_ORDER.indexOf(b[0]) + 99) % 99
  );

  const chip = (activeState: boolean) =>
    cn(
      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition',
      activeState ? 'border-foreground bg-foreground text-background' : 'bg-card hover:border-foreground/40'
    );

  return (
    <div className="space-y-6">
      <label className="flex items-center justify-between gap-3 text-sm font-medium">
        In stock only
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => set({ stock: e.target.checked ? '1' : null })}
          className="h-5 w-5 accent-[hsl(var(--primary))]"
        />
      </label>
      {facets.crafts.length > 0 && (
        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Craft</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {facets.crafts.map(([c, n]) => (
              <button key={c} type="button" onClick={() => set({ craft: craft === c ? null : c })} className={chip(craft === c)}>
                {c} <span className="text-xs opacity-60">{n}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {sizes.length > 0 && (
        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Size</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sizes.map(([s]) => (
              <button key={s} type="button" onClick={() => set({ size: size === s ? null : s })} className={cn(chip(size === s), 'min-w-[3rem] justify-center')}>
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Price</legend>
        <div className="mt-2.5 grid gap-2">
          {PRICES.map((p) => {
            const on = p.min === min && p.max === max;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => set(on ? { min: null, max: null } : { min: p.min || null, max: p.max || null })}
                className={cn('flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-sm', on ? 'border-foreground bg-muted font-medium' : 'bg-card')}
              >
                {p.label}
                {on && <Check className="h-4 w-4" aria-hidden />}
              </button>
            );
          })}
        </div>
      </fieldset>
      {onDone && (
        <button type="button" onClick={onDone} className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground">
          Show results
        </button>
      )}
    </div>
  );
}

export function FilterSidebar({ facets }: { facets: FacetData }) {
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-24">
        <p className="mb-4 font-semibold">Filters</p>
        <FilterGroups facets={facets} />
      </div>
    </aside>
  );
}

export function FilterBar({ facets, total }: { facets: FacetData; total: number }) {
  const { params, set, pending } = useParamsState();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sort = params.get('sort') ?? '';
  const active = [
    params.get('craft') && { key: 'craft', label: params.get('craft')! },
    params.get('size') && { key: 'size', label: `Size ${params.get('size')}` },
    (params.get('min') || params.get('max')) && {
      key: 'price',
      label: `₹${params.get('min') || '0'} – ${params.get('max') ? `₹${params.get('max')}` : 'up'}`,
    },
    params.get('stock') && { key: 'stock', label: 'In stock' },
  ].filter(Boolean) as { key: string; label: string }[];

  const clear = (key: string) =>
    key === 'price' ? set({ min: null, max: null }) : set({ [key]: null });

  return (
    <>
      <div className="sticky top-[var(--header-h)] z-30 -mx-4 border-b bg-background/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
        <div className="flex items-center gap-2">
          <p className={cn('mr-auto text-sm text-muted-foreground transition', pending && 'opacity-50')}>
            {total} {total === 1 ? 'item' : 'items'}
          </p>
          <button type="button" onClick={() => setSortOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm font-medium lg:hidden">
            <ArrowUpDown className="h-4 w-4" aria-hidden /> Sort
          </button>
          <button type="button" onClick={() => setFiltersOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm font-medium lg:hidden">
            <SlidersHorizontal className="h-4 w-4" aria-hidden /> Filter
            {active.length > 0 && <span className="rounded-full bg-secondary px-1.5 text-[11px] text-secondary-foreground">{active.length}</span>}
          </button>
          <label className="hidden items-center gap-2 text-sm lg:flex">
            <span className="text-muted-foreground">Sort by</span>
            <select value={sort} onChange={(e) => set({ sort: e.target.value || null })} className="h-9 rounded-lg border bg-card px-2.5 text-sm">
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {active.length > 0 && (
          <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto">
            {active.map((a) => (
              <button key={a.key} type="button" onClick={() => clear(a.key)} className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {a.label} <X className="h-3 w-3" aria-label="Remove filter" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => set({ craft: null, size: null, min: null, max: null, stock: null })}
              className="shrink-0 px-1 text-xs font-medium text-secondary"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="max-h-[88vh] overflow-y-auto rounded-t-2xl pb-safe">
          <SheetTitle className="mb-5 text-lg">Filters</SheetTitle>
          <FilterGroups facets={facets} onDone={() => setFiltersOpen(false)} />
        </SheetContent>
      </Sheet>

      <Sheet open={sortOpen} onOpenChange={setSortOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl pb-safe">
          <SheetTitle className="mb-3 text-lg">Sort by</SheetTitle>
          <div className="grid">
            {SORTS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => {
                  set({ sort: s.value || null });
                  setSortOpen(false);
                }}
                className="flex items-center justify-between border-b py-3.5 text-left text-[15px] last:border-0"
              >
                {s.label}
                {sort === s.value && <Check className="h-4 w-4" aria-hidden />}
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
