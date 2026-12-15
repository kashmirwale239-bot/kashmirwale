import type { Metadata } from 'next';
import { TrackSearch } from '@/components/store/track-view';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { Listing, hasFilters, type ListingSearchParams } from '@/components/store/listing';
import { Breadcrumbs, Container } from '@/components/store/sections';

export const revalidate = 300;

export function generateMetadata({ searchParams }: { searchParams: ListingSearchParams }): Metadata {
  const q = searchParams.q?.trim();
  return {
    title: q ? `Results for “${q}”` : 'Shop all Kashmiri suits and crafts',
    description:
      'Browse every authentic Kashmiri product on the marketplace: aari, sozni, tilla and kashida embroidered suits from verified sellers. Filter by craft, size and price.',
    alternates: { canonical: '/shop' },
    // Search and filter combinations are thin duplicates: keep them out of the index, but follow links.
    robots: q || hasFilters(searchParams) ? { index: false, follow: true } : undefined,
  };
}

export default function ShopPage({ searchParams }: { searchParams: ListingSearchParams }) {
  const q = searchParams.q?.trim();
  return (
    <SiteChrome>
      <Container className="pt-4 sm:pt-6">
        <Breadcrumbs items={[{ name: 'Home', href: '/' }, { name: q ? 'Search' : 'Shop all' }]} />
        <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight sm:text-4xl">
          {q ? <>Results for “{q}”</> : 'Shop all'}
        </h1>
        <div className="mt-3">
          {q && <TrackSearch q={q} />}
          <Listing base={{}} searchParams={searchParams} listName={q ? `Search: ${q}` : 'All products'} />
        </div>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
