import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { getCategories } from '@/lib/catalog';
import { siteConfig } from '@/lib/site-config';
import { buildWhatsAppGeneralLink } from '@/lib/whatsapp';
import { Container } from './store/sections';

const help = [
  { href: '/contact', label: 'Help & FAQs' },
  { href: '/protect', label: 'Kashmirwale Protect' },
  { href: '/orders', label: 'My orders' },
  { href: '/shipping-return-policy', label: 'Shipping & Returns' },
  { href: '/terms', label: 'Terms' },
  { href: '/privacy-policy', label: 'Privacy' },
];

const company = [
  { href: '/our-story', label: 'Our Story' },
  { href: '/guides', label: 'Guides' },
  { href: '/admin', label: 'Sell with us' },
];

export async function SiteFooter() {
  const categories = (await getCategories().catch(() => [])).slice(0, 8);
  return (
    <footer className="mt-10 border-t bg-primary text-primary-foreground">
      <Container className="py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="font-brand text-3xl font-semibold">{siteConfig.name}</p>
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-primary-foreground/70">
              A marketplace for authentic Kashmiri products, sold by the artisans and
              workshops who make them. Every listing is reviewed before it goes live.
            </p>
            <a
              href={buildWhatsAppGeneralLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-whatsapp px-4 py-2.5 text-sm font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" aria-hidden /> Chat on WhatsApp
            </a>
          </div>
          {[
            { title: 'Shop', links: categories.map((c) => ({ href: `/c/${c.slug}`, label: c.name })) },
            { title: 'Help', links: help },
            { title: 'Company', links: company },
          ].map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-xs font-semibold uppercase tracking-wider text-gold-light">{col.title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-primary-foreground/75 hover:text-primary-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-primary-foreground/15 pt-6 text-xs text-primary-foreground/60 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {siteConfig.legalName}. Ships from {siteConfig.shipsFrom}.
          </p>
          <p>
            Contact: <a className="underline" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
          </p>
        </div>
      </Container>
    </footer>
  );
}
