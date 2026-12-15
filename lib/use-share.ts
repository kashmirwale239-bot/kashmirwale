'use client';

import { useCallback, useEffect, useState } from 'react';

interface ShareState {
  canShare: boolean;
  copied: boolean;
}

export function useShare(): ShareState & {
  share: (data: { title: string; text: string; url: string }) => Promise<void>;
} {
  const [state, setState] = useState<ShareState>({ canShare: false, copied: false });

  useEffect(() => {
    setState((s) => ({ ...s, canShare: typeof navigator !== 'undefined' && !!navigator.share }));
  }, []);

  const share = useCallback(
    async (data: { title: string; text: string; url: string }) => {
      if (navigator.share) {
        try {
          await navigator.share(data);
          return;
        } catch (err: unknown) {
          if (err instanceof Error && err.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(data.url);
        setState((s) => ({ ...s, copied: true }));
        setTimeout(() => setState((s) => ({ ...s, copied: false })), 2000);
      } catch {
        // clipboard unavailable — nothing further to do
      }
    },
    []
  );

  return { ...state, share };
}
