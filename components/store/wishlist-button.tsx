'use client';

import { useState } from 'react';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useWishlist } from '@/lib/local-store';
import { showSnackbar } from './snackbar';

export function WishlistButton({
  slug,
  name,
  variant = 'overlay',
  className,
}: {
  slug: string;
  name: string;
  variant?: 'overlay' | 'outline';
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const [pop, setPop] = useState(0);
  const saved = has(slug);
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(slug);
        if (!saved) {
          setPop((n) => n + 1);
          showSnackbar('Saved to Wishlist', { label: 'View', href: '/wishlist' });
        } else {
          showSnackbar('Removed from Wishlist');
        }
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      className={cn(
        'press inline-flex items-center justify-center',
        variant === 'overlay' &&
          'h-9 w-9 rounded-full bg-white/90 text-foreground shadow-sm backdrop-blur hover:bg-white',
        variant === 'outline' &&
          'h-12 w-12 shrink-0 rounded-xl border bg-card text-foreground hover:border-foreground/30',
        className
      )}
    >
      <Heart
        key={pop}
        className={cn('h-[18px] w-[18px] transition-colors', saved && 'fill-secondary text-secondary', pop > 0 && 'animate-heart-pop')}
        aria-hidden
      />
    </button>
  );
}
