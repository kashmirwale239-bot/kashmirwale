import type { MetadataRoute } from 'next';
import { getAllProducts, getCategories, getStores } from '@/lib/catalog';
import { guides } from '@/lib/guides';
import { siteConfig } from '@/lib/site-config';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.url;
  const [products, categories, stores] = await Promise.all([
    getAllProducts().catch(() => []),
    getCategories().catch(() => []),
    getStores().catch(() => []),
  ]);
  const latest = products.reduce((m, p) => Math.max(m, new Date(p.updated_at ?? p.created_at).getTime()), 0);
  const latestDate = latest ? new Date(latest) : new Date();

  return [
    { url: `${base}/`, lastModified: latestDate, changeFrequency: 'daily', priority: 1 },
    { url: `${base}/shop`, lastModified: latestDate, changeFrequency: 'daily', priority: 0.8 },
    { url: `${base}/categories`, lastModified: latestDate, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/guides`, changeFrequency: 'monthly', priority: 0.5 },
    ...categories.map((c) => ({
      url: `${base}/c/${c.slug}`,
      lastModified: new Date(c.updated_at ?? c.created_at),
      changeFrequency: 'weekly' as const,
      priority: c.parent_slug ? 0.7 : 0.8,
    })),
    ...products.map((p) => ({
      url: `${base}/p/${p.slug}`,
      lastModified: new Date(p.updated_at ?? p.created_at),
      changeFrequency: 'weekly' as const,
      priority: p.available ? 0.8 : 0.4,
    })),
    ...stores.map((s) => ({ url: `${base}/store/${s.slug}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    ...guides.map((g) => ({ url: `${base}/guides/${g.slug}`, lastModified: new Date(g.updated), changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...['/protect', '/our-story', '/contact', '/shipping-return-policy', '/terms', '/privacy-policy'].map((path) => ({
      url: `${base}${path}`,
      changeFrequency: 'yearly' as const,
      priority: 0.3,
    })),
  ];
}
