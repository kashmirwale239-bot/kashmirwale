'use client';

import Link from 'next/link';
import { ExternalLink, LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';
import { siteConfig } from '@/lib/site-config';

export interface NavItem<T extends string> {
  id: T;
  label: string;
  icon: React.ElementType;
  badge?: number;
  /** A raised, centred button in the mobile tab bar (e.g. "Add product"). */
  primary?: boolean;
  /** Hide from the mobile tab bar (still in the desktop sidebar). */
  desktopOnly?: boolean;
}

export function AdminShell<T extends string>({
  role,
  name,
  nav,
  active,
  onNavigate,
  onSignOut,
  banner,
  children,
}: {
  role: 'Owner' | 'Seller';
  name: string;
  nav: NavItem<T>[];
  active: T;
  onNavigate: (id: T) => void;
  onSignOut: () => void;
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  const mobileNav = nav.filter((n) => !n.desktopOnly);
  const go = (id: T) => {
    onNavigate(id);
    if (!nav.find((n) => n.id === id)?.primary) window.scrollTo({ top: 0 });
  };
  return (
    <div className="min-h-screen bg-[hsl(40_20%_96%)] font-sans">
      {banner}
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-card lg:flex" style={banner ? { top: 32 } : undefined}>
        <div className="px-5 pb-4 pt-5">
          <Link href="/" className="font-brand text-2xl font-semibold">
            {siteConfig.name}
          </Link>
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-accent">{role} dashboard</p>
        </div>
        <nav className="flex-1 space-y-0.5 px-3" aria-label="Dashboard">
          {nav.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => go(n.id)}
              aria-current={active === n.id ? 'page' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                active === n.id ? 'bg-primary text-primary-foreground' : 'text-foreground/75 hover:bg-muted hover:text-foreground'
              )}
            >
              <n.icon className="h-[18px] w-[18px]" aria-hidden />
              <span className="flex-1 text-left">{n.label}</span>
              {!!n.badge && (
                <span className={cn('rounded-full px-2 text-[11px] font-bold', active === n.id ? 'bg-primary-foreground/20' : 'bg-secondary text-secondary-foreground')}>
                  {n.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="space-y-1 border-t p-3">
          <div className="px-3 py-2">
            <p className="truncate text-sm font-semibold">{name}</p>
          </div>
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground/75 hover:bg-muted">
            <ExternalLink className="h-4 w-4" aria-hidden /> View store
          </Link>
          <button type="button" onClick={onSignOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-foreground/75 hover:bg-muted">
            <LogOut className="h-4 w-4" aria-hidden /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header style={banner ? { top: 32 } : undefined} className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-tight">{name}</p>
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-accent">{role} dashboard</p>
        </div>
        <div className="flex items-center gap-1">
          <Link href="/" target="_blank" aria-label="View store" className="rounded-full p-2 hover:bg-muted">
            <ExternalLink className="h-5 w-5" aria-hidden />
          </Link>
          <button type="button" onClick={onSignOut} aria-label="Sign out" className="rounded-full p-2 hover:bg-muted">
            <LogOut className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      <main className="overflow-x-hidden px-4 pb-28 pt-4 sm:px-6 lg:ml-60 lg:px-8 lg:pb-12 lg:pt-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>

      {/* Mobile tab bar */}
      <nav aria-label="Dashboard" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur lg:hidden">
        <div className="flex h-16 items-stretch">
          {mobileNav.map((n) =>
            n.primary ? (
              <div key={n.id} className="flex flex-1 items-start justify-center">
                <button
                  type="button"
                  onClick={() => go(n.id)}
                  aria-label={n.label}
                  className="press -mt-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-card"
                >
                  <n.icon className="h-6 w-6" aria-hidden />
                </button>
              </div>
            ) : (
              <button
                key={n.id}
                type="button"
                onClick={() => go(n.id)}
                aria-current={active === n.id ? 'page' : undefined}
                className={cn('relative flex flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] font-medium', active === n.id ? 'text-foreground' : 'text-muted-foreground')}
              >
                <n.icon className="h-[22px] w-[22px]" aria-hidden />
                {n.label}
                {!!n.badge && (
                  <span className="absolute left-1/2 top-2 ml-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-secondary-foreground">
                    {n.badge}
                  </span>
                )}
              </button>
            )
          )}
        </div>
      </nav>
    </div>
  );
}
