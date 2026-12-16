import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { MyOrders } from '@/components/store/order-view';
import { Container } from '@/components/store/sections';

export const metadata: Metadata = {
  title: 'My orders',
  robots: { index: false, follow: false },
};

export default function OrdersPage() {
  return (
    <SiteChrome>
      <Container className="pb-10 pt-5">
        <h1 className="font-display text-[28px] font-semibold sm:text-4xl">My orders</h1>
        <p className="mt-1 text-sm text-muted-foreground">Orders placed on this device. Keep the link in your confirmation to open an order anywhere.</p>
        <div className="mt-5">
          <Suspense fallback={<div className="shimmer h-40 rounded-2xl" />}>
            <MyOrders />
          </Suspense>
        </div>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
