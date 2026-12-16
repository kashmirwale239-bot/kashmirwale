'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { DEMO_OWNER, DEMO_VENDOR, demoApi, liveApi, type Account } from '@/lib/admin-api';
import { getSupabaseClient } from '@/lib/client';
import { cn } from '@/lib/utils';
import { AccountProvider, useAccount } from './account-context';
import { AccountLogin } from './account-login';
import { OwnerPanel } from './owner-panel';
import { VendorPanel } from './vendor-panel';

/** Demo previews never touch the database. See lib/demo-mode.ts for when they are allowed. */
import { demoAllowed, hasDatabase } from '@/lib/demo-mode';
export { demoAllowed };

export function AdminApp() {
  const params = useSearchParams();
  const demo = params.get('demo');
  if (demoAllowed && (demo === 'owner' || demo === 'seller' || demo === 'seller-pending')) {
    return <DemoAdmin which={demo} />;
  }
  if (!hasDatabase) return <NoDatabase />;
  return (
    <AccountProvider>
      <LiveAdmin />
    </AccountProvider>
  );
}

/** Before Supabase is connected there are no accounts: offer the sample-data panels instead. */
function NoDatabase() {
  const links = [
    { href: '/admin?demo=owner', title: 'Owner dashboard', text: 'Review listings, approve sellers, handle Protect orders, refunds and payouts.' },
    { href: '/admin?demo=seller', title: 'Seller dashboard', text: 'Add products, see orders, confirm and ship with tracking.' },
    { href: '/admin?demo=seller-pending', title: 'New seller', text: 'What a seller sees while waiting for approval.' },
  ];
  return (
    <div className="flex min-h-screen items-center justify-center bg-[hsl(40_20%_96%)] p-4 font-sans">
      <div className="w-full max-w-md">
        <Link href="/" className="font-brand text-3xl font-semibold">Kashmirwale</Link>
        <p className="mt-3 text-sm text-muted-foreground">
          Logins start working once the database is connected. Until then, try the dashboards with sample data. Nothing you do here is saved.
        </p>
        <div className="mt-5 space-y-2.5">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-2xl border bg-card p-4 hover:border-foreground/30">
              <p className="font-semibold">{l.title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{l.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function LiveAdmin() {
  const { session, profile, recoveryMode } = useAccount();
  const router = useRouter();
  if (recoveryMode || !session) return <AccountLogin />;
  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center text-sm text-muted-foreground">
        Your account profile could not be loaded. If the database was just set up, sign out and sign in again.
      </div>
    );
  }
  const signOut = () => {
    void getSupabaseClient().auth.signOut().then(() => router.refresh());
  };
  const me = profile as Account;
  return profile.role === 'admin' ? (
    <OwnerPanel api={liveApi} me={me} onSignOut={signOut} />
  ) : (
    <VendorPanel api={liveApi} me={me} onSignOut={signOut} />
  );
}

function DemoAdmin({ which }: { which: 'owner' | 'seller' | 'seller-pending' }) {
  const router = useRouter();
  const banner = (
    <div className="sticky top-0 z-50 flex h-8 items-center justify-center gap-3 bg-amber-300 px-3 text-[12px] font-medium text-amber-950">
      <span className="hidden sm:inline">Demo preview · sample data, nothing is saved</span>
      <span className="sm:hidden">Demo</span>
      {(['owner', 'seller', 'seller-pending'] as const).map((w) => (
        <Link key={w} href={`/admin?demo=${w}`} className={cn('rounded px-1.5 py-0.5', which === w ? 'bg-amber-950 text-amber-100' : 'underline')}>
          {w === 'owner' ? 'Owner' : w === 'seller' ? 'Seller' : 'New seller'}
        </Link>
      ))}
    </div>
  );
  const exit = () => router.push('/admin');
  if (which === 'owner') return <OwnerPanel api={demoApi} me={DEMO_OWNER} onSignOut={exit} banner={banner} />;
  return (
    <VendorPanel
      key={which}
      api={demoApi}
      me={which === 'seller' ? DEMO_VENDOR : { ...DEMO_VENDOR, id: 'demo-new', shop_name: 'Gulmarg Weaves', status: 'pending' }}
      onSignOut={exit}
      banner={banner}
    />
  );
}
