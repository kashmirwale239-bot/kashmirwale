import type { Metadata } from 'next';
import Link from 'next/link';
import { Banknote, CreditCard, Hand, PackageCheck, RotateCcw, ShieldCheck, Truck, Wallet } from 'lucide-react';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { Container } from '@/components/store/sections';
import { PROTECT_POINTS } from '@/components/store/protect-badge';
import { PROTECT } from '@/lib/protect';
import { siteConfig } from '@/lib/site-config';
import { formatPrice } from '@/lib/whatsapp';

export const metadata: Metadata = {
  title: `${PROTECT.name}: Pay on Delivery, ${PROTECT.returnDays}-Day Returns`,
  description: `Every order on ${siteConfig.name} is protected: pay on delivery after checking the parcel, or pay online and KashmirWale holds the money until your return window closes, ${PROTECT.returnDays}-day returns for every seller, a full refund if hand embroidery is machine work, and cash on delivery.`,
  alternates: { canonical: '/protect' },
};

const ICONS = [Wallet, RotateCcw, Hand, Banknote];

const STEPS = [
  { icon: CreditCard, title: 'You choose how to pay', text: 'Pay on delivery after you see the parcel, or pay KashmirWale online with UPI, card or net banking. Nobody asks you to pay a seller in advance.' },
  { icon: Truck, title: 'The seller ships', text: 'The seller packs your order and adds a courier tracking number, which you see on your order page.' },
  { icon: PackageCheck, title: 'You check it', text: `You have ${PROTECT.returnDays} days after delivery to return it, and ${PROTECT.authenticityDays} days to claim it is not hand work as listed.` },
  { icon: ShieldCheck, title: 'Returns are handled by us', text: 'If you return it, you get your money back. Paid online? We hold it and refund you ourselves. Paid on delivery? If the seller does not refund you in time, we refund you ourselves.' },
];

const RULES: { heading: string; body: string[] }[] = [
  {
    heading: 'Returns: 7 days, every seller',
    body: [
      `Ask for a return from your order page within ${PROTECT.returnDays} days of delivery if the size is wrong, it does not look like the photos, or it is not what you ordered.`,
      'Suits and clothing must be unworn and unwashed, with tags. Pieces stitched or altered for you can be returned only if they are faulty or not as described.',
      'We arrange the pickup. If pickup is not available at your PIN code, we tell you how to send it back and refund the postage when the return is accepted.',
    ],
  },
  {
    heading: 'Hand work, or your money back',
    body: [
      `If a piece sold as hand-embroidered (aari, sozni, tilla, kashida) turns out to be machine work, report it within ${PROTECT.authenticityDays} days of delivery for a full refund, including delivery.`,
      'Our team checks the back of the embroidery from your photos and, if needed, the piece itself. The seller cannot overrule this decision.',
    ],
  },
  {
    heading: 'Damaged, wrong or spoiled',
    body: [
      `Report a damaged parcel, a wrong item, or spoiled food within ${PROTECT.damageHours} hours of delivery, with a photo. You get a replacement or a full refund, whichever you choose.`,
      'Food (saffron, dates, dry fruits) cannot be returned once opened for hygiene reasons, unless it is spoiled, damaged or not as described.',
    ],
  },
  {
    heading: 'Refunds',
    body: [
      `Refunds are made within ${PROTECT.refundBusinessDays} business days of the return reaching the seller.`,
      'Paid online: KashmirWale holds your money until the return window closes and refunds you directly, so your refund never depends on the seller agreeing.',
      `Paid on delivery: you raise the return with KashmirWale, not the seller. The seller refunds you by UPI or bank transfer. If the seller has not refunded you within ${PROTECT.refundBusinessDays} business days of the return reaching them, KashmirWale refunds you itself. Either way, you get your money back.`,
    ],
  },
  {
    heading: 'Cash on delivery and delivery charges',
    body: [
      `Cash on delivery is available in India for orders up to ${formatPrice(PROTECT.codLimit)} per seller. You pay the seller's courier in cash or by UPI after you see the parcel.`,
      `Delivery is free in India on orders from ${formatPrice(PROTECT.freeDeliveryFrom)} per seller, otherwise ${formatPrice(PROTECT.deliveryFee)}. Most orders reach you in ${siteConfig.delivery.india}.`,
    ],
  },
  {
    heading: 'Buying from outside India',
    body: [
      'Message us before you order for a fixed shipping price and delivery date to your country. International orders are paid online, and your money is held until your return window closes.',
    ],
  },
];

const FAQ = [
  { q: 'Why should I trust a new website?', a: 'Because you never pay a stranger in advance. Pay on delivery after you have seen the parcel, or pay online and KashmirWale holds the money until you have had the piece for 7 days. Every seller and listing is checked by us first.' },
  { q: 'Can I still order on WhatsApp?', a: 'Yes, and you can chat with sellers on WhatsApp about anything. But only orders placed through checkout on this website are covered by Protect. Never pay a seller in advance outside checkout.' },
  { q: 'Can I see the actual piece before I pay?', a: 'Yes. Tap “Ask for a video” on any product and the seller will send a video of the actual piece on WhatsApp, including the back of the embroidery.' },
  { q: 'What if the seller does not ship?', a: 'If your order is not shipped within 5 days of placing it, message us and we cancel it. If you paid online, we refund you in full: the seller has not been paid, so there is nothing to chase. If you chose cash on delivery, you have paid nothing.' },
];

export default function ProtectPage() {
  return (
    <SiteChrome>
      <section className="bg-gradient-to-b from-accent/10 to-transparent">
        <Container className="py-10 sm:py-14">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-bold uppercase tracking-wider text-accent shadow-sm">
            <ShieldCheck className="h-4 w-4" aria-hidden /> {PROTECT.name}
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-[34px] font-semibold leading-[1.1] sm:text-5xl">
            Your money stays with us until you are happy with your order
          </h1>
          <p className="mt-4 max-w-xl text-[15px] text-muted-foreground sm:text-base">
            Every order placed on {siteConfig.name} is protected, whichever seller it comes from. One written policy, backed by us, not left to each seller.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PROTECT_POINTS.map((p, i) => {
              const Icon = ICONS[i];
              return (
                <div key={p.title} className="rounded-2xl border bg-card p-4">
                  <Icon className="h-7 w-7 text-accent" aria-hidden />
                  <p className="mt-3 font-bold">{p.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{p.text}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </section>

      <Container className="py-10">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">How it works</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl bg-muted/50 p-4">
              <span className="absolute right-4 top-3 text-3xl font-bold text-foreground/10">{i + 1}</span>
              <s.icon className="h-6 w-6 text-primary" aria-hidden />
              <p className="mt-3 font-bold">{s.title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </Container>

      <Container className="max-w-3xl pb-6">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">The full policy</h2>
        <div className="mt-5 space-y-7">
          {RULES.map((r) => (
            <div key={r.heading}>
              <h3 className="text-lg font-bold">{r.heading}</h3>
              {r.body.map((p) => (
                <p key={p} className="mt-2 text-sm leading-relaxed text-foreground/80 sm:text-[15px]">{p}</p>
              ))}
            </div>
          ))}
        </div>

        <h2 className="mt-12 font-display text-2xl font-semibold sm:text-3xl">Questions</h2>
        <div className="mt-4 divide-y rounded-2xl border bg-card">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-4">
              <summary className="cursor-pointer list-none font-semibold marker:hidden">
                {f.q}
              </summary>
              <p className="mt-2 text-sm text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 rounded-2xl bg-primary p-6 text-primary-foreground">
          <p className="text-lg font-bold">Shop with Protect</p>
          <p className="mt-1 text-sm opacity-90">Add items to your cart and check out on this website. That is all it takes.</p>
          <Link href="/shop" className="press mt-4 inline-flex h-11 items-center rounded-xl bg-card px-5 text-sm font-semibold text-foreground">
            Start shopping
          </Link>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          For sellers: payouts for Protect orders are made after the buyer&apos;s {PROTECT.returnDays}-day return window closes, less the KashmirWale commission.
          Last updated December 2026.
        </p>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
