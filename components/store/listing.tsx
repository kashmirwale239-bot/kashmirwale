import Link from 'next/link';
import { Suspense } from 'react';
import { SearchX } from 'lucide-react';
import { facets as getFacets, queryProducts } from '@/lib/catalog';
import type { Product, ProductQuery, SortOption } from '@/lib/types';
import { FilterBar, FilterSidebar } from './filter-bar';
import { JsonLd, itemListLd } from './json-ld';
import { ProductGrid } from './sections';

export type ListingSearchParams = {
  q?: string;
  sort?: string;
  craft?: string;
  size?: string;
  min?: string;
  max?: string;
  stock?: string;
  page?: string;
};

const PAGE_SIZE = 24;

export function hasFilters(sp: ListingSearchParams) {
  return !!(sp.craft || sp.size || sp.min || sp.max || sp.stock || sp.sort || sp.page);
}

/** Product listing used by /shop, /c/[slug] and /store/[slug]. */
export async function Listing({
  base,
  searchParams,
  listName,
  emptyHref = '/shop',
}: {
  base: ProductQuery;
  searchParams: ListingSearchParams;
  listName: string;
  emptyHref?: string;
}) {
  const num = (v?: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);
  const query: ProductQuery = {
    ...base,
    search: searchParams.q || base.search,
    sort: (searchParams.sort as SortOption) || undefined,
    craft: searchParams.craft,
    size: searchParams.size,
    minPrice: num(searchParams.min),
    maxPrice: num(searchParams.max),
    inStock: searchParams.stock === '1',
  };
  const [results, baseSet] = await Promise.all([
    queryProducts(query).catch(() => [] as Product[]),
    queryProducts({ ...base, search: query.search }).catch(() => [] as Product[]),
  ]);
  const facetData = getFacets(baseSet);
  const page = Math.max(1, num(searchParams.page) ?? 1);
  const shown = results.slice(0, page * PAGE_SIZE);

  const nextParams = new URLSearchParams(
    Object.entries({ ...searchParams, page: String(page + 1) }).filter(([, v]) => !!v) as [string, string][]
  );

  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr] lg:gap-10">
      <FilterSidebar facets={{ crafts: facetData.crafts, sizes: facetData.sizes }} />
      <div className="min-w-0">
        <Suspense fallback={<div className="h-12" />}>
          <FilterBar facets={{ crafts: facetData.crafts, sizes: facetData.sizes }} total={results.length} />
        </Suspense>

        {results.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed px-6 py-14 text-center">
            <SearchX className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden />
            <p className="mt-4 font-display text-2xl font-semibold">Nothing matches yet</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
              Try fewer filters or a different word. New pieces arrive every week. Message us on WhatsApp
              and we will help you find it.
            </p>
            <Link href={emptyHref} className="mt-5 inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">
              See everything
            </Link>
          </div>
        ) : (
          <div className="mt-4 lg:mt-6">
            <ProductGrid products={shown} />
            {shown.length < results.length && (
              <div className="mt-10 text-center">
                <p className="text-xs text-muted-foreground">
                  Showing {shown.length} of {results.length}
                </p>
                <Link
                  href={`?${nextParams.toString()}`}
                  scroll={false}
                  className="mt-3 inline-flex h-11 items-center rounded-xl border bg-card px-6 text-sm font-semibold hover:border-foreground/40"
                >
                  Show more
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
      <JsonLd data={itemListLd(listName, shown)} />
    </div>
  );
}
