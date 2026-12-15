'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';
import type { ListingStatus, OrderStatus, VendorStatus } from '@/lib/admin-api';

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold tracking-tight sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn('min-w-0 rounded-2xl border bg-card', className)}>{children}</div>;
}

export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: 'default' | 'warn' | 'good';
  onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'press flex flex-col rounded-2xl border bg-card p-4 text-left',
        onClick && 'hover:border-foreground/25',
        tone === 'warn' && 'border-amber-300 bg-amber-50',
        tone === 'good' && 'border-success/30 bg-success/5'
      )}
    >
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="mt-1 text-2xl font-bold tabular-nums tracking-tight">{value}</span>
      {hint && <span className="mt-0.5 text-xs text-muted-foreground">{hint}</span>}
    </Tag>
  );
}

const LISTING: Record<ListingStatus, { label: string; cls: string }> = {
  live: { label: 'Live', cls: 'bg-success/10 text-success' },
  review: { label: 'In review', cls: 'bg-amber-100 text-amber-800' },
  changes: { label: 'Changes requested', cls: 'bg-destructive/10 text-destructive' },
};
const VENDOR: Record<VendorStatus, { label: string; cls: string }> = {
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800' },
  approved: { label: 'Approved', cls: 'bg-success/10 text-success' },
  rejected: { label: 'Rejected', cls: 'bg-muted text-muted-foreground' },
  suspended: { label: 'Disabled', cls: 'bg-destructive/10 text-destructive' },
};
export const ORDER: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-blue-100 text-blue-800' },
  confirmed: { label: 'Confirmed', cls: 'bg-amber-100 text-amber-800' },
  shipped: { label: 'Shipped', cls: 'bg-violet-100 text-violet-800' },
  delivered: { label: 'Delivered', cls: 'bg-success/10 text-success' },
  cancelled: { label: 'Cancelled', cls: 'bg-muted text-muted-foreground' },
};

export function Chip({ kind, value }: { kind: 'listing'; value: ListingStatus } | { kind: 'vendor'; value: VendorStatus } | { kind: 'order'; value: OrderStatus }) {
  const map = kind === 'listing' ? LISTING : kind === 'vendor' ? VENDOR : ORDER;
  const { label, cls } = (map as Record<string, { label: string; cls: string }>)[value];
  return <span className={cn('inline-flex shrink-0 items-center rounded-md px-2 py-0.5 text-[11px] font-semibold', cls)}>{label}</span>;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'press inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium',
            value === o.value ? 'border-foreground bg-foreground text-background' : 'bg-card hover:border-foreground/30'
          )}
        >
          {o.label}
          {o.count !== undefined && (
            <span className={cn('rounded-full px-1.5 text-[11px]', value === o.value ? 'bg-background/20' : 'bg-muted')}>{o.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Thumb({ src, className }: { src?: string; className?: string }) {
  return (
    <span className={cn('relative block shrink-0 overflow-hidden rounded-lg bg-muted', className ?? 'h-16 w-12')}>
      {src && <Image src={src} alt="" fill sizes="64px" className="object-cover" />}
    </span>
  );
}

export function Empty({ icon: Icon, title, text, action }: { icon: React.ElementType; title: string; text: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed px-6 py-12 text-center">
      <Icon className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
          <div className="shimmer h-16 w-12 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="shimmer h-3 w-2/3 rounded" />
            <div className="shimmer h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <span>{message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="shrink-0 font-semibold underline">
          Retry
        </button>
      )}
    </div>
  );
}

export function Btn({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'ghost' | 'good' | 'danger'; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'press inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold disabled:pointer-events-none disabled:opacity-50',
        size === 'md' ? 'h-11 px-4 text-sm' : 'h-9 px-3 text-[13px]',
        variant === 'primary' && 'bg-primary text-primary-foreground hover:brightness-110',
        variant === 'outline' && 'border bg-card hover:border-foreground/30',
        variant === 'ghost' && 'hover:bg-muted',
        variant === 'good' && 'bg-success text-white hover:brightness-110',
        variant === 'danger' && 'border border-destructive/30 text-destructive hover:bg-destructive/5',
        className
      )}
    />
  );
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const inr = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

/** Bars for the last N days, counting items by created_at. */
export function DailyBars({ dates, days = 14, label }: { dates: string[]; days?: number; label: string }) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const buckets = Array.from({ length: days }, (_, i) => {
    const d = new Date(start.getTime() - (days - 1 - i) * 86_400_000);
    const next = d.getTime() + 86_400_000;
    return { d, n: dates.filter((x) => { const t = new Date(x).getTime(); return t >= d.getTime() && t < next; }).length };
  });
  const max = Math.max(1, ...buckets.map((b) => b.n));
  return (
    <figure>
      <figcaption className="sr-only">{label}</figcaption>
      <div className="flex h-28 items-end gap-1">
        {buckets.map((b, i) => (
          <div key={i} className="flex h-full flex-1 flex-col justify-end">
            <div
              className={cn('w-full rounded-t-md', i === buckets.length - 1 ? 'bg-primary' : 'bg-primary/25')}
              style={{ height: `${Math.max(4, (b.n / max) * 100)}%` }}
              title={`${b.d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${b.n}`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
        <span>{buckets[0].d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
        <span>Today</span>
      </div>
    </figure>
  );
}
