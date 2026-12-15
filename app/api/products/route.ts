import { NextResponse } from 'next/server';
import { getAllProducts } from '@/lib/catalog';

/** Card data for a list of slugs (used by the wishlist page). */
export async function GET(request: Request) {
  const slugs = (new URL(request.url).searchParams.get('slugs') ?? '').split(',').filter(Boolean).slice(0, 100);
  if (slugs.length === 0) return NextResponse.json({ products: [] });
  const all = await getAllProducts().catch(() => []);
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const products = slugs.map((s) => bySlug.get(s)).filter(Boolean);
  return NextResponse.json({ products });
}
