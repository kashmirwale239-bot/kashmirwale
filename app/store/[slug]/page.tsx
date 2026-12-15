import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BadgeCheck, MapPin, MessageCircle } from 'lucide-react';
import { getStore } from '@/lib/catalog';
import { buildWhatsAppGeneralLink } from '@/lib/whatsapp';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { JsonLd, storeLd } from '@/components/store/json-ld';
import { Listing, hasFilters, type ListingSearchParams } from '@/components/store/listing';
import { Breadcrumbs, Container } from '@/components/store/sections';

export const revalidate = 300;

interface Props {
  params: { slug: string };
  searchParams: ListingSearchParams;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const s = await getStore(params.slug).catch(() => null);
  if (!s) return { title: 'Store not found', robots: { index: false } };
  return {
    title: `${s.name}: Kashmiri seller from ${s.location}`,
    description: (s.tagline || s.bio || `Shop ${s.name}, a verified Kashmiri seller.`).slice(0, 160),
    alternates: { canonical: `/store/${s.slug}` },
    robots: hasFilters(searchParams) ? { index: false, follow: true } : undefined,
  };
}

export default async function StorePage({ params, searchParams }: Props) {
  const store = await getStore(params.slug).catch(() => null);
  if (!store) notFound();

  return (
    <SiteChrome>
      <JsonLd data={storeLd(store)} />
      <div className="border-b bg-card">
        <Container className="py-6 sm:py-8">
          <Breadcrumbs items={[{ name: 'Home', href: '/' }, { name: 'Sellers' }, { name: store.name }]} />
          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary font-display text-3xl font-semibold text-primary-foreground">
              {store.name.charAt(0)}
            </span>
            <div className="min-w-0">
              <h1 className="flex items-center gap-1.5 font-display text-[26px] font-semibold leading-tight sm:text-3xl">
                <span className="truncate">{store.name}</span>
                {store.verified && <BadgeCheck className="h-5 w-5 shrink-0 text-accent" aria-label="Verified seller" />}
              </h1>
              <p className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" aria-hidden /> {store.location}
              </p>
            </div>
          </div>
          {(store.tagline || store.bio) && (
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">{store.tagline || store.bio}</p>
          )}
          {store.whatsapp && (
            <a
              href={buildWhatsAppGeneralLink(`Hello ${store.name}! I found your store and have a question.`, store.whatsapp)}
              target="_blank"
              rel="nofollow noopener noreferrer"
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-whatsapp px-4 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> Message seller
            </a>
          )}
        </Container>
      </div>
      <Container className="pt-4">
        <Listing base={{ vendorSlug: store.slug }} searchParams={searchParams} listName={store.name} />
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
