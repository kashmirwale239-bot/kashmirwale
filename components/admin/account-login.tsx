'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Mail, Store } from 'lucide-react';
import { getSupabaseClient } from '@/lib/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAccount } from './account-context';
import { demoAllowed } from '@/lib/demo-mode';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';

export function AccountLogin() {
  const router = useRouter();
  const { setRecoveryMode } = useAccount();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shopName, setShopName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setMode('reset');
        setError(null);
        setNotice('Create a strong new password for your account.');
      }
    });

    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    if (hash.includes('type=recovery')) setMode('reset');

    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      if (mode === 'forgot') {
        if (!email.trim()) {
          setError('Enter the email address for your account.');
          return;
        }
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/admin`,
        });
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setNotice('If that account exists, a password reset link has been sent to your email.');
        return;
      }
      if (mode === 'reset') {
        if (password.length < 8) {
          setError('Your password must be at least 8 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setError('The passwords do not match.');
          return;
        }
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) {
          setError(updateError.message);
          return;
        }
        setPassword('');
        setConfirmPassword('');
        setMode('login');
        setRecoveryMode(false);
        setNotice('Password updated successfully. Sign in with your new password.');
        window.history.replaceState({}, document.title, '/admin');
        return;
      }
      if (mode === 'signup') {
        const digits = whatsapp.replace(/[^0-9]/g, '');
        if (digits.length < 10) {
          setError('Please enter a valid WhatsApp number with country code, e.g. 919876543210.');
          return;
        }
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { shop_name: shopName, whatsapp_number: digits }, emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (signUpError) {
          setError(
            signUpError.message.includes('already registered')
              ? 'An account with this email already exists. Try signing in.'
              : signUpError.message
          );
          return;
        }
        setNotice(
          signUpData.session
            ? 'Account created! Your vendor account is pending approval by the platform admin. You will be able to upload products once approved.'
            : 'Check your email to confirm your account. After confirming, your vendor account will be pending admin approval.'
        );
        return;
      }
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) {
        setError(
          authError.message === 'Invalid login credentials'
            ? 'That email or password is not correct.'
            : authError.message
        );
        return;
      }
      router.refresh();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#160d08] px-4 py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(194,153,89,0.18),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.06),transparent_32%)]" />
      <div className="relative w-full max-w-md rounded-[2rem] border border-white/10 bg-card/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.35)] backdrop-blur sm:p-9">
        <p className="text-center font-serif-display text-3xl font-semibold text-primary">
          Kashmiri Suits
        </p>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          {mode === 'login'
            ? 'Vendor & admin sign in'
            : mode === 'signup'
              ? 'Become a vendor'
              : mode === 'forgot'
                ? 'Recover your account'
                : 'Set a new password'}
        </p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {mode === 'signup' && (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="shop">Shop name</Label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                  <Input
                    id="shop"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Valley Threads"
                    className="h-11 pl-9"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wa">Your WhatsApp number</Label>
                <Input
                  id="wa"
                  required
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="919876543210"
                  className="h-11"
                />
                <p className="text-xs text-muted-foreground">
                  Customers' order messages for your products go here.
                </p>
              </div>
            </>
          )}
          {mode !== 'reset' && (
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 pl-9"
                />
              </div>
            </div>
          )}
          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <Label htmlFor="password">{mode === 'reset' ? 'New password' : 'Password'}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'login' ? 6 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Your password' : 'At least 8 characters'}
                  className="h-11 pl-9"
                />
              </div>
            </div>
          )}
          {mode === 'reset' && (
            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="h-11"
              />
            </div>
          )}
          {mode === 'login' && (
            <div className="-mt-2 text-right">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError(null);
                  setNotice(null);
                }}
                className="text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Forgot password?
              </button>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-foreground">
              {notice}
            </p>
          )}
          <Button type="submit" disabled={loading} className="h-11 w-full rounded-full">
            {loading
              ? 'Please wait…'
              : mode === 'login'
                ? 'Sign in'
                : mode === 'signup'
                  ? 'Create vendor account'
                  : mode === 'forgot'
                    ? 'Send reset link'
                    : 'Update password'}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {mode === 'login' ? (
            <>
              Want to sell on the platform?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setNotice(null);
                }}
                className="font-semibold text-primary underline underline-offset-4"
              >
                Register as a vendor
              </button>
            </>
          ) : mode === 'signup' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className="font-semibold text-primary underline underline-offset-4"
              >
                Sign in
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setNotice(null);
              }}
              className="font-semibold text-primary underline underline-offset-4"
            >
              Return to sign in
            </button>
          )}
        </p>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          <Link href="/" className="underline underline-offset-2">
            ← Back to the storefront
          </Link>
        </p>
        {demoAllowed && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Try it with sample data, no password:{' '}
            <Link href="/admin?demo=owner" className="font-semibold underline">Owner</Link>
            {' · '}
            <Link href="/admin?demo=seller" className="font-semibold underline">Seller</Link>
          </p>
        )}
      </div>
    </div>
  );
}
