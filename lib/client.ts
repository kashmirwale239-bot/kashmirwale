import { createClient } from '@supabase/supabase-js';

export function createSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.'
    );
  }
  return createClient(url, anonKey);
}

let clientSingleton: ReturnType<typeof createSupabaseClient> | null = null;

export function getSupabaseClient() {
  if (!clientSingleton) clientSingleton = createSupabaseClient();
  return clientSingleton;
}

export function getProductImageUrl(path: string): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return path;
  return `${url}/storage/v1/object/public/product-images/${path}`;
}
