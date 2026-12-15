/** A pack size / weight option with its own price (food and other non-clothing goods). */
export interface Variant {
  label: string;
  price: number;
  mrp?: number | null;
  available?: boolean;
}

export type Department = 'clothing' | 'food' | 'crafts' | 'home' | 'beauty';

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  sort_order: number;
  created_at: string;
  // marketplace v2 (optional until the migration is applied)
  parent_slug?: string | null;
  department?: string;
  seo_title?: string;
  seo_intro?: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  slug: string;
  code: string;
  name: string;
  price: number;
  category: string;
  description: string;
  fabric: string;
  work: string;
  pieces: string;
  sizes: string;
  image: string;
  available: boolean;
  featured: boolean;
  vendor_id: string | null;
  is_listed: boolean;
  created_at: string;
  vendor_shop_name?: string | null;
  vendor_whatsapp?: string | null;
  // marketplace v2 (optional until the migration is applied)
  images?: string[];
  mrp?: number | null;
  colour?: string;
  craft?: string;
  tags?: string[];
  attributes?: Record<string, string>;
  origin?: string;
  handmade?: boolean;
  gi_certified?: boolean;
  seo_title?: string;
  seo_description?: string;
  updated_at?: string;
  vendor_store_slug?: string | null;
  vendor_verified?: boolean;
  vendor_location?: string | null;
  review_note?: string;
  reviewed_at?: string | null;
  // v2.2: food & other departments
  variants?: Variant[];
  vendor_fssai?: string | null;
  department?: Department;
}

export interface Store {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  bio: string;
  location: string;
  verified: boolean;
  whatsapp: string;
}

export interface ProductInput {
  slug: string;
  code: string;
  name: string;
  price: number;
  category: string;
  description: string;
  fabric: string;
  work: string;
  pieces: string;
  sizes: string;
  image: string;
  available: boolean;
  featured: boolean;
  // marketplace v2
  images?: string[];
  mrp?: number | null;
  colour?: string;
  craft?: string;
  gi_certified?: boolean;
  variants?: Variant[];
  attributes?: Record<string, string>;
}

export interface CategoryInput {
  slug: string;
  name: string;
  description: string;
  image: string;
  sort_order: number;
  parent_slug?: string | null;
  seo_title?: string;
  seo_intro?: string;
}

export type SortOption =
  | 'relevance'
  | 'newest'
  | 'price-asc'
  | 'price-desc'
  | 'discount'
  | 'name-asc'
  | 'name-desc'
  | 'code-asc';

export type SizeFilter = string;

export interface ProductQuery {
  category?: string;
  search?: string;
  sort?: SortOption;
  featured?: boolean;
  size?: string;
  craft?: string;
  fabric?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  vendorSlug?: string;
  limit?: number;
}
