import { NextResponse } from 'next/server';
import { getAllProducts, getCategories, scoreProduct } from '@/lib/catalog';
import type { Product } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Stage-1 personalisation: rule-based scoring over the catalogue using the shopper's
 * on-device signals (lib/activity.ts). The request body is used for this response only
 * and never stored or logged.
 *
 * Score per product =
 *   category affinity (most-viewed categories first, decaying)
 * + craft affinity + department affinity
 * + matches one of the recent searches
 * + price close to what they usually look at
 * + small boost for bestsellers; in-stock only; already viewed/ordered excluded.
 */

const strs = (v: unknown, max: number, len = 80) =>
  (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string').slice(0, max).map((x) => x.slice(0, len));

interface Section {
  id: string;
  title: string;
  eyebrow: string;
  href?: string;
  products: Product[];
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ sections: [] }, { status: 400 });
  }
  const viewed = strs(body.viewed, 12);
  const categories = strs(body.categories, 4);
  const crafts = strs(body.crafts, 3);
  const departments = strs(body.departments, 3);
  const searches = strs(body.searches, 5, 60);
  const wishlist = strs(body.wishlist, 20);
  const ordered = strs(body.ordered, 10);
  const priceMid = typeof body.priceMid === 'number' && body.priceMid > 0 ? body.priceMid : null;

  const [all, cats] = await Promise.all([getAllProducts().catch(() => []), getCategories().catch(() => [])]);
  const catName = new Map(cats.map((c) => [c.slug, c.name]));
  const parentOf = new Map(cats.map((c) => [c.slug, c.parent_slug ?? null]));
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const seen = new Set([...viewed, ...ordered]);
  const sections: Section[] = [];
  const used = new Set<string>();

  // 1. Because you searched "…": the most recent search that has results.
  for (const q of searches) {
    const hits = all
      .filter((p) => p.available && !seen.has(p.slug))
      .map((p) => ({ p, s: scoreProduct(p, q, catName.get(p.category)) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 10)
      .map((x) => x.p);
    if (hits.length >= 2) {
      sections.push({ id: 'search', eyebrow: 'Based on your search', title: `Because you searched “${q}”`, href: `/shop?q=${encodeURIComponent(q)}`, products: hits });
      hits.slice(0, 4).forEach((p) => used.add(p.slug));
      break;
    }
  }

  // 2. Picked for you: affinity scoring.
  if (categories.length || crafts.length || departments.length || wishlist.length) {
    const wishCats = wishlist.map((s) => bySlug.get(s)?.category).filter(Boolean) as string[];
    const catWeight = (slug: string) => {
      const direct = categories.indexOf(slug);
      if (direct >= 0) return [6, 4, 3, 2][direct];
      const parent = parentOf.get(slug);
      if (parent && categories.some((c) => parentOf.get(c) === parent)) return 1.5; // sibling collection
      return 0;
    };
    const scored = all
      .filter((p) => p.available && !seen.has(p.slug) && !used.has(p.slug))
      .map((p) => {
        let s = catWeight(p.category);
        const ci = crafts.indexOf(p.craft ?? '');
        if (ci >= 0) s += [3, 2, 1][ci];
        const di = departments.indexOf(p.department ?? 'clothing');
        if (di >= 0) s += [2, 1, 0.5][di];
        if (wishCats.includes(p.category)) s += 1.5;
        if (priceMid && Math.abs(p.price - priceMid) <= priceMid * 0.35) s += 1.5;
        if (p.featured) s += 0.5;
        return { p, s };
      })
      .filter((x) => x.s >= 2)
      .sort((a, b) => b.s - a.s || Number(b.p.featured) - Number(a.p.featured));
    // Keep variety: at most 4 from one category in the top of the rail.
    const perCat = new Map<string, number>();
    const picked: Product[] = [];
    for (const { p } of scored) {
      const n = perCat.get(p.category) ?? 0;
      if (n >= 4 && picked.length < 8) continue;
      perCat.set(p.category, n + 1);
      picked.push(p);
      if (picked.length >= 10) break;
    }
    if (picked.length >= 2) sections.push({ id: 'foryou', eyebrow: 'For you', title: 'Picked for you', products: picked });
  }

  // 3. Recently viewed.
  const recent = viewed.map((s) => bySlug.get(s)).filter(Boolean) as Product[];
  if (recent.length) sections.push({ id: 'recent', eyebrow: 'Pick up where you left off', title: 'Recently viewed', products: recent.slice(0, 10) });

  return NextResponse.json({ sections }, { headers: { 'Cache-Control': 'no-store' } });
}
