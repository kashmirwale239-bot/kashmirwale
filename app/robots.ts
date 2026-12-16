import type { MetadataRoute } from 'next';
import { siteConfig } from '@/lib/site-config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // /o/ logs orders and redirects to WhatsApp; /api/ is data; /wishlist is per-device.
        disallow: ['/admin', '/o/', '/api/', '/wishlist', '/cart', '/checkout', '/orders'],
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
