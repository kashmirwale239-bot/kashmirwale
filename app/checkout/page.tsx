import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteChrome } from '@/components/site-chrome';
import { CheckoutView } from '@/components/store/checkout-view';
import { Container } from '@/components/store/sections';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <SiteChrome>
      <Container className="pb-28 pt-5 lg:pb-12">
        <h1 className="font-display text-[28px] font-semibold sm:text-4xl">Checkout</h1>
        <p className="mt-1 text-sm text-muted-foreground">Protected by KashmirWale: your money is held until your return window closes.</p>
        <div className="mt-5">
          <Suspense fallback={<div className="shimmer h-96 rounded-2xl" />}>
            <CheckoutView />
          </Suspense>
        </div>
      </Container>
    </SiteChrome>
  );
}
