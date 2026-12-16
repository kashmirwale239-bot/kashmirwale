/**
 * Platform-wide settings. The brand name is configurable because the platform starts
 * with Kashmiri clothing but is built to carry any authentic Kashmiri product.
 */
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_SITE_NAME || 'KashmirWale',
  legalName: process.env.NEXT_PUBLIC_LEGAL_NAME || process.env.NEXT_PUBLIC_SITE_NAME || 'KashmirWale',
  tagline: 'Real Kashmir, from the people who make it',
  description:
    'KashmirWale: authentic Kashmiri products direct from verified sellers in the valley. Hand-embroidered suits (aari, sozni, tilla, kashida), Pampore saffron, walnuts and dry fruits. Every listing is reviewed. Cash on delivery and 7-day returns on every order.',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '',
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@example.com',
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || '',
  currency: 'INR',
  locale: 'en-IN',
  shipsFrom: 'Srinagar, Kashmir',
  announcement: 'Cash on delivery · 7-day returns · Every seller checked by KashmirWale',
  freeShippingNote: 'Free delivery in India from ₹5,000',
  codNote: 'Cash on delivery in India on orders up to ₹15,000.',
  /** Shown as an estimate only, until a courier API gives real dates per PIN code. */
  delivery: {
    dispatchDays: '1–3',
    india: '4–8 business days',
    international: '8–15 business days',
  },
};

export const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop all' },
  { href: '/categories', label: 'Categories' },
  { href: '/guides', label: 'Guides' },
  { href: '/our-story', label: 'Our Story' },
  { href: '/contact', label: 'Help' },
];

/** Quick searches shown in the search overlay. Edit as the catalogue grows. */
export const popularSearches = [
  'Aari work suit',
  'Sozni embroidery',
  'Tilla festive suit',
  'Cotton suit',
  'Silk suit for wedding',
  'Kashida',
];

/**
 * Display-only currency conversion for international visitors. Prices are charged in
 * INR; these rates are approximate and must be updated by hand (or wired to an API).
 */
export const displayCurrencies = [
  { code: 'INR', symbol: '₹', rate: 1, label: 'India (₹)' },
  { code: 'USD', symbol: '$', rate: 1 / 85, label: 'USA ($)' },
  { code: 'GBP', symbol: '£', rate: 1 / 108, label: 'UK (£)' },
  { code: 'EUR', symbol: '€', rate: 1 / 92, label: 'Europe (€)' },
  { code: 'AED', symbol: 'AED ', rate: 1 / 23.2, label: 'UAE (AED)' },
  { code: 'CAD', symbol: 'C$', rate: 1 / 61, label: 'Canada (C$)' },
  { code: 'AUD', symbol: 'A$', rate: 1 / 56, label: 'Australia (A$)' },
] as const;
