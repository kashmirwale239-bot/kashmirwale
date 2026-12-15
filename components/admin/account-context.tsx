'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/client';

export interface VendorProfile {
  id: string;
  email: string;
  shop_name: string;
  whatsapp_number: string;
  role: 'admin' | 'vendor';
  status: 'pending' | 'approved' | 'rejected';
  store_slug?: string | null;
  store_tagline?: string;
  store_bio?: string;
  location?: string;
  verified?: boolean;
}

const FIELDS_V2 = 'id, email, shop_name, whatsapp_number, role, status, store_slug, store_tagline, store_bio, location, verified';
const FIELDS_V1 = 'id, email, shop_name, whatsapp_number, role, status';

async function fetchProfile(userId: string): Promise<VendorProfile | null> {
  const supabase = getSupabaseClient();
  let res = await supabase.from('profiles').select(FIELDS_V2).eq('id', userId).maybeSingle();
  if (res.error) res = await supabase.from('profiles').select(FIELDS_V1).eq('id', userId).maybeSingle();
  return (res.data as VendorProfile) ?? null;
}

interface AccountContextValue {
  session: Session | null;
  profile: VendorProfile | null;
  recoveryMode: boolean;
  setRecoveryMode: (active: boolean) => void;
}

const AccountContext = createContext<AccountContextValue>({
  session: null,
  profile: null,
  recoveryMode: false,
  setRecoveryMode: () => undefined,
});

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) {
        setProfile(await fetchProfile(data.session.user.id));
      }
      setLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      setSession(newSession);
      if (!newSession) {
        setProfile(null);
        return;
      }
      void fetchProfile(newSession.user.id).then(setProfile);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <AccountContext.Provider value={{ session, profile, recoveryMode, setRecoveryMode }}>
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount() {
  return useContext(AccountContext);
}
