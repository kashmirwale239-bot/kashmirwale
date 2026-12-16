import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { OrderView } from '@/components/store/order-view';
import { Container } from '@/components/store/sections';

export const metadata: Metadata = {
  title: 'Your order',
  robots: { index: false, follow: false },
};

export default function OrderPage({ params }: { params: { ref: string } }) {
  return (
    <SiteChrome>
      <Container className="max-w-3xl pb-10 pt-5">
        <Suspense fallback={<div className="shimmer h-96 rounded-2xl" />}>
          <OrderView refCode={decodeURIComponent(params.ref)} />
        </Suspense>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
