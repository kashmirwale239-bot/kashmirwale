'use client';

import { useEffect } from 'react';
import { track } from '@/lib/activity';

/** Remembers a product view on this device (see lib/activity.ts). Renders nothing. */
export function TrackView(props: { slug: string; category: string; craft: string; department: string; price: number }) {
  const { slug, category, craft, department, price } = props;
  useEffect(() => {
    track({ type: 'view', slug, category, craft, department, price });
  }, [slug, category, craft, department, price]);
  return null;
}

/** Remembers a search typed on the shop page (the search overlay records its own). */
export function TrackSearch({ q }: { q: string }) {
  useEffect(() => {
    const t = q.trim().slice(0, 60);
    if (!t) return;
    try {
      const key = 'ks:recent-searches';
      const cur = JSON.parse(window.localStorage.getItem(key) ?? '[]') as string[];
      window.localStorage.setItem(key, JSON.stringify([t, ...cur.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, 6)));
    } catch {}
  }, [q]);
  return null;
}
