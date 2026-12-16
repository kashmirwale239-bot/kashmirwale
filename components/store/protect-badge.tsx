import Link from 'next/link';
import { ChevronRight, ShieldCheck } from 'lucide-react';
import { PROTECT } from '@/lib/protect';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/whatsapp';

export const PROTECT_POINTS = [
  { title: 'Pay online: held by Kashmirwale', text: 'When you pay online, you pay us, not the seller. The seller is paid only after your return window closes.' },
  { title: `${PROTECT.returnDays}-day returns, one policy`, text: 'Not as shown, or the size is wrong? Return it. The same rules for every seller.' },
  { title: 'Hand work, or your money back', text: `If a piece sold as hand-embroidered is machine work, you get a full refund within ${PROTECT.authenticityDays} days.` },
  { title: 'Or pay on delivery', text: `Check the parcel, then pay the courier. On orders up to ${formatPrice(PROTECT.codLimit)} in India.` },
];

/** The Protect promise as a small card (checkout, cart, product page). */
export function ProtectSeal({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('rounded-xl border border-accent/30 bg-accent/[0.06] p-3.5', className)}>
      <p className="flex items-center gap-2 text-sm font-bold">
        <ShieldCheck className="h-5 w-5 text-accent" aria-hidden />
        {PROTECT.name}
      </p>
      <ul className={cn('mt-2 space-y-1.5', compact ? 'text-xs' : 'text-[13px]')}>
        {PROTECT_POINTS.map((p) => (
          <li key={p.title} className="flex gap-2">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-accent" aria-hidden />
            <span>
              <span className="font-semibold">{p.title}.</span>{!compact && <span className="text-muted-foreground"> {p.text}</span>}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/protect" className="mt-2.5 inline-flex items-center gap-0.5 text-xs font-semibold text-accent hover:underline">
        How Protect works <ChevronRight className="h-3.5 w-3.5" aria-hidden />
      </Link>
    </div>
  );
}

/** One-line badge for tight spots. */
export function ProtectBadge({ className, food = false }: { className?: string; food?: boolean }) {
  return (
    <Link href="/protect" className={cn('inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline', className)}>
      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden /> {PROTECT.name}: pay on delivery or online,{' '}
      {food ? 'refund if damaged or not as listed' : `${PROTECT.returnDays}-day returns`}
    </Link>
  );
}
