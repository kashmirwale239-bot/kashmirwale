import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BadgeCheck, MapPin } from 'lucide-react';
import { getCategories, getStores, queryProducts } from '@/lib/catalog';
import { guides } from '@/lib/guides';
import { siteConfig } from '@/lib/site-config';
import { SiteChrome, categoryTree } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { SearchField } from '@/components/store/header-parts';
import { ForYou } from '@/components/store/for-you';
import { Container, ProductRail, SectionHeading, TrustStrip } from '@/components/store/sections';

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const PRICE_BANDS = [
  { label: 'Under ₹3,000', href: '/shop?max=3000' },
  { label: 'Under ₹5,000', href: '/shop?max=5000' },
  { label: '₹5,000–₹8,000', href: '/shop?min=5000&max=8000' },
  { label: 'Luxury ₹8,000+', href: '/shop?min=8000' },
];

export default async function HomePage() {
  const [categories, bestsellers, newest, all, stores] = await Promise.all([
    getCategories().catch(() => []),
    queryProducts({ featured: true, inStock: true, limit: 10 }).catch(() => []),
    queryProducts({ sort: 'newest', inStock: true, limit: 10 }).catch(() => []),
    queryProducts({}).catch(() => []),
    getStores().catch(() => []),
  ]);

  const tree = categoryTree(categories);
  const leafCats = categories.filter((c) => c.parent_slug || !tree.find((t) => t.slug === c.slug)?.children.length);

  // Craft tiles: only crafts that actually have products, each with a real product photo.
  const crafts = Array.from(new Set(all.map((p) => p.craft).filter(Boolean) as string[]))
    .map((craft) => ({ craft, product: all.find((p) => p.craft === craft)!, count: all.filter((p) => p.craft === craft).length }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // One rail per non-clothing department (saffron & dry fruits, crafts…), so every seller type gets home-page space.
  const departmentRails = tree
    .filter((t) => t.department && t.department !== 'clothing')
    .map((t) => {
      const family = new Set([t.slug, ...t.children.map((c) => c.slug)]);
      return { c: t, items: all.filter((p) => family.has(p.category) && p.available).slice(0, 10) };
    })
    .filter((r) => r.items.length >= 3);

  const categoryRails = leafCats
    .map((c) => ({ c, items: all.filter((p) => p.category === c.slug && p.available).slice(0, 10) }))
    .filter((r) => r.items.length >= 4)
    .slice(0, 2);

  return (
    <SiteChrome>
      {/* Mobile search, the main way people shop on phones */}
      <Container className="pt-3 lg:hidden">
        <SearchField />
      </Container>

      {/* Category bubbles */}
      {categories.length > 0 && (
        <nav aria-label="Shop by category" className="rail px-4 pt-4 sm:mx-auto sm:max-w-7xl sm:px-6 lg:pt-6">
          {categories.map((c) => (
            <Link key={c.slug} href={`/c/${c.slug}`} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 text-center sm:w-24">
              <span className="relative h-[68px] w-[68px] overflow-hidden rounded-full bg-muted ring-2 ring-gold/40 ring-offset-2 ring-offset-background sm:h-20 sm:w-20">
                {c.image && <Image src={c.image} alt="" fill sizes="80px" className="object-cover" />}
              </span>
              <span className="line-clamp-2 text-[11.5px] font-medium leading-tight sm:text-xs">{c.name}</span>
            </Link>
          ))}
        </nav>
      )}

      {/* Hero */}
      <Container className="pt-4 sm:pt-6">
        <section className="relative overflow-hidden rounded-2xl bg-primary">
          <Image
            src="https://images.pexels.com/photos/41370506/pexels-photo-41370506.jpeg?auto=compress&cs=tinysrgb&w=1800"
            alt="A woman wearing a hand-embroidered Kashmiri suit in a garden"
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-[50%_25%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/15 sm:bg-gradient-to-r sm:from-black/85 sm:via-black/60 sm:to-black/10" />
          <div className="relative flex min-h-[340px] flex-col justify-end p-5 sm:min-h-[440px] sm:max-w-xl sm:justify-center sm:p-10 lg:min-h-[480px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-light [text-shadow:0_1px_3px_rgba(0,0,0,0.7)]">Direct from Kashmir’s artisans</p>
            <h1 className="mt-2 font-brand text-[36px] font-semibold leading-[1.02] text-white text-balance [text-shadow:0_2px_8px_rgba(0,0,0,0.6)] sm:text-5xl lg:text-6xl">
              Real Kashmir, from the people who make it
            </h1>
            <p className="mt-3 max-w-md text-[15px] font-medium leading-relaxed text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.75)] sm:text-base">
              Hand-embroidered suits, Pampore saffron and Kashmiri dry fruits from verified sellers in the
              valley. Every listing is reviewed, and your money is held by Kashmirwale until delivery.
            </p>
            <div className="mt-5 flex gap-2.5">
              <Link href="/shop" className="press inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-white px-5 text-sm font-semibold text-foreground">
                Shop now <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link href="/guides/kashmiri-embroidery-types" className="inline-flex h-11 items-center justify-center rounded-xl border border-white/40 px-5 text-sm font-semibold text-white">
                Embroidery guide
              </Link>
            </div>
          </div>
        </section>
      </Container>

      <Container className="mt-4 px-0 sm:px-6 lg:px-8">
        <TrustStrip />
      </Container>

      {/* Returning shoppers: rails built from what they searched and viewed on this device */}
      <ForYou />

      <ProductRail eyebrow="Most loved" title="Bestsellers" href="/shop?sort=newest" products={bestsellers} priority />

      {/* Shop by craft */}
      {crafts.length > 0 && (
        <section className="py-7 sm:py-10">
          <Container>
            <SectionHeading eyebrow="Shop by craft" title="Every stitch has a name" href="/guides/kashmiri-embroidery-types" linkLabel="Learn" />
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6 sm:gap-4">
              {crafts.map(({ craft, product, count }) => (
                <Link key={craft} href={`/shop?craft=${encodeURIComponent(craft)}`} className="group relative aspect-[3/4] overflow-hidden rounded-xl bg-muted">
                  <Image src={product.image} alt="" fill sizes="(max-width: 640px) 32vw, 16vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-2.5 text-white">
                    <span className="block text-sm font-semibold leading-tight">{craft}</span>
                    <span className="text-[11px] text-white/75">{count} designs</span>
                  </span>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      <ProductRail eyebrow="Just in" title="New arrivals" href="/shop?sort=newest" products={newest} />

      {departmentRails.map(({ c, items }) => (
        <ProductRail key={c.slug} eyebrow="From the valley" title={c.name} href={`/c/${c.slug}`} products={items} />
      ))}

      {/* Price bands */}
      <section className="py-4">
        <Container>
          <h2 className="font-display text-[22px] font-semibold sm:text-2xl">Shop by budget</h2>
          <div className="rail -mx-4 mt-3 px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
            {PRICE_BANDS.map((b) => (
              <Link key={b.href} href={b.href} className="flex h-16 w-[42vw] max-w-[200px] shrink-0 items-center justify-center rounded-xl border bg-card text-sm font-semibold hover:border-foreground/30 sm:w-auto sm:max-w-none">
                {b.label}
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {categoryRails.map(({ c, items }) => (
        <ProductRail key={c.slug} eyebrow="Collection" title={c.name} href={`/c/${c.slug}`} products={items} />
      ))}

      {/* Sellers */}
      {stores.length > 0 && (
        <section className="py-7 sm:py-10">
          <Container>
            <SectionHeading eyebrow="Meet the makers" title="Shop from Kashmiri sellers" />
            <div className="rail -mx-4 mt-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
              {stores.slice(0, 6).map((s) => (
                <Link key={s.slug} href={`/store/${s.slug}`} className="flex w-[78vw] max-w-sm shrink-0 items-center gap-3 rounded-xl border bg-card p-4 hover:border-foreground/30 sm:w-auto sm:max-w-none">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xl font-semibold text-primary-foreground">
                    {s.name.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 font-semibold">
                      <span className="truncate">{s.name}</span>
                      {s.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Verified seller" />}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" aria-hidden /> {s.location}
                    </span>
                  </span>
                </Link>
              ))}
              <Link href="/admin" className="flex w-[78vw] max-w-sm shrink-0 flex-col justify-center rounded-xl border border-dashed p-4 sm:w-auto sm:max-w-none">
                <span className="font-semibold">Are you a Kashmiri artisan or seller?</span>
                <span className="mt-0.5 text-sm text-secondary">Open your store →</span>
              </Link>
            </div>
          </Container>
        </section>
      )}

      {/* Guides */}
      <section className="py-7 sm:py-10">
        <Container>
          <SectionHeading eyebrow="Know before you buy" title="Guides" href="/guides" />
          <div className="rail -mx-4 mt-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0">
            {guides.map((g) => (
              <Link key={g.slug} href={`/guides/${g.slug}`} className="group w-[78vw] max-w-sm shrink-0 sm:w-auto sm:max-w-none">
                <span className="relative block aspect-[16/10] overflow-hidden rounded-xl bg-muted">
                  <Image src={g.image} alt="" fill sizes="(max-width: 640px) 78vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
                </span>
                <span className="mt-2.5 block font-semibold leading-snug">{g.title}</span>
                <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">{g.description}</span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Crawlable intro: tells search engines (and new visitors) what this site is */}
      <section className="py-8">
        <Container className="max-w-3xl">
          <h2 className="font-display text-2xl font-semibold">Kashmiri suits and crafts, online, from the people who make them</h2>
          <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              {siteConfig.name} is a marketplace for authentic Kashmiri products. Sellers are artisans
              and workshops from Kashmir; every product is reviewed by our team before it is listed.
              We start with hand-embroidered Kashmiri suits in aari, sozni, tilla and kashida work, in
              cotton for everyday wear and silk, georgette and chanderi for festivals and weddings.
            </p>
            <p>
              Every order is covered by Kashmirwale Protect: you pay Kashmirwale (or pay cash on
              delivery), and the seller is paid only after your 7-day return window closes. You can
              still chat with any seller on WhatsApp and ask for a video of the actual piece. We ship
              across India from {siteConfig.shipsFrom}, and internationally on request.
            </p>
          </div>
        </Container>
      </section>

      <SiteFooter />
    </SiteChrome>
  );
}
