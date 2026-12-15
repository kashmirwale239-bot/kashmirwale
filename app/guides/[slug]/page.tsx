import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { getGuide, guides } from '@/lib/guides';
import { queryProducts } from '@/lib/catalog';
import { siteConfig } from '@/lib/site-config';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { JsonLd, breadcrumbLd, faqLd } from '@/components/store/json-ld';
import { Breadcrumbs, Container, ProductRail } from '@/components/store/sections';

export const revalidate = 3600;

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = getGuide(params.slug);
  if (!g) return { title: 'Guide not found', robots: { index: false } };
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: 'article', title: g.title, description: g.description, images: [{ url: g.image }] },
  };
}

export default async function GuidePage({ params }: { params: { slug: string } }) {
  const g = getGuide(params.slug);
  if (!g) notFound();
  const products = await queryProducts({ inStock: true, featured: true, limit: 8 }).catch(() => []);
  const crumbs = [
    { name: 'Home', href: '/' },
    { name: 'Guides', href: '/guides' },
    { name: g.title, href: `/guides/${g.slug}` },
  ];

  return (
    <SiteChrome>
      <JsonLd
        data={[
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: g.title,
            description: g.description,
            image: [g.image],
            dateModified: g.updated,
            author: { '@type': 'Organization', name: siteConfig.name },
            publisher: { '@id': `${siteConfig.url}/#organization` },
            mainEntityOfPage: `${siteConfig.url}/guides/${g.slug}`,
          },
          breadcrumbLd(crumbs),
          ...(g.faqs.length ? [faqLd(g.faqs)] : []),
        ]}
      />
      <article>
        <Container className="max-w-3xl pt-5">
          <Breadcrumbs items={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: 'This guide' } : c))} />
          <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight text-balance sm:text-5xl">{g.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground sm:text-lg">{g.description}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Updated {new Date(g.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
          <div className="relative mt-5 aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
            <Image src={g.image} alt="" fill priority sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
          </div>

          <div className="mt-8 space-y-8">
            {g.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="font-display text-2xl font-semibold">{s.heading}</h2>
                {s.body.map((p, i) => (
                  <p key={i} className="mt-3 text-[16px] leading-[1.75] text-foreground/85">
                    {p}
                  </p>
                ))}
              </section>
            ))}
          </div>

          {g.faqs.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl font-semibold">Questions people ask</h2>
              <div className="mt-3 divide-y border-y">
                {g.faqs.map((f) => (
                  <details key={f.q} className="py-4">
                    <summary className="cursor-pointer font-semibold">{f.q}</summary>
                    <p className="mt-2 leading-relaxed text-muted-foreground">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {g.shopLink && (
            <Link href={g.shopLink.href} className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground">
              {g.shopLink.label} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </Container>
      </article>
      <div className="mt-8">
        <ProductRail eyebrow="From the marketplace" title="Pieces to explore" href="/shop" products={products} />
      </div>
      <SiteFooter />
    </SiteChrome>
  );
}
