'use client';

import { useEffect, useState } from 'react';
import { getSignals } from '@/lib/activity';
import type { Product } from '@/lib/types';
import { ProductRail } from './sections';

interface Section {
  id: string;
  title: string;
  eyebrow: string;
  href?: string;
  products: Product[];
}

/**
 * Personalised rails for returning shoppers ("Because you searched…", "Picked for you",
 * "Recently viewed"). First-time visitors see nothing here, so the page stays fast and
 * identical for search engines.
 */
export function ForYou({ only }: { only?: string[] }) {
  const [sections, setSections] = useState<Section[]>([]);

  useEffect(() => {
    const signals = getSignals();
    if (!signals) return;
    const ctrl = new AbortController();
    fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(signals),
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : { sections: [] }))
      .then((d: { sections: Section[] }) => setSections(d.sections ?? []))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const list = only ? sections.filter((s) => only.includes(s.id)) : sections;
  if (!list.length) return null;
  return (
    <div className="animate-in fade-in duration-500">
      {list.map((s) => (
        <ProductRail key={s.id} eyebrow={s.eyebrow} title={s.title} href={s.href} products={s.products} />
      ))}
    </div>
  );
}
