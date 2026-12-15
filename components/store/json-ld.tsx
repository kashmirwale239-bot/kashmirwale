import { siteConfig } from '@/lib/site-config';
import type { Category, Product, Store } from '@/lib/types';

/** Renders schema.org structured data. `<` is escaped so content can never close the tag. */
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

const abs = (path: string) => (path.startsWith('http') ? path : `${siteConfig.url}${path}`);

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    legalName: siteConfig.legalName,
    url: siteConfig.url,
    email: siteConfig.email,
    ...(siteConfig.instagram ? { sameAs: [siteConfig.instagram] } : {}),
  };
}

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: siteConfig.url,
    inLanguage: 'en',
    publisher: { '@id': `${siteConfig.url}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${siteConfig.url}/shop?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function breadcrumbLd(items: { name: string; href: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: abs(it.href),
    })),
  };
}

export function productLd(p: Product, category?: Category | null) {
  const priceValidUntil = new Date(Date.now() + 1000 * 60 * 60 * 24 * 90).toISOString().slice(0, 10);
  const additional = [
    p.fabric && { '@type': 'PropertyValue', name: 'Fabric', value: p.fabric },
    p.work && { '@type': 'PropertyValue', name: 'Work', value: p.work },
    p.pieces && { '@type': 'PropertyValue', name: 'Set contents', value: p.pieces },
    p.handmade && { '@type': 'PropertyValue', name: 'Handmade', value: 'Yes' },
  ].filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${abs(`/p/${p.slug}`)}#product`,
    name: p.name,
    description: p.seo_description || p.description,
    sku: p.code,
    image: (p.images?.length ? p.images : [p.image]).map(abs),
    url: abs(`/p/${p.slug}`),
    category: category?.name,
    ...(p.colour ? { color: p.colour } : {}),
    ...(p.fabric ? { material: p.fabric } : {}),
    brand: { '@type': 'Brand', name: p.vendor_shop_name || siteConfig.name },
    countryOfOrigin: { '@type': 'Country', name: 'India' },
    additionalProperty: additional,
    offers: {
      '@type': 'Offer',
      url: abs(`/p/${p.slug}`),
      priceCurrency: 'INR',
      price: p.price.toFixed(2),
      priceValidUntil,
      itemCondition: 'https://schema.org/NewCondition',
      availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: p.vendor_shop_name || siteConfig.name },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 6, unitCode: 'DAY' },
        },
      },
    },
  };
}

export function itemListLd(name: string, products: Product[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 30).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: abs(`/p/${p.slug}`),
      name: p.name,
    })),
  };
}

export function storeLd(s: Store) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: s.name,
    url: abs(`/store/${s.slug}`),
    description: s.tagline || s.bio,
    address: { '@type': 'PostalAddress', addressLocality: s.location, addressCountry: 'IN' },
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
