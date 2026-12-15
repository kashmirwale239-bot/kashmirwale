import Image from 'next/image';
import type { Metadata } from 'next';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppGeneralLink } from '@/lib/whatsapp';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: 'Our Story',
  description:
    'The story of Kashmiri Suits — valley heritage, patient craftsmanship, and a simple promise: beautiful suits, ordered in one tap, delivered with care.',
};

const values = [
  {
    title: 'Chosen by hand',
    body: 'Every fabric is felt, draped and inspected before it joins the collection. If we would not wear it ourselves, we do not sell it.',
  },
  {
    title: 'Craft respected',
    body: 'We work directly with Kashmiri artisans and their families, so aari and sozni embroidery are valued the way they deserve.',
  },
  {
    title: 'Hospitality first',
    body: 'No carts, no checkout queues. Message us on WhatsApp and a real person helps you choose, confirms your order, and follows it through.',
  },
];

export default function OurStoryPage() {
  return (
    <SiteChrome>
      <section className="relative flex min-h-[50svh] items-center justify-center overflow-hidden">
        <Image
          src="https://images.pexels.com/photos/12611517/pexels-photo-12611517.jpeg?auto=compress&cs=tinysrgb&w=2000"
          alt="A textile seller at a bustling market in Kashmir"
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[#120701]/75" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#120701]/60 via-transparent to-[#120701]/40" />
        <div className="relative mx-auto max-w-3xl px-6 py-20 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#f0d493] [text-shadow:0_1px_4px_rgba(0,0,0,0.6)]">Our Story</p>
          <h1 className="gold-rule-center relative mx-auto mt-4 inline-block font-serif-display text-4xl font-semibold text-[#faf4e6] [text-shadow:0_2px_8px_rgba(0,0,0,0.55)] sm:text-5xl">
            From the valley, with love
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="space-y-6 text-base leading-relaxed text-foreground/85 sm:text-lg">
          <p className="font-serif-display text-2xl font-medium leading-snug text-primary sm:text-3xl">
            Kashmir has always dressed its women in patience — embroidery worked one stitch at a
            time, through winters that reward stillness.
          </p>
          <p>
            Kashmiri Suits began with a simple wish: to bring the valley’s beautiful women’s wear to
            customers everywhere, without the noise of ordinary online shopping. We start small,
            with pieces we know personally — cottons soft as a Dal Lake morning, aari work fine as
            vine tendrils, festive sets in the gold of autumn chinars.
          </p>
          <p>
            We are not a marketplace. There is no warehouse, no anonymous parcel. When you order on
            WhatsApp, a real person replies — someone who can tell you how the fabric falls, whether
            the colour suits evening wear or day wear, and when your parcel will reach your door.
          </p>
          <p>
            Everything here is intentional: a short collection rather than an endless scroll, honest
            photographs rather than retouched dreams, and prices that respect the hands that made
            each piece.
          </p>
        </div>
      </section>

      <section className="bg-muted/60 py-14 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center font-serif-display text-3xl font-semibold text-primary sm:text-4xl">
            What we promise
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {values.map((v) => (
              <div key={v.title} className="rounded-2xl border bg-card p-6 shadow-sm">
                <h3 className="font-serif-display text-xl font-semibold text-primary">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-14 text-center sm:px-6 sm:py-16">
        <h2 className="font-serif-display text-3xl font-semibold text-primary sm:text-4xl">
          A Touch of Kashmir, Woven with Love
        </h2>
        <p className="mx-auto mt-4 max-w-xl leading-relaxed text-muted-foreground">
          Browse the collection, and when something speaks to you, message us. It would be our
          pleasure to help you find the one.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a
            href={buildWhatsAppGeneralLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-7 py-3.5 text-sm font-semibold text-[#0b3d20] transition hover:brightness-105"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Say hello on WhatsApp
          </a>
        </div>
      </section>
      <SiteFooter />
    </SiteChrome>
  );
}
