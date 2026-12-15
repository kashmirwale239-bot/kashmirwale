'use client';

import { cn } from '@/lib/utils';
import { useCurrency } from '@/lib/local-store';
import { discountPercent, formatPrice } from '@/lib/whatsapp';

interface PriceProps {
  price: number;
  mrp?: number | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** INR price (what is charged), optional MRP and discount, plus an approximate local price. */
export function Price({ price, mrp, size = 'sm', className }: PriceProps) {
  const { currency } = useCurrency();
  const off = discountPercent(price, mrp);
  const approx =
    currency.code !== 'INR'
      ? `≈ ${currency.symbol}${Math.round(price * currency.rate).toLocaleString('en-US')}`
      : null;

  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span
        className={cn(
          'font-semibold tabular-nums text-foreground',
          size === 'sm' && 'text-[15px]',
          size === 'md' && 'text-lg',
          size === 'lg' && 'text-2xl sm:text-[28px]'
        )}
      >
        {formatPrice(price)}
      </span>
      {off > 0 && (
        <>
          <span className={cn('tabular-nums text-muted-foreground line-through', size === 'lg' ? 'text-base' : 'text-xs')}>
            {formatPrice(mrp!)}
          </span>
          <span className={cn('font-semibold text-success', size === 'lg' ? 'text-base' : 'text-xs')}>{off}% off</span>
        </>
      )}
      {approx && (
        <span className={cn('basis-full text-muted-foreground', size === 'lg' ? 'text-sm' : 'text-[11px]')}>
          {approx} approx.
        </span>
      )}
    </div>
  );
}
