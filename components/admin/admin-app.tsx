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
import { demoAllowed } from '@/lib/demo-mode';
export { demoAllowed };

export function AdminApp() {
  const params = useSearchParams();
  const demo = params.get('demo');
  if (demoAllowed && (demo === 'owner' || demo === 'seller' || demo === 'seller-pending')) {
    return <DemoAdmin which={demo} />;
  }
  return (
    <AccountProvider>
      <LiveAdmin />
    </AccountProvider>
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
