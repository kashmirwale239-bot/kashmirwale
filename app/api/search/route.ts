import { NextResponse } from 'next/server';
import { queryProducts } from '@/lib/catalog';

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get('q') ?? '').slice(0, 80);
  if (q.trim().length < 2) return NextResponse.json({ results: [] });
  const products = await queryProducts({ search: q, limit: 6 }).catch(() => []);
  return NextResponse.json(
    {
      results: products.map((p) => ({ slug: p.slug, name: p.name, image: p.image, price: p.price, code: p.code })),
    },
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } }
  );
}
