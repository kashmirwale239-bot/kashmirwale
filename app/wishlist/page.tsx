import type { Metadata } from 'next';
import { SiteChrome } from '@/components/site-chrome';
import { SiteFooter } from '@/components/site-footer';
import { Container } from '@/components/store/sections';
import { WishlistView } from '@/components/store/wishlist-view';

export const metadata: Metadata = {
  title: 'Your wishlist',
  robots: { index: false, follow: true },
};

export default function WishlistPage() {
  return (
    <SiteChrome>
      <Container className="pt-5">
        <h1 className="font-display text-[28px] font-semibold sm:text-4xl">Wishlist</h1>
        <p className="mt-1 text-sm text-muted-foreground">Saved on this device. No account needed.</p>
        <div className="mt-5">
          <WishlistView />
        </div>
      </Container>
      <SiteFooter />
    </SiteChrome>
  );
}
