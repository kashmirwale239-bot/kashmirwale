import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { CartView } from '@/components/store/cart-view';
import { Container } from '@/components/store/sections';

export const metadata: Metadata = {
  title: 'Your cart',
  robots: { index: false, follow: true },
};

export default function CartPage() {
  return (
    <SiteChrome>
      <Container className="pb-40 pt-5 lg:pb-10">
        <h1 className="font-display text-[28px] font-semibold sm:text-4xl">Cart</h1>
        <p className="mt-1 text-sm text-muted-foreground">Saved on this device. Check out once: your money is held by Kashmirwale until delivery.</p>
        <div className="mt-5">
          <CartView />
        </div>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
