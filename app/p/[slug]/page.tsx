import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BadgeCheck, Banknote, ChevronDown, Hand, MapPin, PackageCheck, ShieldCheck, Truck } from 'lucide-react';
import { getAllProducts, getCategories, getRelated, getProduct, productUrl } from '@/lib/catalog';
import { siteConfig } from '@/lib/site-config';
import { PROTECT } from '@/lib/protect';
import { formatPrice } from '@/lib/whatsapp';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { BuyBox } from '@/components/store/buy-box';
import { JsonLd, breadcrumbLd, productLd } from '@/components/store/json-ld';
import { ProductGallery } from '@/components/store/product-gallery';
import { TrackView } from '@/components/store/track-view';
import { Breadcrumbs, Container, ProductRail } from '@/components/store/sections';

export const revalidate = 300;

interface Props {
  params: { slug: string };
}

export async function generateStaticParams() {
  return (await getAllProducts().catch(() => [])).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(params.slug).catch(() => null);
  if (!p) return { title: 'Product not found', robots: { index: false } };
  // Title formula: name + craft/fabric + what it is, then price for a clickable search snippet.
  const descriptor = [p.craft && !p.name.toLowerCase().includes(p.craft.toLowerCase()) ? `${p.craft} Work` : '', p.fabric]
    .filter(Boolean)
    .join(' ');
  const title = p.seo_title || `${p.name}${descriptor ? ` – ${descriptor}` : ''}`;
  const description =
    p.seo_description ||
    `${p.description} ${p.pieces ? `Set: ${p.pieces}.` : ''} ${p.variants?.length ? `From ${formatPrice(p.price)}` : formatPrice(p.price)}. ${p.department === 'food' ? 'From Kashmir' : 'Handmade in Kashmir'}, order on WhatsApp.`
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/p/${p.slug}` },
    openGraph: {
      type: 'website',
      title: `${p.name} · ${formatPrice(p.price)}`,
      description,
      url: `/p/${p.slug}`,
      images: (p.images ?? [p.image]).slice(0, 4).map((url) => ({ url, alt: p.name })),
    },
    twitter: { card: 'summary_large_image', title: p.name, description, images: [p.image] },
  };
}

export default async function ProductPage({ params }: Props) {
  const product = await getProduct(params.slug).catch(() => null);
  if (!product) notFound();

  const [categories, related] = await Promise.all([getCategories().catch(() => []), getRelated(product).catch(() => [])]);
  const category = categories.find((c) => c.slug === product.category) ?? null;
  const parent = category?.parent_slug ? categories.find((c) => c.slug === category.parent_slug) : null;

  const crumbs = [
    { name: 'Home', href: '/' },
    ...(parent ? [{ name: parent.name, href: `/c/${parent.slug}` }] : []),
    ...(category ? [{ name: category.name, href: `/c/${category.slug}` }] : []),
    { name: product.name, href: `/p/${product.slug}` },
  ];

  const isFood = product.department === 'food';
  const highlights = [
    { label: 'Craft', value: product.craft },
    { label: 'Work', value: product.work },
    { label: 'Fabric', value: product.fabric },
    { label: 'Colour', value: product.colour },
    { label: 'Set contents', value: product.pieces },
    { label: 'Sizes', value: product.sizes },
    { label: 'Pack sizes', value: (product.variants ?? []).map((v) => v.label).join(', ') },
    { label: 'Product code', value: product.code },
    { label: 'Origin', value: product.origin },
    ...Object.entries(product.attributes ?? {})
      .filter(([label]) => label !== 'Origin')
      .map(([label, value]) => ({ label, value })),
    { label: 'FSSAI licence', value: isFood ? product.vendor_fssai || 'Ask the seller' : '' },
  ].filter((h) => h.value);

  const altText = [product.name, product.craft && `${product.craft} embroidery`, product.fabric, product.colour]
    .filter(Boolean)
    .join(', ');

  return (
    <SiteChrome>
      <JsonLd data={[productLd(product, category), breadcrumbLd(crumbs)]} />
      <TrackView slug={product.slug} category={product.category} craft={product.craft ?? ''} price={product.price} department={product.department ?? 'clothing'} />

      <Container className="px-0 sm:px-6 lg:px-8 lg:pt-6">
        <div className="hidden px-4 sm:px-0 lg:block">
          <Breadcrumbs items={crumbs.map((c, i) => (i === crumbs.length - 1 ? { name: c.name } : c))} />
        </div>

        <div className="lg:mt-4 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={product.images?.length ? product.images : [product.image]} alt={altText} closeups={isFood ? 'food' : 'clothing'} />
          </div>

          <div className="px-4 pt-4 sm:px-0 lg:pt-0">
            {product.vendor_shop_name && (
              <Link
                href={product.vendor_store_slug ? `/store/${product.vendor_store_slug}` : '#seller'}
                className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-accent hover:underline"
              >
                {product.vendor_shop_name}
                {product.vendor_verified && <BadgeCheck className="h-3.5 w-3.5" aria-label="Verified seller" />}
              </Link>
            )}
            <h1 className="mt-1 font-display text-[26px] font-semibold leading-tight text-balance sm:text-[34px]">{product.name}</h1>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {product.handmade && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-[11px] font-medium">
                  <Hand className="h-3 w-3" aria-hidden /> Handmade
                </span>
              )}
              {product.gi_certified && (
                <span className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground">
                  <ShieldCheck className="h-3 w-3" aria-hidden /> GI certified
                </span>
              )}
              <span
                className={
                  product.available
                    ? 'inline-flex items-center gap-1 rounded-md bg-success/10 px-2 py-1 text-[11px] font-medium text-success'
                    : 'inline-flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-1 text-[11px] font-medium text-destructive'
                }
              >
                <PackageCheck className="h-3 w-3" aria-hidden /> {product.available ? 'In stock' : 'Sold out'}
              </span>
            </div>

            <div className="mt-5">
              <BuyBox
                slug={product.slug}
                name={product.name}
                price={product.price}
                mrp={product.mrp}
                sizes={product.sizes}
                variants={product.variants}
                department={product.department ?? 'clothing'}
                available={product.available}
                url={productUrl(product)}
                code={product.code}
                vendorWhatsapp={product.vendor_whatsapp}
                shopName={product.vendor_shop_name}
              />
            </div>

            {/* Delivery & trust */}
            <ul className="mt-6 divide-y rounded-xl border bg-card text-sm">
              <li className="flex gap-3 p-3.5">
                <Truck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                <span>
                  <span className="font-medium">Ships from {siteConfig.shipsFrom}</span>
                  <span className="block text-muted-foreground">
                    Dispatched in {siteConfig.delivery.dispatchDays} days. Delivery estimate: India {siteConfig.delivery.india},
                    international {siteConfig.delivery.international}.
                  </span>
                </span>
              </li>
              <li className="flex gap-3 p-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                <span>
                  <span className="font-medium">{PROTECT.name}</span>
                  <span className="block text-muted-foreground">
                    Pay on delivery, or pay online and KashmirWale holds the money until your return window closes. {isFood ? `Damaged or spoiled? Report within ${PROTECT.damageHours} hours for a refund.` : `${PROTECT.returnDays}-day returns, and a full refund if it is not hand work as listed.`}{' '}
                    <Link href="/protect" className="font-medium text-accent underline">How it works</Link>
                  </span>
                </span>
              </li>
              <li className="flex gap-3 p-3.5">
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                <span>
                  <span className="font-medium">Cash on delivery</span>
                  <span className="block text-muted-foreground">
                    In India, on orders up to {formatPrice(PROTECT.codLimit)}. Free delivery from {formatPrice(PROTECT.freeDeliveryFrom)}.
                  </span>
                </span>
              </li>
            </ul>

            {/* Highlights */}
            <section className="mt-7">
              <h2 className="text-base font-semibold">Product details</h2>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 text-sm">
                {highlights.map((h) => (
                  <div key={h.label} className="contents">
                    <dt className="text-muted-foreground">{h.label}</dt>
                    <dd className="font-medium">{h.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="mt-7">
              <h2 className="text-base font-semibold">Description</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-foreground/85">{product.description}</p>
            </section>

            <div className="mt-6 divide-y border-y">
              {[
                isFood
                  ? {
                      q: 'Storage & freshness',
                      a: 'Keep in a cool, dry place away from sunlight, in an airtight container once opened. Check the packing and best-before date printed on the pack when it arrives. Food items cannot be returned once opened.',
                    }
                  : {
                      q: 'Care instructions',
                      a: 'Dry clean recommended for embroidered and silk pieces. Cotton sets can be hand-washed in cold water, separately, and dried in shade. Iron on the reverse side of embroidery.',
                    },
                {
                  q: 'How ordering works',
                  a: `Tap “Buy now”, enter your address and pay online or choose cash on delivery. The seller ships with tracking. Paid online? KashmirWale holds the money until your ${PROTECT.returnDays}-day return window closes. Cash on delivery? Check the parcel, then pay the courier. Want to see the actual piece first? Tap “Ask for a video” and the seller sends one on WhatsApp.`,
                },
              ].map((f) => (
                <details key={f.q} className="group py-3.5">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
                    {f.q}
                    <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>

            {/* Seller card */}
            {product.vendor_shop_name && (
              <section id="seller" className="mt-7 rounded-xl border bg-card p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sold by</p>
                <div className="mt-2 flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-semibold text-primary-foreground">
                    {product.vendor_shop_name.charAt(0)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1 font-semibold">
                      <span className="truncate">{product.vendor_shop_name}</span>
                      {product.vendor_verified && <BadgeCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Verified seller" />}
                    </p>
                    {product.vendor_location && (
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" aria-hidden /> {product.vendor_location}
                      </p>
                    )}
                  </div>
                  {product.vendor_store_slug && (
                    <Link href={`/store/${product.vendor_store_slug}`} className="shrink-0 rounded-lg border px-3 py-2 text-sm font-medium hover:border-foreground/40">
                      View store
                    </Link>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
      </Container>

      <div className="mt-6">
        <ProductRail eyebrow={isFood ? 'More from Kashmir' : 'Similar designs'} title="You may also like" products={related} />
      </div>
      <div className="h-20 lg:hidden" aria-hidden />
      <SiteFooter />
    </SiteChrome>
  );
}
