import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getAllProducts, getCategories } from '@/lib/catalog';
import { SiteChrome, categoryTree } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { Container } from '@/components/store/sections';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'All categories',
  description: 'Browse every category of authentic Kashmiri products: suits, embroidery styles, fabrics and more.',
  alternates: { canonical: '/categories' },
};

export default async function CategoriesPage() {
  const [categories, products] = await Promise.all([getCategories().catch(() => []), getAllProducts().catch(() => [])]);
  const tree = categoryTree(categories);
  const count = (slug: string) => {
    const kids = new Set([slug, ...categories.filter((c) => c.parent_slug === slug).map((c) => c.slug)]);
    return products.filter((p) => kids.has(p.category)).length;
  };
  const bySlug = new Map(categories.map((c) => [c.slug, c]));

  return (
    <SiteChrome>
      <Container className="pt-5">
        <h1 className="font-display text-[28px] font-semibold sm:text-4xl">Categories</h1>
        <div className="mt-5 space-y-8">
          {tree.map((top) => {
            const items = top.children.length ? top.children.map((c) => bySlug.get(c.slug)!) : [bySlug.get(top.slug)!];
            return (
              <section key={top.slug}>
                <div className="flex items-baseline justify-between">
                  <h2 className="text-lg font-semibold">{top.name}</h2>
                  <Link href={`/c/${top.slug}`} className="text-sm font-medium text-secondary">
                    Shop all ({count(top.slug)})
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {items.map((c) => (
                    <Link key={c.slug} href={`/c/${c.slug}`} className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-muted">
                      {c.image && <Image src={c.image} alt="" fill sizes="(max-width: 640px) 50vw, 20vw" className="object-cover transition duration-500 group-hover:scale-105" />}
                      <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                      <span className="absolute inset-x-0 bottom-0 p-3 text-white">
                        <span className="block font-semibold leading-tight">{c.name}</span>
                        <span className="text-xs text-white/75">{count(c.slug)} items</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
        <p className="mt-10 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Coming next: shawls & stoles, pherans, saffron, dry fruits, papier-mâché and walnut-wood crafts. Sellers in these
          categories can <Link href="/admin" className="font-medium text-secondary underline">apply to sell</Link>.
        </p>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
