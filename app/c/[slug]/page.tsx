import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCategories, getCategory } from '@/lib/catalog';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { JsonLd, breadcrumbLd } from '@/components/store/json-ld';
import { Listing, hasFilters, type ListingSearchParams } from '@/components/store/listing';
import { Breadcrumbs, Container } from '@/components/store/sections';

export const revalidate = 300;

interface Props {
  params: { slug: string };
  searchParams: ListingSearchParams;
}

export async function generateStaticParams() {
  return (await getCategories().catch(() => [])).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const c = await getCategory(params.slug).catch(() => null);
  if (!c) return { title: 'Category not found', robots: { index: false } };
  const title = c.seo_title || `${c.name}: Buy Authentic Kashmiri ${c.name} Online`;
  const description = (c.seo_intro || c.description || '').slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/c/${c.slug}` },
    openGraph: { title, description, images: c.image ? [{ url: c.image }] : undefined, url: `/c/${c.slug}` },
    robots: hasFilters(searchParams) ? { index: false, follow: true } : undefined,
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [category, all] = await Promise.all([getCategory(params.slug).catch(() => null), getCategories().catch(() => [])]);
  if (!category) notFound();

  const parent = category.parent_slug ? all.find((c) => c.slug === category.parent_slug) : null;
  const children = all.filter((c) => c.parent_slug === category.slug);
  const siblings = parent ? all.filter((c) => c.parent_slug === parent.slug) : [];
  const chips = children.length ? children : siblings;

  const crumbs = [
    { name: 'Home', href: '/' },
    ...(parent ? [{ name: parent.name, href: `/c/${parent.slug}` }] : []),
    { name: category.name, href: `/c/${category.slug}` },
  ];

  return (
    <SiteChrome>
      <JsonLd data={breadcrumbLd(crumbs)} />
      <Container className="pt-4 sm:pt-6">
        <Breadcrumbs items={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : c))} />
        <h1 className="mt-2 font-display text-[28px] font-semibold leading-tight sm:text-4xl">{category.name}</h1>
        {category.description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">{category.description}</p>}

        {chips.length > 0 && (
          <nav aria-label="Related categories" className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
            {chips.map((c) => (
              <Link
                key={c.slug}
                href={`/c/${c.slug}`}
                aria-current={c.slug === category.slug ? 'page' : undefined}
                className={
                  c.slug === category.slug
                    ? 'shrink-0 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background'
                    : 'shrink-0 rounded-full border bg-card px-4 py-2 text-sm font-medium hover:border-foreground/40'
                }
              >
                {c.name}
              </Link>
            ))}
          </nav>
        )}

        <div className="mt-4">
          <Listing base={{ category: category.slug }} searchParams={searchParams} listName={category.name} emptyHref="/shop" />
        </div>

        {category.seo_intro && (
          <section className="mx-auto mt-14 max-w-3xl border-t pt-8">
            <h2 className="font-display text-2xl font-semibold">About {category.name.toLowerCase()}</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{category.seo_intro}</p>
          </section>
        )}
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
