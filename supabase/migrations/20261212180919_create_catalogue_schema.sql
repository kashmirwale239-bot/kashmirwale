/*
# Kashmiri Suits catalogue: categories, products, storage

1. New Tables
- `categories`: shop collections managed from the admin dashboard.
  - `id` (uuid, primary key)
  - `slug` (text, unique) — used in URLs like /collections/aari-work
  - `name` (text) — display name, e.g. "Aari Work"
  - `description` (text) — short editorial description
  - `image` (text) — cover image URL
  - `sort_order` (integer) — display ordering
  - `created_at` (timestamptz)

- `products`: the suit catalogue, managed from the admin dashboard.
  - `id` (uuid, primary key)
  - `slug` (text, unique) — used in URLs like /product/gulmarg-rose-aari-suit
  - `code` (text, unique) — public product code, e.g. KS-101
  - `name` (text)
  - `price` (numeric 10,2) — displayed price in INR
  - `category` (text) — references categories.slug
  - `description` (text)
  - `fabric` (text)
  - `work` (text) — embroidery/work details
  - `pieces` (text) — set contents
  - `image` (text) — image URL (Pexels placeholder or Supabase storage)
  - `available` (boolean) — stock status
  - `featured` (boolean) — shown as best seller on the home page
  - `created_at` (timestamptz) — used for New Arrivals ordering

2. Seed Data
- 5 categories: Premium Suits, Cotton Collection, Aari Work, Festive Wear, New Arrivals.
- 12 clearly-marked sample products with placeholder photography and editable prices.
  All seed rows use ON CONFLICT DO NOTHING so re-running is safe.

3. Storage
- Public storage bucket `product-images` for product photos uploaded from the admin.
- Storage policies: public read; authenticated users may upload, update and delete.

4. Security
- RLS enabled on both tables.
- Public (anon + authenticated) can SELECT — the storefront is public.
- Authenticated users (the boutique owner signed into the admin) can INSERT,
  UPDATE and DELETE — four separate CRUD policies, never FOR ALL.
- Grants: anon + authenticated get SELECT; authenticated also gets full CRUD;
  service_role gets SELECT for any server-side reads.
*/

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  price numeric(10,2) NOT NULL,
  category text NOT NULL REFERENCES categories(slug) ON UPDATE CASCADE ON DELETE RESTRICT,
  description text NOT NULL DEFAULT '',
  fabric text NOT NULL DEFAULT '',
  work text NOT NULL DEFAULT '',
  pieces text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  available boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);
CREATE INDEX IF NOT EXISTS products_featured_idx ON products (featured);
CREATE INDEX IF NOT EXISTS products_created_at_idx ON products (created_at DESC);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON categories, products TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories, products TO authenticated;
GRANT SELECT ON categories, products TO service_role;

DROP POLICY IF EXISTS "Public can view categories" ON categories;
CREATE POLICY "Public can view categories" ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can add categories" ON categories;
CREATE POLICY "Admins can add categories" ON categories FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can edit categories" ON categories;
CREATE POLICY "Admins can edit categories" ON categories FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can remove categories" ON categories;
CREATE POLICY "Admins can remove categories" ON categories FOR DELETE TO authenticated USING (true);

DROP POLICY IF EXISTS "Public can view products" ON products;
CREATE POLICY "Public can view products" ON products FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins can add products" ON products;
CREATE POLICY "Admins can add products" ON products FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can edit products" ON products;
CREATE POLICY "Admins can edit products" ON products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can remove products" ON products;
CREATE POLICY "Admins can remove products" ON products FOR DELETE TO authenticated USING (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
CREATE POLICY "Admins can upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
CREATE POLICY "Admins can update product images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'product-images') WITH CHECK (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;
CREATE POLICY "Admins can delete product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images');

INSERT INTO categories (slug, name, description, image, sort_order) VALUES
  ('premium-suits', 'Premium Suits', 'Our finest sets, richly hand-finished for gatherings that matter.', 'https://images.pexels.com/photos/20382095/pexels-photo-20382095.jpeg?auto=compress&cs=tinysrgb&w=900', 1),
  ('cotton-collection', 'Cotton Collection', 'Breathable everyday elegance, soft as valley mornings.', 'https://images.pexels.com/photos/33824984/pexels-photo-33824984.jpeg?auto=compress&cs=tinysrgb&w=900', 2),
  ('aari-work', 'Aari Work', 'Fine aari hand embroidery, stitched motif by motif.', 'https://images.pexels.com/photos/36552689/pexels-photo-36552689.jpeg?auto=compress&cs=tinysrgb&w=900', 3),
  ('festive-wear', 'Festive Wear', 'Chinar golds and celebration weaves for special days.', 'https://images.pexels.com/photos/20841148/pexels-photo-20841148.jpeg?auto=compress&cs=tinysrgb&w=900', 4),
  ('new-arrivals', 'New Arrivals', 'The latest pieces to arrive from our atelier.', 'https://images.pexels.com/photos/36104974/pexels-photo-36104974.jpeg?auto=compress&cs=tinysrgb&w=900', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (slug, code, name, price, category, description, fabric, work, pieces, image, available, featured, created_at) VALUES
  ('gulmarg-rose-aari-suit', 'KS-101', 'Gulmarg Rose Aari Suit', 5450, 'aari-work', 'A soft cotton-silk set with rose vines embroidered in fine aari work along the hem and sleeves.', 'Premium cotton silk', 'Aari hand embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20777176/pexels-photo-20777176.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-20'),
  ('dal-lake-ivy-cotton-set', 'KS-102', 'Dal Lake Ivy Cotton Set', 3850, 'cotton-collection', 'A calm ivy-toned handloom cotton set with delicate thread detailing — made for easy days.', 'Handloom cotton', 'Chikankari-inspired thread work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/34933671/pexels-photo-34933671.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-14'),
  ('saffron-dusk-premium-suit', 'KS-103', 'Saffron Dusk Premium Suit', 7850, 'premium-suits', 'Warm saffron tones on flowing viscose muslin, finished with Kashida hand embroidery.', 'Viscose muslin', 'Kashida hand embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/33824984/pexels-photo-33824984.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-08'),
  ('chinar-maroon-festive-suit', 'KS-104', 'Chinar Maroon Festive Suit', 6250, 'festive-wear', 'Deep maroon georgette with antique-gold chinar motifs in tilla and zari work.', 'Georgette', 'Tilla and zari work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/1322993/pexels-photo-1322993.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-30'),
  ('pahalgam-mist-cotton-suit', 'KS-105', 'Pahalgam Mist Cotton Suit', 3250, 'cotton-collection', 'A mist-grey breathable cotton suit with a quiet sozni-style border.', 'Breathable cotton', 'Sozni border work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/33363057/pexels-photo-33363057.jpeg?auto=compress&cs=tinysrgb&w=1200', false, false, '2026-10-22'),
  ('zun-pearl-aari-set', 'KS-106', 'Zun Pearl Aari Set', 5950, 'aari-work', 'Pearl-white cotton silk with fine aari paisley work — understated and graceful.', 'Cotton silk blend', 'Fine aari paisley work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36104908/pexels-photo-36104908.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-25'),
  ('badam-wari-festive-suit', 'KS-107', 'Badam Wari Festive Suit', 6750, 'festive-wear', 'Raw silk in festival tones with almond-blossom motifs inspired by Kashmiri gardens.', 'Raw silk', 'Chinar and badam motif embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20841148/pexels-photo-20841148.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-18'),
  ('shalimar-gold-premium-suit', 'KS-108', 'Shalimar Gold Premium Suit', 8450, 'premium-suits', 'A silk-wool blend in antique gold with sozni hand embroidery — our signature piece.', 'Silk wool blend', 'Sozni hand embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20382095/pexels-photo-20382095.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-28'),
  ('nigeen-lake-cotton-set', 'KS-109', 'Nigeen Lake Cotton Set', 2950, 'cotton-collection', 'Soft mul cotton with minimal thread embroidery — light as lake air.', 'Mul cotton', 'Minimal thread embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20690513/pexels-photo-20690513.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-12'),
  ('harud-amber-festive-suit', 'KS-110', 'Harud Amber Festive Suit', 7150, 'festive-wear', 'Amber chanderi silk with aari floral work, celebrating the gold of autumn.', 'Chanderi silk', 'Aari floral work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36552689/pexels-photo-36552689.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-30'),
  ('verinag-ivory-premium-suit', 'KS-111', 'Verinag Ivory Premium Suit', 6850, 'premium-suits', 'Ivory cotton silk with kashida chinar work in muted gold and sage.', 'Cotton silk', 'Kashida chinar work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36104974/pexels-photo-36104974.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-02'),
  ('kokernag-sage-aari-suit', 'KS-112', 'Kokernag Sage Aari Suit', 5250, 'aari-work', 'Sage green cotton silk with aari vine embroidery trailing along the panels.', 'Cotton silk', 'Aari vine embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/35228823/pexels-photo-35228823.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-26')
ON CONFLICT (slug) DO NOTHING;