import { getSupabaseClient } from './client';
import type { Category, Product, ProductInput, CategoryInput, SortOption } from './types';

const VENDOR_FIELDS = 'profiles!products_vendor_id_fkey(shop_name, whatsapp_number)';

interface RawProductRow extends Omit<Product, 'vendor_shop_name' | 'vendor_whatsapp'> {
  profiles?: { shop_name: string; whatsapp_number: string } | null;
}

function mapVendor(row: RawProductRow): Product {
  const { profiles, ...rest } = row;
  return {
    ...rest,
    vendor_shop_name: profiles?.shop_name ?? null,
    vendor_whatsapp: profiles?.whatsapp_number ?? null,
  };
}

export async function revalidateStorefront() {
  const supabase = getSupabaseClient();
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!session) throw new Error('You must be signed in to refresh the storefront.');

  const response = await fetch('/api/revalidate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (!response.ok) {
    const result: unknown = await response.json();
    const message =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : `Storefront refresh failed (${response.status}).`;
    throw new Error(message);
  }
}

export async function getCategories(): Promise<Category[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

function sortProducts(products: Product[], sort: SortOption): Product[] {
  const sorted = [...products];
  switch (sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'name-asc':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'name-desc':
      sorted.sort((a, b) => b.name.localeCompare(a.name));
      break;
    case 'code-asc':
      sorted.sort((a, b) => a.code.localeCompare(b.code));
      break;
    default:
      sorted.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }
  return sorted;
}

export async function getProducts(options?: {
  category?: string;
  search?: string;
  sort?: SortOption;
  featured?: boolean;
  size?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
}): Promise<Product[]> {
  const supabase = getSupabaseClient();
  let query = supabase.from('products').select(`*, ${VENDOR_FIELDS}`);
  if (options?.category) query = query.eq('category', options.category);
  if (options?.featured) query = query.eq('featured', true);
  if (options?.size) query = query.ilike('sizes', `%${options.size}%`);
  if (options?.minPrice !== undefined) query = query.gte('price', options.minPrice);
  if (options?.maxPrice !== undefined) query = query.lte('price', options.maxPrice);
  if (options?.search) {
    const term = `%${options.search}%`;
    query = query.or(`name.ilike.${term},code.ilike.${term}`);
  }
  const { data, error } = await query;
  if (error) throw error;
  let products = sortProducts(
    ((data ?? []) as unknown as RawProductRow[]).map(mapVendor),
    options?.sort ?? 'newest'
  );
  if (options?.limit) products = products.slice(0, options.limit);
  return products;
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .select(`*, ${VENDOR_FIELDS}`)
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw error;
  return data ? mapVendor(data as unknown as RawProductRow) : null;
}

export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('products')
    .select(`*, ${VENDOR_FIELDS}`)
    .eq('category', product.category)
    .neq('id', product.id)
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as unknown as RawProductRow[]).map(mapVendor);
}

export async function createProduct(input: ProductInput, vendorId?: string): Promise<void> {
  const supabase = getSupabaseClient();
  const row: Record<string, unknown> = { ...input, is_listed: vendorId ? false : true };
  if (vendorId) row.vendor_id = vendorId;
  const { error } = await supabase.from('products').insert(row);
  if (error) throw error;
  if (!vendorId) await revalidateStorefront();
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput> & { is_listed?: boolean },
  opts?: { vendorId?: string }
): Promise<void> {
  const supabase = getSupabaseClient();
  const { data } = await supabase
    .from('products')
    .select('slug, category, vendor_id, is_listed')
    .eq('id', id)
    .maybeSingle();
  const row: Record<string, unknown> = { ...input };
  if (opts?.vendorId && data?.is_listed) {
    row.is_listed = false; // vendor edits of listed products go back to admin review
  }
  const { error } = await supabase.from('products').update(row).eq('id', id);
  if (error) throw error;
  if (!opts?.vendorId) await revalidateStorefront();
}

export async function deleteProduct(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
  await revalidateStorefront();
}

export async function createCategory(input: CategoryInput): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('categories').insert(input);
  if (error) throw error;
  await revalidateStorefront();
}

export async function updateCategory(id: string, input: Partial<CategoryInput>): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('categories').update(input).eq('id', id);
  if (error) throw error;
  await revalidateStorefront();
}

export async function deleteCategory(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
  await revalidateStorefront();
}
