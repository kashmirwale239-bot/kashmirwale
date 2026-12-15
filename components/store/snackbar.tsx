'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const EVENT = 'ks:snackbar';

export function showSnackbar(message: string, action?: { label: string; href: string }) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, action, id: Date.now() } }));
}

interface Snack {
  message: string;
  action?: { label: string; href: string };
  id: number;
}

/** Short confirmation bar above the bottom navigation, e.g. "Saved to Wishlist · View". */
export function Snackbar() {
  const [snack, setSnack] = useState<Snack | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      setSnack((e as CustomEvent<Snack>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setSnack(null), 2600);
    };
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener(EVENT, on);
      clearTimeout(timer);
    };
  }, []);

  if (!snack) return null;
  return (
    <div
      key={snack.id}
      role="status"
      aria-live="polite"
      className="animate-snackbar-in fixed inset-x-3 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+0.75rem)] z-[55] mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-foreground px-4 py-3 text-sm text-background shadow-lg lg:bottom-6"
    >
      <span>{snack.message}</span>
      {snack.action && (
        <Link href={snack.action.href} className="shrink-0 font-semibold text-gold-light" onClick={() => setSnack(null)}>
          {snack.action.label}
        </Link>
      )}
    </div>
  );
}
