import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { guides } from '@/lib/guides';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { Container } from '@/components/store/sections';

export const metadata: Metadata = {
  title: 'Guides: Kashmiri embroidery, Pashmina and sizing',
  description:
    'Plain-language guides to buying authentic Kashmiri products: embroidery types, how to identify real Pashmina, and how to choose your suit size.',
  alternates: { canonical: '/guides' },
};

export default function GuidesPage() {
  return (
    <SiteChrome>
      <Container className="pt-5">
        <h1 className="font-display text-[28px] font-semibold sm:text-4xl">Guides</h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">Know what you are buying, from the people who make it.</p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`} className="group">
              <span className="relative block aspect-[16/10] overflow-hidden rounded-xl bg-muted">
                <Image src={g.image} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition duration-500 group-hover:scale-105" />
              </span>
              <h2 className="mt-3 font-semibold leading-snug group-hover:underline">{g.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{g.description}</p>
            </Link>
          ))}
        </div>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
