import type { Metadata } from 'next';
import { Clock, MapPin, MessageCircle, Truck } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { siteConfig } from '@/lib/site-config';
import { buildWhatsAppGeneralLink } from '@/lib/whatsapp';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: 'Contact & FAQs',
  description:
    'Reach Kashmiri Suits on WhatsApp for orders and questions — plus FAQs on ordering, shipping, sizes and returns.',
};

const faqs = [
  {
    q: 'How do I place an order?',
    a: 'Tap “Buy now” on any product, or add items to your cart and tap “Checkout”. Enter your address and pay online or choose cash on delivery. Want to see the actual piece first? Tap “Ask for a video” and the seller sends one on WhatsApp.',
  },
  {
    q: 'How is payment handled?',
    a: 'You pay KashmirWale at checkout (UPI, card or net banking), or pay cash on delivery in India on orders up to ₹15,000. With cash on delivery you pay the seller’s courier after you see the parcel. When you pay online, KashmirWale holds your money until your 7-day return window closes, then pays the seller. Never pay a seller in advance outside checkout, and we never ask for card details over chat.',
  },
  {
    q: 'How long does shipping take?',
    a: `Orders within India typically arrive within 3–7 working days after confirmation. ${siteConfig.freeShippingNote} International shipping is available on request — message us for a quote.`,
  },
  {
    q: 'Can I exchange or return a suit?',
    a: 'Yes. Open your order page and tap “Return or report a problem” within 7 days of delivery. Suits must be unworn and unwashed, with tags. If a piece sold as hand-embroidered is machine work, you get a full refund within 30 days. See KashmirWale Protect for details.',
  },
  {
    q: 'How do I choose the right size?',
    a: 'Each product page lists the fabric and set contents. Message us on WhatsApp with your usual size and measurements and we will recommend the best fit — we would rather take an extra minute than have you disappointed.',
  },
  {
    q: 'Do you restock sold-out designs?',
    a: 'Some designs return in new colours or fabrics. If something you love is out of stock, message us — we will tell you honestly whether it is coming back and can suggest something similar in the meantime.',
  },
];

export default function ContactPage() {
  return (
    <SiteChrome>
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Contact</p>
          <h1 className="gold-rule-center relative mx-auto mt-2 inline-block font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
            We’re a message away
          </h1>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            The fastest way to reach us is WhatsApp — for orders, questions, sizing help or
            anything else. We reply personally, usually within a few hours.
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-3xl gap-4 sm:grid-cols-2">
          <a
            href={buildWhatsAppGeneralLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15">
              <MessageCircle className="h-6 w-6 text-[#128C7E]" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">WhatsApp</span>
              <span className="block text-sm text-muted-foreground">Order or ask — fastest reply</span>
            </span>
          </a>
          <a
            href={`mailto:${siteConfig.email}`}
            className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Truck className="h-6 w-6 text-primary" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">{siteConfig.email}</span>
              <span className="block text-sm text-muted-foreground">Shipping and order support</span>
            </span>
          </a>
          <div className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold/15">
              <Clock className="h-6 w-6 text-gold" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">Hours</span>
              <span className="block text-sm text-muted-foreground">Mon–Sat, 10 am – 7 pm IST</span>
            </span>
          </div>
          <div className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary/10">
              <MapPin className="h-6 w-6 text-secondary" aria-hidden />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">From</span>
              <span className="block text-sm text-muted-foreground">Srinagar, Kashmir — shipping across India</span>
            </span>
          </div>
        </div>
      </section>

      <section className="bg-muted/60 py-14 sm:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-serif-display text-3xl font-semibold text-primary sm:text-4xl">
            Frequently asked questions
          </h2>
          <Accordion type="single" collapsible className="mt-8 space-y-3">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`} className="rounded-2xl border bg-card px-5 last:border-b">
                <AccordionTrigger className="text-left text-sm font-semibold hover:no-underline sm:text-base">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Still curious?{' '}
            <a
              href={buildWhatsAppGeneralLink('Hello Kashmiri Suits! I have a question.')}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Ask us on WhatsApp
            </a>{' '}
            — we love hearing from you.
          </p>
        </div>
      </section>
      <SiteFooter />
    </SiteChrome>
  );
}
