'use client';

/**
 * One interface for everything the owner and vendor panels do, with two implementations:
 * - live: Supabase (RLS and triggers enforce who may do what)
 * - demo: in-memory data for previewing the panels before the database exists (dev only)
 */
import demo from './demo-catalog.json';
import { demoFoodCategories, demoFoodProducts } from './demo-food';
import { getProductImageUrl, getSupabaseClient } from './client';
import { createCategory, createProduct, deleteCategory, deleteProduct, revalidateStorefront, updateCategory, updateProduct } from './products';
import type { Category, CategoryInput, Product, ProductInput } from './types';

export type VendorStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type ListingStatus = 'live' | 'review' | 'changes';

export interface Account {
  id: string;
  email: string;
  shop_name: string;
  whatsapp_number: string;
  role: 'admin' | 'vendor';
  status: VendorStatus;
  created_at?: string;
  store_slug?: string | null;
  store_tagline?: string;
  store_bio?: string;
  location?: string;
  verified?: boolean;
  fssai_number?: string;
}

export interface Order {
  id: string;
  ref: string;
  product_id: string | null;
  vendor_id: string | null;
  product_code: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  size: string;
  kind: 'order' | 'enquiry';
  status: OrderStatus;
  created_at: string;
}

export interface StoreSettings {
  shop_name: string;
  whatsapp_number: string;
  store_tagline: string;
  store_bio: string;
  location: string;
  fssai_number?: string;
}

export interface AdminApi {
  mode: 'live' | 'demo';
  listProducts(vendorId?: string): Promise<Product[]>;
  listCategories(): Promise<Category[]>;
  listAccounts(): Promise<Account[]>;
  listOrders(vendorId?: string): Promise<Order[]>;
  saveProduct(input: ProductInput, opts: { id?: string; vendorId?: string }): Promise<void>;
  removeProduct(id: string): Promise<void>;
  /** Owner decision on a listing. */
  review(id: string, decision: 'approve' | 'changes' | 'unlist', note?: string): Promise<void>;
  /** Vendor takes their own listing off the store. */
  hide(id: string, vendorId: string): Promise<void>;
  setVendorStatus(id: string, status: VendorStatus): Promise<void>;
  setVendorVerified(id: string, verified: boolean): Promise<void>;
  setOrderStatus(id: string, status: OrderStatus): Promise<void>;
  saveCategory(input: CategoryInput, id?: string): Promise<void>;
  removeCategory(id: string): Promise<void>;
  saveStore(vendorId: string, s: StoreSettings): Promise<void>;
  uploadImage(file: Blob, ext: string): Promise<string>;
}

export function listingStatus(p: Pick<Product, 'is_listed' | 'review_note'>): ListingStatus {
  if (p.is_listed) return 'live';
  return p.review_note ? 'changes' : 'review';
}

// ---------------------------------------------------------------- live

function friendly(err: unknown): Error {
  const msg = err instanceof Error ? err.message : typeof err === 'object' && err && 'message' in err ? String((err as { message: unknown }).message) : 'Something went wrong.';
  if (/duplicate key/i.test(msg)) return new Error('A product with this code or link already exists. Change the code or name.');
  if (/column .* does not exist|could not find the .* column/i.test(msg))
    return new Error('The database is missing the latest update. Apply the newest files in supabase/migrations.');
  return new Error(msg);
}

export const liveApi: AdminApi = {
  mode: 'live',
  async listProducts(vendorId) {
    let q = getSupabaseClient().from('products').select('*').order('created_at', { ascending: false });
    if (vendorId) q = q.eq('vendor_id', vendorId);
    const { data, error } = await q;
    if (error) throw friendly(error);
    return (data ?? []) as Product[];
  },
  async listCategories() {
    const { data, error } = await getSupabaseClient().from('categories').select('*').order('sort_order');
    if (error) throw friendly(error);
    return (data ?? []) as Category[];
  },
  async listAccounts() {
    const sb = getSupabaseClient();
    const v2 = 'id, email, shop_name, whatsapp_number, role, status, created_at, store_slug, store_tagline, store_bio, location, verified';
    const v1 = 'id, email, shop_name, whatsapp_number, role, status, created_at';
    let res: { data: unknown[] | null; error: { message: string } | null } = await sb.from('profiles').select(v2).order('created_at', { ascending: false });
    if (res.error) res = await sb.from('profiles').select(v1).order('created_at', { ascending: false });
    if (res.error) throw friendly(res.error);
    return (res.data ?? []) as Account[];
  },
  async listOrders(vendorId) {
    let q = getSupabaseClient().from('order_enquiries').select('*').order('created_at', { ascending: false }).limit(500);
    if (vendorId) q = q.eq('vendor_id', vendorId);
    const { data, error } = await q;
    if (error) {
      if (/order_enquiries/.test(error.message)) return []; // migration not applied yet
      throw friendly(error);
    }
    return (data ?? []).map((o) => ({ ...o, unit_price: Number(o.unit_price) })) as Order[];
  },
  async saveProduct(input, { id, vendorId }) {
    try {
      if (id) await updateProduct(id, input, vendorId ? { vendorId } : undefined);
      else await createProduct(input, vendorId);
    } catch (e) {
      throw friendly(e);
    }
  },
  async removeProduct(id) {
    try {
      await deleteProduct(id);
    } catch (e) {
      throw friendly(e);
    }
  },
  async review(id, decision, note) {
    const patch =
      decision === 'approve'
        ? { is_listed: true, review_note: '', reviewed_at: new Date().toISOString() }
        : decision === 'changes'
          ? { is_listed: false, review_note: note?.trim() || 'Please update this listing.', reviewed_at: new Date().toISOString() }
          : { is_listed: false };
    try {
      await updateProduct(id, patch as Partial<ProductInput> & { is_listed?: boolean });
    } catch (e) {
      throw friendly(e);
    }
  },
  async hide(id, vendorId) {
    try {
      await updateProduct(id, { is_listed: false }, { vendorId });
    } catch (e) {
      throw friendly(e);
    }
  },
  async setVendorStatus(id, status) {
    const { error } = await getSupabaseClient().rpc('admin_set_vendor_status', { vendor_id: id, new_status: status });
    if (error) throw friendly(error);
    // A seller switched on or off changes which products the store shows: refresh cached pages now.
    await revalidateStorefront().catch(() => {});
  },
  async setVendorVerified(id, verified) {
    const { error } = await getSupabaseClient().rpc('admin_set_vendor_verified', { vendor_id: id, is_verified: verified });
    if (error) throw friendly(error);
  },
  async setOrderStatus(id, status) {
    const { error } = await getSupabaseClient().from('order_enquiries').update({ status }).eq('id', id);
    if (error) throw friendly(error);
  },
  async saveCategory(input, id) {
    try {
      if (id) await updateCategory(id, input);
      else await createCategory(input);
    } catch (e) {
      throw friendly(e);
    }
  },
  async removeCategory(id) {
    try {
      await deleteCategory(id);
    } catch (e) {
      const err = friendly(e);
      if (/foreign key|violates/i.test(err.message)) throw new Error('This category still has products. Move them first.');
      throw err;
    }
  },
  async saveStore(vendorId, s) {
    const sb = getSupabaseClient();
    const { error } = await sb
      .from('profiles')
      .update({ shop_name: s.shop_name, whatsapp_number: s.whatsapp_number })
      .eq('id', vendorId);
    if (error) throw friendly(error);
    const extra = await sb
      .from('profiles')
      .update({ store_tagline: s.store_tagline, store_bio: s.store_bio, location: s.location })
      .eq('id', vendorId);
    if (extra.error) throw friendly(extra.error);
    if (s.fssai_number !== undefined) {
      const f = await sb.from('profiles').update({ fssai_number: s.fssai_number }).eq('id', vendorId);
      if (f.error) throw friendly(f.error);
    }
  },
  async uploadImage(file, ext) {
    const sb = getSupabaseClient();
    const { data: { user } } = await sb.auth.getUser();
    if (!user) throw new Error('Please sign in again to upload photos.');
    const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from('product-images').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw friendly(error);
    return getProductImageUrl(path);
  },
};

// ---------------------------------------------------------------- demo

export const DEMO_OWNER: Account = {
  id: 'demo-owner',
  email: 'owner@demo.local',
  shop_name: 'Platform owner',
  whatsapp_number: '',
  role: 'admin',
  status: 'approved',
};

export const DEMO_VENDOR: Account = {
  id: 'demo-vendor-1',
  email: 'valley.atelier@demo.local',
  shop_name: 'Valley Atelier',
  whatsapp_number: '919800000001',
  role: 'vendor',
  status: 'approved',
  created_at: '2026-11-02T10:00:00Z',
  store_slug: 'valley-atelier',
  store_tagline: 'Hand-embroidered suits from Srinagar',
  store_bio: 'Three generations of aari and sozni artisans working from Downtown Srinagar.',
  location: 'Srinagar, Kashmir',
  verified: true,
};
export const DEMO_FOOD_VENDOR: Account = {
  id: 'demo-vendor-2',
  email: 'pampore.saffron@demo.local',
  shop_name: 'Pampore Saffron Co.',
  whatsapp_number: '919800000002',
  role: 'vendor',
  status: 'approved',
  created_at: new Date(Date.now() - 12 * 86_400_000).toISOString(),
  store_slug: 'pampore-saffron-co',
  location: 'Pampore, Kashmir',
  verified: true,
  fssai_number: '10026011000123 (demo)',
};
export const DEMO_DATES_VENDOR: Account = {
  id: 'demo-vendor-6',
  email: 'lalchowk.dates@demo.local',
  shop_name: 'Lal Chowk Dates & Dry Fruits',
  whatsapp_number: '919800000006',
  role: 'vendor',
  status: 'approved',
  created_at: new Date(Date.now() - 6 * 86_400_000).toISOString(),
  store_slug: 'lal-chowk-dates',
  location: 'Lal Chowk, Srinagar',
  verified: true,
  fssai_number: '11026011000456 (demo)',
};

function seedDemo() {
  const now = Date.now();
  const day = 86_400_000;
  const accounts: Account[] = [
    DEMO_OWNER,
    DEMO_VENDOR,
    DEMO_FOOD_VENDOR,
    DEMO_DATES_VENDOR,
    { id: 'demo-vendor-5', email: 'gulmarg.dryfruits@demo.local', shop_name: 'Gulmarg Dry Fruits', whatsapp_number: '919800000005', role: 'vendor', status: 'pending', created_at: new Date(now - day).toISOString(), location: 'Baramulla, Kashmir' },
    { id: 'demo-vendor-3', email: 'kani.looms@demo.local', shop_name: 'Kanihama Kani Looms', whatsapp_number: '919800000003', role: 'vendor', status: 'pending', created_at: new Date(now - 2 * day).toISOString(), location: 'Kanihama, Budgam' },
    { id: 'demo-vendor-4', email: 'walnut.craft@demo.local', shop_name: 'Walnut Craft House', whatsapp_number: '919800000004', role: 'vendor', status: 'approved', created_at: new Date(now - 20 * day).toISOString(), location: 'Srinagar, Kashmir', verified: false },
  ];
  const products: Product[] = demo.products.map((p, i) => ({
    ...p,
    id: `demo-p-${i}`,
    sizes: 'S, M, L, XL, XXL',
    images: [p.image],
    vendor_id: DEMO_VENDOR.id,
    is_listed: i > 4,
    review_note: i === 1 ? 'Please add a back view and a close-up of the embroidery.' : i === 3 ? 'Photo is too dark. Retake in daylight.' : '',
    created_at: new Date(now - i * day * 0.7).toISOString(),
    mrp: null,
    colour: '',
    craft: '',
  }));
  demoFoodProducts.forEach(({ store: st, ...p }, i) =>
    products.push({
      ...p,
      id: `demo-f-${i}`,
      vendor_id: st === 'demo-store-dates' ? DEMO_DATES_VENDOR.id : DEMO_FOOD_VENDOR.id,
      is_listed: i !== 1,
      review_note: '',
      created_at: new Date(now - i * day * 0.4).toISOString(),
      mrp: null,
      colour: '',
      craft: '',
    } as Product)
  );
  const statuses: OrderStatus[] = ['new', 'new', 'confirmed', 'shipped', 'delivered', 'delivered', 'cancelled'];
  const orders: Order[] = Array.from({ length: 26 }, (_, i) => {
    const p = products[(i * 7) % products.length];
    const pack = p.variants?.[i % p.variants.length];
    return {
      id: `demo-o-${i}`,
      ref: `ORD-${1026 - i}`,
      product_id: p.id,
      vendor_id: p.vendor_id,
      product_code: p.code,
      product_name: p.name,
      unit_price: pack?.price ?? p.price,
      quantity: i % 5 === 0 ? 2 : 1,
      size: pack?.label ?? ['M', 'L', 'S', 'XL'][i % 4],
      kind: i % 6 === 0 ? 'enquiry' : 'order',
      status: statuses[i % statuses.length],
      created_at: new Date(now - i * day * 0.55 - (i % 3) * 3_600_000).toISOString(),
    };
  });
  const categories: Category[] = [
    { id: 'demo-c-root', slug: 'kashmiri-suits', name: 'Kashmiri Suits', description: 'Hand-embroidered Kashmiri suits.', image: demo.categories[0].image, sort_order: 0, created_at: new Date().toISOString(), parent_slug: null },
    ...demo.categories.map((c, i) => ({ ...c, id: `demo-c-${i}`, created_at: new Date().toISOString(), parent_slug: c.slug === 'new-arrivals' ? null : 'kashmiri-suits', department: 'clothing' })),
    ...demoFoodCategories.map((c) => ({ ...c })),
  ];
  return { accounts, products, orders, categories };
}

let db: ReturnType<typeof seedDemo> | null = null;
const store = () => (db ??= seedDemo());
const wait = () => new Promise((r) => setTimeout(r, 250));

export const demoApi: AdminApi = {
  mode: 'demo',
  async listProducts(vendorId) {
    await wait();
    return store().products.filter((p) => !vendorId || p.vendor_id === vendorId).map((p) => ({ ...p }));
  },
  async listCategories() {
    return store().categories.map((c) => ({ ...c }));
  },
  async listAccounts() {
    await wait();
    return store().accounts.map((a) => ({ ...a }));
  },
  async listOrders(vendorId) {
    await wait();
    return store().orders.filter((o) => !vendorId || o.vendor_id === vendorId).map((o) => ({ ...o }));
  },
  async saveProduct(input, { id, vendorId }) {
    await wait();
    const s = store();
    if (s.products.some((p) => p.id !== id && (p.code === input.code || p.slug === input.slug)))
      throw new Error('A product with this code or link already exists. Change the code or name.');
    if (id) {
      s.products = s.products.map((p) =>
        p.id === id ? { ...p, ...input, is_listed: vendorId ? false : p.is_listed } : p
      );
    } else {
      s.products.unshift({
        ...input,
        id: `demo-p-${Date.now()}`,
        vendor_id: vendorId ?? null,
        is_listed: !vendorId,
        review_note: '',
        created_at: new Date().toISOString(),
      } as Product);
    }
  },
  async removeProduct(id) {
    await wait();
    store().products = store().products.filter((p) => p.id !== id);
  },
  async review(id, decision, note) {
    await wait();
    store().products = store().products.map((p) =>
      p.id !== id
        ? p
        : decision === 'approve'
          ? { ...p, is_listed: true, review_note: '' }
          : decision === 'changes'
            ? { ...p, is_listed: false, review_note: note?.trim() || 'Please update this listing.' }
            : { ...p, is_listed: false }
    );
  },
  async hide(id) {
    await wait();
    store().products = store().products.map((p) => (p.id === id ? { ...p, is_listed: false } : p));
  },
  async setVendorStatus(id, status) {
    await wait();
    store().accounts = store().accounts.map((a) => (a.id === id ? { ...a, status } : a));
  },
  async setVendorVerified(id, verified) {
    await wait();
    store().accounts = store().accounts.map((a) => (a.id === id ? { ...a, verified } : a));
  },
  async setOrderStatus(id, status) {
    store().orders = store().orders.map((o) => (o.id === id ? { ...o, status } : o));
  },
  async saveCategory(input, id) {
    await wait();
    const s = store();
    if (id) s.categories = s.categories.map((c) => (c.id === id ? { ...c, ...input } : c));
    else s.categories.push({ ...input, id: `demo-c-${Date.now()}`, created_at: new Date().toISOString() } as Category);
  },
  async removeCategory(id) {
    const s = store();
    const c = s.categories.find((x) => x.id === id);
    if (c && s.products.some((p) => p.category === c.slug)) throw new Error('This category still has products. Move them first.');
    s.categories = s.categories.filter((x) => x.id !== id);
  },
  async saveStore(vendorId, settings) {
    await wait();
    store().accounts = store().accounts.map((a) => (a.id === vendorId ? { ...a, ...settings } : a));
  },
  async uploadImage(file) {
    await wait();
    return URL.createObjectURL(file);
  },
};
