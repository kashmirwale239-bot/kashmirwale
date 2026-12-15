import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import { siteConfig } from '@/lib/site-config';
import { JsonLd, organizationLd, websiteLd } from '@/components/store/json-ld';
import { Suspense } from 'react';
import { NavProgress } from '@/components/nav-progress';
import { Snackbar } from '@/components/store/snackbar';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

// Inter: the clean, highly legible UI typeface used by large marketplaces (Flipkart's web UI included).
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name}: Kashmiri Suits, Saffron, Dry Fruits & Crafts from the Valley`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  viewport: { width: 'device-width', initialScale: 1, viewportFit: 'cover' },
  themeColor: '#2b1a10',
  formatDetection: { telephone: false },
  openGraph: {
    type: 'website',
    siteName: siteConfig.name,
    locale: 'en_IN',
    title: `${siteConfig.name}: Authentic Kashmiri Products, Direct from the Valley`,
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${siteConfig.name}: Authentic Kashmiri Products, Direct from the Valley`,
    description: siteConfig.description,
  },
  robots: { index: true, follow: true, 'max-image-preview': 'large' } as Metadata['robots'],
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${cormorant.variable} ${inter.variable}`}>
      <body className="font-sans">
        <JsonLd data={[organizationLd(), websiteLd()]} />
        {children}
        <Snackbar />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
      </body>
    </html>
  );
}
