/**
 * Storefront read layer.
 *
 * - Reads from Supabase when it is configured; otherwise serves the demo catalogue
 *   (lib/demo-catalog.json, generated from the seed migrations) so the UI can be
 *   developed and reviewed locally.
 * - Works before and after the marketplace v2 migration: if the extended vendor
 *   columns are missing it falls back to the original select.
 * - Filtering, search and sorting run in memory over the listed catalogue. That is
 *   fine for the first few thousand products; move search to Postgres full-text or a
 *   search service (Typesense/Meilisearch) before that.
 */
import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import demo from './demo-catalog.json';
import { siteConfig } from './site-config';
import { DEMO_FOOD_FSSAI, DEMO_STORES, demoFoodCategories, demoFoodProducts } from './demo-food';
import type { Category, Department, Product, ProductQuery, Store, Variant } from './types';

const VENDOR_V3 =
  'profiles!products_vendor_id_fkey(shop_name, whatsapp_number, store_slug, verified, location, fssai_number)';
const VENDOR_V2 =
  'profiles!products_vendor_id_fkey(shop_name, whatsapp_number, store_slug, verified, location)';
const VENDOR_V1 = 'profiles!products_vendor_id_fkey(shop_name, whatsapp_number)';

const noSupabase = !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
/** True when Supabase is not configured at all. */
export const isDemoCatalog = noSupabase;

/**
 * In development only: if Supabase is configured but the tables are missing (migrations
 * not applied yet), serve the demo catalogue instead of an empty store. Production never
 * falls back, so a broken database shows up as an empty store, not fake products.
 */
let tablesMissing = false;
export function demoReason(): string | null {
  if (noSupabase) return 'Supabase is not configured in .env';
  if (tablesMissing) return 'database tables not found. Apply supabase/migrations in the Supabase SQL editor';
  return null;
}
function missingTable(err: { message?: string; code?: string } | null) {
  return (
    process.env.NODE_ENV !== 'production' &&
    !!err &&
    (err.code === 'PGRST205' || /could not find the table/i.test(err.message ?? ''))
  );
}

function client() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ---------- normalisation ----------

const CRAFTS: [RegExp, string][] = [
  [/sozni|sozani/i, 'Sozni'],
  [/aari/i, 'Aari'],
  [/tilla/i, 'Tilla'],
  [/kashida|kashidakari/i, 'Kashida'],
  [/kani/i, 'Kani'],
  [/zari|brocade/i, 'Zari'],
  [/crewel/i, 'Crewel'],
  [/thread|edging|border|chikankari|minimal|tonal|self/i, 'Thread work'],
];

const COLOURS = [
  'ivory', 'white', 'pearl', 'grey', 'gold', 'amber', 'saffron', 'yellow', 'mustard', 'orange',
  'terracotta', 'red', 'rose', 'pink', 'maroon', 'wine', 'lavender', 'blue', 'green', 'sage',
  'emerald', 'brown', 'henna', 'black',
];

export function deriveCraft(p: Pick<Product, 'craft' | 'work'>): string {
  if (p.craft) return p.craft;
  for (const [re, name] of CRAFTS) if (re.test(p.work ?? '')) return name;
  return '';
}

function deriveColour(p: Pick<Product, 'colour' | 'name' | 'description'>): string {
  if (p.colour) return p.colour;
  const text = `${p.name} ${p.description}`.toLowerCase();
  const hit = COLOURS.find((c) => new RegExp(`\\b${c}`).test(text));
  return hit ? hit[0].toUpperCase() + hit.slice(1) : '';
}

interface RawRow extends Omit<Product, 'vendor_shop_name' | 'vendor_whatsapp'> {
  profiles?: {
    shop_name: string;
    whatsapp_number: string;
    store_slug?: string | null;
    verified?: boolean;
    location?: string | null;
    fssai_number?: string | null;
  } | null;
}

function cleanVariants(raw: unknown): Variant[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((v) => ({
      label: String(v?.label ?? '').trim(),
      price: Number(v?.price),
      mrp: v?.mrp ? Number(v.mrp) : null,
      available: v?.available !== false,
    }))
    .filter((v) => v.label && v.price > 0);
}

function normalise(row: RawRow): Product {
  const { profiles, ...p } = row;
  const images = (p.images ?? []).filter(Boolean);
  const variants = cleanVariants(p.variants);
  if (p.image && !images.includes(p.image)) images.unshift(p.image);
  return {
    ...p,
    price: variants.length ? Math.min(...variants.map((v) => v.price)) : Number(p.price),
    variants,
    attributes: p.attributes ?? {},
    mrp: p.mrp ? Number(p.mrp) : null,
    sizes: p.sizes ?? '',
    images,
    craft: deriveCraft(p),
    colour: deriveColour(p),
    tags: p.tags ?? [],
    origin: p.origin || 'Kashmir, India',
    handmade: p.handmade ?? true,
    gi_certified: p.gi_certified ?? false,
    updated_at: p.updated_at ?? p.created_at,
    vendor_shop_name: profiles?.shop_name ?? null,
    vendor_whatsapp: profiles?.whatsapp_number ?? null,
    vendor_store_slug: profiles?.store_slug ?? null,
    vendor_verified: profiles?.verified ?? false,
    vendor_location: profiles?.location ?? null,
    vendor_fssai: profiles?.fssai_number || null,
  };
}

// ---------- demo data ----------

const DEMO_STORE: Store = {
  id: 'demo-store',
  slug: 'valley-atelier',
  name: 'Valley Atelier (demo)',
  tagline: 'Hand-embroidered suits from Srinagar',
  bio: 'Demo storefront used while Supabase is not configured. Your first real vendor will appear here once they are approved.',
  location: 'Srinagar, Kashmir',
  verified: true,
  whatsapp: '',
};

function demoProducts(): Product[] {
  const food = demoFoodProducts.map(({ store, ...p }, i) => {
    const st = DEMO_STORES.find((d) => d.id === store) ?? DEMO_STORES[0];
    return normalise({
      ...p,
      id: `demo-food-${i}`,
      vendor_id: st.id,
      is_listed: true,
      profiles: {
        shop_name: st.name,
        whatsapp_number: '',
        store_slug: st.slug,
        verified: true,
        location: st.location,
        fssai_number: DEMO_FOOD_FSSAI,
      },
    } as unknown as RawRow);
  });
  const suits = demo.products.map((p, i) =>
    normalise({
      ...p,
      id: `demo-${i}`,
      sizes: 'S, M, L, XL, XXL',
      vendor_id: DEMO_STORE.id,
      is_listed: true,
      created_at: new Date(p.created_at).toISOString(),
      profiles: {
        shop_name: DEMO_STORE.name,
        whatsapp_number: '',
        store_slug: DEMO_STORE.slug,
        verified: true,
        location: DEMO_STORE.location,
      },
    } as RawRow)
  );
  return [...suits, ...food];
}

function demoCategories(): Category[] {
  const parent: Category = {
    id: 'demo-cat-root',
    slug: 'kashmiri-suits',
    name: 'Kashmiri Suits',
    description: 'Hand-embroidered Kashmiri suits: aari, sozni, tilla and kashida work.',
    image: demo.categories[0]?.image ?? '',
    sort_order: 0,
    created_at: new Date('2026-12-01').toISOString(),
    parent_slug: null,
    department: 'clothing',
    seo_title: 'Kashmiri Suits Online: Aari, Sozni & Tilla Embroidered Suits',
    seo_intro:
      'Shop authentic Kashmiri suits made by artisans in the valley, from everyday cotton sets with fine thread work to festive silk suits with tilla and sozni embroidery.',
  };
  return [
    parent,
    ...demo.categories.map((c, i) => ({
      ...c,
      id: `demo-cat-${i}`,
      created_at: new Date('2026-12-01').toISOString(),
      parent_slug: c.slug === 'new-arrivals' ? null : 'kashmiri-suits',
      department: 'clothing',
    })),
    ...demoFoodCategories,
  ];
}

// ---------- loaders (deduplicated per request) ----------

export const getAllProducts = cache(async (): Promise<Product[]> => {
  if (isDemoCatalog) return withDepartments(demoProducts());
  const supabase = client();
  let res = await supabase.from('products').select(`*, ${VENDOR_V3}`);
  if (res.error && missingTable(res.error)) {
    tablesMissing = true;
    return withDepartments(demoProducts());
  }
  if (res.error) res = await supabase.from('products').select(`*, ${VENDOR_V2}`);
  if (res.error) res = await supabase.from('products').select(`*, ${VENDOR_V1}`);
  if (res.error) throw res.error;
  // Anonymous reads already exclude unlisted vendor products through RLS; filter again
  // so an admin session never leaks drafts into a cached page.
  return withDepartments(
    ((res.data ?? []) as unknown as RawRow[]).map(normalise).filter((p) => p.is_listed || p.vendor_id === null)
  );
});

/** Each product inherits its department from its category (or the category's parent). */
async function withDepartments(list: Product[]): Promise<Product[]> {
  const cats = await getCategories();
  const bySlug = new Map(cats.map((c) => [c.slug, c]));
  const dept = (slug: string): Department => {
    let c = bySlug.get(slug);
    for (let i = 0; c && i < 4; i++) {
      if (c.department && c.department !== 'clothing') return c.department as Department;
      c = c.parent_slug ? bySlug.get(c.parent_slug) : undefined;
    }
    return 'clothing';
  };
  return list.map((p) => ({ ...p, department: dept(p.category) }));
}

export const getCategories = cache(async (): Promise<Category[]> => {
  if (isDemoCatalog) return demoCategories();
  const { data, error } = await client().from('categories').select('*').order('sort_order');
  if (missingTable(error)) {
    tablesMissing = true;
    return demoCategories();
  }
  if (error) throw error;
  return data ?? [];
});

export async function getCategory(slug: string): Promise<Category | null> {
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

/** A category plus all of its descendants, so a parent page lists every child's products. */
export async function categoryFamily(slug: string): Promise<string[]> {
  const cats = await getCategories();
  const out = new Set([slug]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of cats) {
      if (c.parent_slug && out.has(c.parent_slug) && !out.has(c.slug)) {
        out.add(c.slug);
        grew = true;
      }
    }
  }
  return Array.from(out);
}

export async function getProduct(slug: string): Promise<Product | null> {
  return (await getAllProducts()).find((p) => p.slug === slug) ?? null;
}

export async function getStores(): Promise<Store[]> {
  const products = await getAllProducts();
  const map = new Map<string, Store>();
  for (const p of products) {
    if (!p.vendor_store_slug || map.has(p.vendor_store_slug)) continue;
    map.set(p.vendor_store_slug, {
      id: p.vendor_id ?? '',
      slug: p.vendor_store_slug,
      name: p.vendor_shop_name ?? '',
      tagline: '',
      bio: '',
      location: p.vendor_location ?? 'Kashmir',
      verified: !!p.vendor_verified,
      whatsapp: p.vendor_whatsapp ?? '',
    });
  }
  if (isDemoCatalog || tablesMissing) return [DEMO_STORE, ...DEMO_STORES];
  return Array.from(map.values());
}

export async function getStore(slug: string): Promise<Store | null> {
  if (isDemoCatalog || tablesMissing) return [DEMO_STORE, ...DEMO_STORES].find((d) => d.slug === slug) ?? null;
  const { data, error } = await client()
    .from('profiles')
    .select('id, shop_name, whatsapp_number, store_slug, store_tagline, store_bio, location, verified')
    .eq('store_slug', slug)
    .maybeSingle();
  if (missingTable(error)) {
    tablesMissing = true;
    return [DEMO_STORE, ...DEMO_STORES].find((d) => d.slug === slug) ?? null;
  }
  if (!data) return null;
  return {
    id: data.id,
    slug: data.store_slug,
    name: data.shop_name,
    tagline: data.store_tagline ?? '',
    bio: data.store_bio ?? '',
    location: data.location ?? 'Kashmir',
    verified: !!data.verified,
    whatsapp: data.whatsapp_number ?? '',
  };
}

// ---------- search & filters ----------

function tokens(s: string) {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

// Common spellings and synonyms buyers type, mapped onto catalogue words.
const SYNONYMS: Record<string, string[]> = {
  suit: ['suit', 'set', 'salwar', 'kurta'],
  salwar: ['suit', 'set'],
  kameez: ['suit', 'kurta'],
  sozani: ['sozni'],
  sozni: ['sozni', 'sozani'],
  tila: ['tilla'],
  kasheeda: ['kashida'],
  kashidakari: ['kashida'],
  embroidered: ['embroidery', 'work'],
  shawl: ['shawl', 'stole', 'pashmina'],
  pashmina: ['pashmina'],
  wedding: ['festive', 'wedding', 'silk'],
  party: ['festive'],
  summer: ['cotton', 'mul'],
  winter: ['wool', 'pashmina', 'pheran'],
  // food: Hindi / Urdu / Kashmiri names and common misspellings
  kesar: ['saffron', 'kesar'],
  keshar: ['saffron'],
  zafran: ['saffron'],
  safron: ['saffron'],
  saffron: ['saffron', 'kesar'],
  akhrot: ['walnut', 'akhrot'],
  akhrout: ['walnut'],
  walnuts: ['walnut'],
  badam: ['almond', 'badam'],
  mamra: ['mamra', 'almond'],
  almonds: ['almond'],
  khubani: ['apricot'],
  khurmani: ['apricot'],
  apricots: ['apricot'],
  khajoor: ['dates', 'date'],
  khajur: ['dates', 'date'],
  dates: ['dates', 'date'],
  kahwa: ['kahwa', 'tea'],
  kehwa: ['kahwa'],
  qahwa: ['kahwa'],
  dryfruit: ['dry fruit'],
  dryfruits: ['dry fruit'],
  nuts: ['nuts', 'walnut', 'almond'],
  gift: ['gift', 'hamper', 'box'],
};

function haystack(p: Product, categoryName: string) {
  return [
    p.name, p.code, p.description, p.fabric, p.work, p.pieces, p.craft, p.colour,
    categoryName, (p.tags ?? []).join(' '), Object.values(p.attributes ?? {}).join(' '),
  ]
    .join(' ')
    .toLowerCase();
}

export function scoreProduct(p: Product, query: string, categoryName = ''): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  if (p.code.toLowerCase() === q) return 1000;
  const hay = haystack(p, categoryName);
  const name = p.name.toLowerCase();
  let score = 0;
  for (const t of tokens(q)) {
    const alts = [t, ...(SYNONYMS[t] ?? [])];
    const inName = alts.some((a) => name.includes(a));
    const inHay = alts.some((a) => hay.includes(a));
    if (!inHay) return 0; // every word must match somewhere
    score += inName ? 10 : 3;
  }
  if (name.includes(q)) score += 20;
  return score;
}

export async function queryProducts(q: ProductQuery = {}): Promise<Product[]> {
  const [all, cats] = await Promise.all([getAllProducts(), getCategories()]);
  const catName = new Map(cats.map((c) => [c.slug, c.name]));
  const family = q.category ? new Set(await categoryFamily(q.category)) : null;

  let list = all.filter((p) => {
    if (family && !family.has(p.category)) return false;
    if (q.featured && !p.featured) return false;
    if (q.inStock && !p.available) return false;
    if (q.craft && (p.craft ?? '').toLowerCase() !== q.craft.toLowerCase()) return false;
    if (q.fabric && !p.fabric.toLowerCase().includes(q.fabric.toLowerCase())) return false;
    if (q.size && !p.sizes.toLowerCase().split(/\s*,\s*/).includes(q.size.toLowerCase())) return false;
    if (q.minPrice !== undefined && p.price < q.minPrice) return false;
    if (q.maxPrice !== undefined && p.price > q.maxPrice) return false;
    if (q.vendorSlug && p.vendor_store_slug !== q.vendorSlug) return false;
    return true;
  });

  const scores = new Map<string, number>();
  if (q.search) {
    for (const p of list) scores.set(p.id, scoreProduct(p, q.search, catName.get(p.category)));
    list = list.filter((p) => (scores.get(p.id) ?? 0) > 0);
  }

  const sort = q.sort ?? (q.search ? 'relevance' : 'newest');
  const byNewest = (a: Product, b: Product) =>
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  const discount = (p: Product) => (p.mrp && p.mrp > p.price ? (p.mrp - p.price) / p.mrp : 0);
  list.sort((a, b) => {
    switch (sort) {
      case 'relevance':
        return (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || byNewest(a, b);
      case 'price-asc':
        return a.price - b.price;
      case 'price-desc':
        return b.price - a.price;
      case 'discount':
        return discount(b) - discount(a) || byNewest(a, b);
      case 'name-asc':
        return a.name.localeCompare(b.name);
      case 'name-desc':
        return b.name.localeCompare(a.name);
      case 'code-asc':
        return a.code.localeCompare(b.code);
      default:
        // In-stock first, then newest: buyers should never land on a wall of sold-out items.
        return Number(b.available) - Number(a.available) || byNewest(a, b);
    }
  });

  return q.limit ? list.slice(0, q.limit) : list;
}

export async function getRelated(product: Product, limit = 8): Promise<Product[]> {
  const all = await getAllProducts();
  return all
    .filter((p) => p.id !== product.id && p.available && p.department === product.department)
    .map((p) => ({
      p,
      s:
        (p.category === product.category ? 3 : 0) +
        (p.craft && p.craft === product.craft ? 2 : 0) +
        (Math.abs(p.price - product.price) < product.price * 0.25 ? 1 : 0),
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Facet values present in a list, for building filters that never lead to zero results. */
export function facets(list: Product[]) {
  const count = (vals: string[]) => {
    const m = new Map<string, number>();
    for (const v of vals.filter(Boolean)) m.set(v, (m.get(v) ?? 0) + 1);
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1]);
  };
  return {
    crafts: count(list.map((p) => p.craft ?? '')),
    sizes: count(list.flatMap((p) => p.sizes.split(',').map((s) => s.trim()))),
    priceMax: Math.max(0, ...list.map((p) => p.price)),
  };
}

export function productUrl(p: Pick<Product, 'slug'>) {
  return `${siteConfig.url}/p/${p.slug}`;
}
