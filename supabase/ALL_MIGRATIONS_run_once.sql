-- Paste this whole file into Supabase > SQL Editor > New query, then click Run.
-- It applies every migration in supabase/migrations in order. Run it once, on the empty database.

-- ===== 20261212180919_create_catalogue_schema.sql =====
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
-- ===== 20261212183512_tighten_anon_grants.sql =====
/*
# Tighten anon grants on catalogue tables

1. Changes
- The storefront only ever reads products and categories as `anon`; writes happen
  exclusively through the signed-in admin (`authenticated`).
- This migration REVOKEs INSERT, UPDATE and DELETE on `categories` and `products`
  from `anon`. RLS policies already blocked those writes, but removing the unused
  grants enforces least privilege at both layers.
- `anon` keeps SELECT (the public catalogue). `authenticated` keeps full CRUD for
  the admin dashboard. No policies are changed.

2. Security
- Reduces the attack surface: even a future policy mistake could not let the
  anonymous role write catalogue data.
*/

REVOKE INSERT, UPDATE, DELETE ON categories FROM anon;
REVOKE INSERT, UPDATE, DELETE ON products FROM anon;
-- ===== 20261213065934_add_sample_products_batch2.sql =====
/*
# Add 24 additional sample products

1. Changes
- Inserts 24 clearly-marked sample products (codes KS-113 to KS-136) across all five
  collections: premium-suits, cotton-collection, aari-work, festive-wear, new-arrivals.
- Realistic Kashmir-inspired names, fabrics, work descriptions and set contents.
- Mix of availability (3 out-of-stock to demonstrate stock states), best-seller flags,
  varied prices, and staggered created_at dates so New Arrivals ordering looks natural.
- All images are placeholder photography URLs; prices are sample values for the owner
  to edit from the admin dashboard.

2. Safety
- ON CONFLICT (slug) DO NOTHING makes the migration idempotent.
- No schema changes; existing rows are untouched.
*/

INSERT INTO products (slug, code, name, price, category, description, fabric, work, pieces, image, available, featured, created_at) VALUES
  ('amarbagh-rose-silk-suit', 'KS-113', 'Amargarh Rose Silk Suit', 7250, 'premium-suits', 'Blush rose silk with fine sozni vines along the cuffs — a soft statement for special afternoons.', 'Silk blend', 'Sozni vine embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20593515/pexels-photo-20593515.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-16'),
  ('sonmarg-snow-mul-set', 'KS-114', 'Sonmarg Snow Mul Set', 3150, 'cotton-collection', 'Featherweight mul cotton in snow white with pale silver thread edging.', 'Mul cotton', 'Silver thread edging', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/8887122/pexels-photo-8887122.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-08'),
  ('naseem-bagh-aari-suit', 'KS-115', 'Naseem Bagh Aari Suit', 5850, 'aari-work', 'Evening-green cotton silk with aari chinar leaves scattered across the panels.', 'Cotton silk', 'Aari chinar work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36634909/pexels-photo-36634909.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-21'),
  ('khanyar-night-festive', 'KS-116', 'Khanyar Night Festive Suit', 7950, 'festive-wear', 'Midnight-blue georgette with tilla stars and a zari border for celebration evenings.', 'Georgette', 'Tilla and zari work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/15460363/pexels-photo-15460363.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-11-26'),
  ('achabal-garden-premium', 'KS-117', 'Achabal Garden Premium Suit', 8850, 'premium-suits', 'Mughal-garden palette on silk wool — sozni floral work inspired by Achabal springs.', 'Silk wool blend', 'Sozni floral hand embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/41192930/pexels-photo-41192930.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-12-01'),
  ('chashme-shahi-cotton-set', 'KS-118', 'Chashme Shahi Cotton Set', 3450, 'cotton-collection', 'Spring-water blue cotton with a delicate self-striped texture and minimal work.', 'Cotton', 'Self-textured, minimal thread work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/31375052/pexels-photo-31375052.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-15'),
  ('pushtoo-vine-aari-set', 'KS-119', 'Pushtoo Vine Aari Set', 5650, 'aari-work', 'Warm ivory canvas with aari vine borders trailing across the hem and sleeves.', 'Cotton silk blend', 'Aari vine border work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/1322993/pexels-photo-1322993.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-20'),
  ('ganpatrao-house-festive', 'KS-120', 'Gulab Gunj Festive Suit', 8150, 'festive-wear', 'Rani-pink raw silk with dense aari rose bouquets — made for wedding-season gatherings.', 'Raw silk', 'Dense aari rose work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/29238268/pexels-photo-29238268.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-12-04'),
  ('brang-river-cotton-suit', 'KS-121', 'Brang River Cotton Suit', 2850, 'cotton-collection', 'Everyday river-grey cotton with a quiet tonal border — your easiest errand set.', 'Cotton', 'Tonal border work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36883122/pexels-photo-36883122.jpeg?auto=compress&cs=tinysrgb&w=1200', false, false, '2026-09-30'),
  ('shrine-lattice-premium', 'KS-122', 'Shrine Lattice Premium Suit', 9250, 'premium-suits', 'Deep emerald silk wool with sozni lattice windows — a heritage piece for heirloom days.', 'Silk wool blend', 'Sozni lattice hand embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20777176/pexels-photo-20777176.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-12-06'),
  ('narvoo-bloom-mul-set', 'KS-123', 'Narvoo Bloom Mul Set', 3050, 'cotton-collection', 'Powder-rose mul cotton with tiny daisy thread motifs scattered throughout.', 'Mul cotton', 'Daisy thread motifs', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20690513/pexels-photo-20690513.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-25'),
  ('zabarvan-dusk-aari-suit', 'KS-124', 'Zabarvan Dusk Aari Suit', 6450, 'aari-work', 'Dusk-lavender cotton silk with aari mountains motif along the hem.', 'Cotton silk', 'Aari landscape work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36104974/pexels-photo-36104974.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-06'),
  ('gandbal-gold-festive', 'KS-125', 'Gandbal Gold Festive Suit', 7650, 'festive-wear', 'Old-gold chanderi with zari brocade panels — glows softly under evening lights.', 'Chanderi silk', 'Zari brocade panels', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20841148/pexels-photo-20841148.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-11'),
  ('pampore-harvest-cotton', 'KS-126', 'Pampore Harvest Cotton Set', 3350, 'cotton-collection', 'Saffron-field yellow handloom cotton with a mustard thread border.', 'Handloom cotton', 'Mustard thread border', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/33824984/pexels-photo-33824984.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-28'),
  ('lolab-valley-premium', 'KS-127', 'Lolab Valley Premium Suit', 7450, 'premium-suits', 'Meadow-green viscose muslin with kashida wildflower work in cream and wine.', 'Viscose muslin', 'Kashida wildflower embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/33363057/pexels-photo-33363057.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-18'),
  ('wular-mist-aari-set', 'KS-128', 'Wular Mist Aari Set', 5050, 'aari-work', 'Lake-mist grey cotton silk with fine aari reed and heron motifs.', 'Cotton silk', 'Aari reed and heron motifs', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/34933671/pexels-photo-34933671.jpeg?auto=compress&cs=tinysrgb&w=1200', false, false, '2026-10-05'),
  ('harwan-terracotta-festive', 'KS-129', 'Harwan Terracotta Festive Suit', 6850, 'festive-wear', 'Terracotta georgette with tilla paisley work drawn from Harwan pavilion tiles.', 'Georgette', 'Tilla paisley work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/41370506/pexels-photo-41370506.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-12-08'),
  ('aruka-valley-cotton-set', 'KS-130', 'Aru Valley Cotton Set', 3250, 'cotton-collection', 'Grass-green breathable cotton with a crisp white collar detail and tonal hem.', 'Breathable cotton', 'Tonal hem work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/8828962/pexels-photo-8828962.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-10-02'),
  ('khnas-pearl-premium-suit', 'KS-131', 'Khanqah Pearl Premium Suit', 8650, 'premium-suits', 'Pearl-grey silk wool with sozni paisley in antique gold and pearl — quiet grandeur.', 'Silk wool blend', 'Sozni paisley hand embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/20382095/pexels-photo-20382095.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-12-10'),
  ('manasbal-lotus-aari', 'KS-132', 'Manasbal Lotus Aari Suit', 6150, 'aari-work', 'Lotus-pink cotton silk with aari lotus ponds embroidered along the panels.', 'Cotton silk', 'Aari lotus work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36552689/pexels-photo-36552689.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-23'),
  ('char-chinar-festive-set', 'KS-133', 'Char Chinar Festive Set', 7350, 'festive-wear', 'Island-green raw silk with four grand chinar motifs tilla-embossed on the kurta.', 'Raw silk', 'Tilla chinar motifs', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/36104908/pexels-photo-36104908.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-11-09'),
  ('doodhpathri-cloud-mul', 'KS-134', 'Doodhpathri Cloud Mul Set', 2750, 'cotton-collection', 'Milk-white mul cotton with a whisper-light cloud-grey dupatta — pure comfort.', 'Mul cotton', 'Minimal edge work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/35228823/pexels-photo-35228823.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-09-25'),
  ('kralpor-tulip-aari-suit', 'KS-135', 'Kralpor Tulip Aari Suit', 5750, 'aari-work', 'Tulip-red cotton silk with aari tulip gardens in gold thread — vivid and joyful.', 'Cotton silk', 'Aari tulip work', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/15460363/pexels-photo-15460363.jpeg?auto=compress&cs=tinysrgb&w=1200', true, true, '2026-12-11'),
  ('rangreth-henna-premium', 'KS-136', 'Rangreth Henna Premium Suit', 8050, 'premium-suits', 'Henna-brown viscose muslin with kashida henna-leaf work in copper and ivory.', 'Viscose muslin', 'Kashida henna-leaf embroidery', 'Kurta, trousers, dupatta', 'https://images.pexels.com/photos/31375052/pexels-photo-31375052.jpeg?auto=compress&cs=tinysrgb&w=1200', true, false, '2026-12-02')
ON CONFLICT (slug) DO NOTHING;
-- ===== 20261213071301_add_vendors_and_marketplace.sql =====
/*
# Marketplace: vendor accounts, approval workflow, and listing control

1. New Tables
- `profiles`: one row per account, linked 1-to-1 with auth users.
  - `id` (uuid, primary key, references auth.users)
  - `email` (text) — copied at signup for easy admin viewing
  - `shop_name` (text) — vendor's boutique name
  - `whatsapp_number` (text) — vendor's own WhatsApp number; their products' order links use it
  - `role` (text) — 'admin' or 'vendor'
  - `status` (text) — 'pending' | 'approved' | 'rejected' (admin approval workflow)
  - `created_at` (timestamptz)

2. Modified Tables
- `products`:
  - `vendor_id` (uuid, nullable, references profiles) — null = platform-owned product
  - `is_listed` (boolean, default true) — the main admin controls whether a vendor's
    product is listed publicly. Vendor-created products start unlisted.

3. Automatic account creation
- A trigger on auth.users creates the profile at signup. The FIRST account ever
  created becomes the platform admin (role admin, approved). Every account after
  that becomes a vendor with status 'pending' until the admin approves them.
- shop_name and whatsapp_number are picked up from the signup metadata.

4. Security functions
- `is_admin()` — SECURITY DEFINER helper used in policies.
- `is_approved_vendor()` — same, for approved vendors.
- `admin_set_vendor_status(vendor_id, new_status)` — only callable by the admin;
  approves/rejects/queues vendors.
- `protect_vendor_columns` trigger — only the admin can change `is_listed` or
  `vendor_id` on a product; vendors cannot self-list or move products.

5. Security (RLS changes)
- products public read now hides unlisted vendor products (admins and the owning
  vendor can still see them).
- Insert/update/delete on products: admin can do anything; approved vendors may
  manage ONLY their own products.
- categories writes tightened to admin-only (vendors cannot edit collections).
- profiles: visible to the owner, the admin, and (limited columns) publicly for
  approved vendors so product pages can show their WhatsApp order links. Vendors
  can update only their own shop_name and whatsapp_number.
- Grants updated accordingly; admin status changes go through the RPC only.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  shop_name text NOT NULL DEFAULT '',
  whatsapp_number text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'vendor' CHECK (role IN ('admin','vendor')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT (id, email, shop_name, whatsapp_number, role, status, created_at) ON profiles TO anon, authenticated;
GRANT UPDATE (shop_name, whatsapp_number) ON profiles TO authenticated;

ALTER TABLE products ADD COLUMN IF NOT EXISTS vendor_id uuid REFERENCES profiles(id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_listed boolean NOT NULL DEFAULT true;
CREATE INDEX IF NOT EXISTS products_vendor_idx ON products (vendor_id);

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin');
$$;

CREATE OR REPLACE FUNCTION public.is_approved_vendor()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'vendor' AND status = 'approved');
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_count int;
BEGIN
  SELECT count(*) INTO admin_count FROM profiles WHERE role = 'admin';
  INSERT INTO profiles (id, email, shop_name, whatsapp_number, role, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'shop_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'whatsapp_number', ''),
    CASE WHEN admin_count = 0 THEN 'admin' ELSE 'vendor' END,
    CASE WHEN admin_count = 0 THEN 'approved' ELSE 'pending' END
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.protect_vendor_columns()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_listed <> OLD.is_listed AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can change listing status';
  END IF;
  IF NEW.vendor_id IS DISTINCT FROM OLD.vendor_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can change product ownership';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_vendor_columns_trigger ON products;
CREATE TRIGGER protect_vendor_columns_trigger
BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION public.protect_vendor_columns();

CREATE OR REPLACE FUNCTION public.admin_set_vendor_status(vendor_id uuid, new_status text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can change vendor status';
  END IF;
  IF new_status NOT IN ('pending','approved','rejected') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;
  UPDATE profiles SET status = new_status WHERE id = vendor_id AND role = 'vendor';
END;
$$;

REVOKE EXECUTE ON FUNCTION public.admin_set_vendor_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_vendor_status(uuid, text) TO authenticated;

-- Products: replace broad policies with marketplace-aware ones
DROP POLICY IF EXISTS "Public can view products" ON products;
DROP POLICY IF EXISTS "Admins can add products" ON products;
DROP POLICY IF EXISTS "Admins can edit products" ON products;
DROP POLICY IF EXISTS "Admins can remove products" ON products;

CREATE POLICY "Public can view listed products"
ON products FOR SELECT
TO anon, authenticated
USING (public.is_admin() OR vendor_id IS NULL OR is_listed = TRUE OR vendor_id = auth.uid());

CREATE POLICY "Admins can add products"
ON products FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Approved vendors can add products"
ON products FOR INSERT
TO authenticated
WITH CHECK (vendor_id = auth.uid() AND public.is_approved_vendor());

CREATE POLICY "Admins can edit products"
ON products FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Approved vendors can edit own products"
ON products FOR UPDATE
TO authenticated
USING (vendor_id = auth.uid() AND public.is_approved_vendor())
WITH CHECK (vendor_id = auth.uid() AND public.is_approved_vendor());

CREATE POLICY "Admins can remove products"
ON products FOR DELETE
TO authenticated
USING (public.is_admin());

CREATE POLICY "Approved vendors can remove own products"
ON products FOR DELETE
TO authenticated
USING (vendor_id = auth.uid() AND public.is_approved_vendor());

-- Categories: admin-only writes
DROP POLICY IF EXISTS "Admins can add categories" ON categories;
DROP POLICY IF EXISTS "Admins can edit categories" ON categories;
DROP POLICY IF EXISTS "Admins can remove categories" ON categories;

CREATE POLICY "Admins can add categories"
ON categories FOR INSERT
TO authenticated
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can edit categories"
ON categories FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Admins can remove categories"
ON categories FOR DELETE
TO authenticated
USING (public.is_admin());

-- Profiles policies
DROP POLICY IF EXISTS "Profiles are visible to owner, admin, or when approved" ON profiles;
CREATE POLICY "Profiles are visible to owner, admin, or when approved"
ON profiles FOR SELECT
TO anon, authenticated
USING (auth.uid() = id OR status = 'approved' OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile details" ON profiles;
CREATE POLICY "Users can update own profile details"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can update profiles" ON profiles;
CREATE POLICY "Admins can update profiles"
ON profiles FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());
-- ===== 20261214042050_20261214080000_product_sizes_and_vendor_self_unlist.sql.sql =====
/*
# Product sizes, vendor self-unlisting, and profile backfill

1. Modified Tables
- `products`: new column `sizes` (text, default '') — a comma-separated list of
  available sizes (e.g. "S, M, L, XL"). Shown on the product page and usable as
  a shop filter. Empty string means "no size information".

2. Security changes
- `protect_vendor_columns` trigger relaxed: an approved vendor may now set
  `is_listed` to FALSE on their own product (sending an edited product back to
  the admin for re-review), but still can NEVER set it to TRUE themselves —
  only the platform admin lists products publicly.

3. Data backfill
- Any auth user created before the profiles table existed gets a profile row.
  If no admin exists yet, the earliest-created account becomes the platform
  admin (approved); everyone else becomes a pending vendor.
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS sizes text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.protect_vendor_columns()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_listed IS DISTINCT FROM OLD.is_listed AND NOT public.is_admin() THEN
    IF NEW.is_listed THEN
      RAISE EXCEPTION 'Only the platform admin can list a product publicly';
    END IF;
  END IF;
  IF NEW.vendor_id IS DISTINCT FROM OLD.vendor_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can change product ownership';
  END IF;
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  admin_exists boolean;
BEGIN
  SELECT EXISTS (SELECT 1 FROM profiles WHERE role = 'admin') INTO admin_exists;
  IF NOT admin_exists THEN
    INSERT INTO profiles (id, email, shop_name, whatsapp_number, role, status)
    SELECT u.id,
           COALESCE(u.email, ''),
           '',
           '',
           CASE WHEN row_number() OVER (ORDER BY u.created_at) = 1 THEN 'admin' ELSE 'vendor' END,
           CASE WHEN row_number() OVER (ORDER BY u.created_at) = 1 THEN 'approved' ELSE 'pending' END
    FROM auth.users u
    WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = u.id);
  ELSE
    INSERT INTO profiles (id, email, shop_name, whatsapp_number, role, status)
    SELECT u.id, COALESCE(u.email, ''), '', '', 'vendor', 'pending'
    FROM auth.users u
    WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = u.id);
  END IF;
END $$;

-- ===== 20261214050000_harden_vendor_permissions.sql =====
BEGIN;

REVOKE SELECT (email, role, status, created_at) ON TABLE public.profiles FROM anon;

DROP POLICY IF EXISTS "Admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete product images" ON storage.objects;

CREATE POLICY "Admins and approved vendors can upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (
    public.is_admin()
    OR (
      public.is_approved_vendor()
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
  )
);

CREATE POLICY "Admins and owners can update product images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (
    public.is_admin()
    OR (
      public.is_approved_vendor()
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
  )
)
WITH CHECK (
  bucket_id = 'product-images'
  AND (
    public.is_admin()
    OR (
      public.is_approved_vendor()
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
  )
);

CREATE POLICY "Admins and owners can delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (
    public.is_admin()
    OR (
      public.is_approved_vendor()
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
  )
);

CREATE OR REPLACE FUNCTION public.protect_vendor_columns()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_admin() THEN
      IF NEW.vendor_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'Vendors can only create products for their own account';
      END IF;
      NEW.is_listed := false;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.is_listed IS DISTINCT FROM OLD.is_listed AND NOT public.is_admin() THEN
    IF NEW.is_listed THEN
      RAISE EXCEPTION 'Only the platform admin can list a product publicly';
    END IF;
  END IF;
  IF NEW.vendor_id IS DISTINCT FROM OLD.vendor_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can change product ownership';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_vendor_columns_trigger ON public.products;
CREATE TRIGGER protect_vendor_columns_trigger
BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.protect_vendor_columns();

COMMIT;

-- ===== 20261216090000_marketplace_v2_catalogue_orders_seo.sql =====
/*
# Marketplace v2: an extensible catalogue, storefronts, order tracking and SEO fields

Additive only. No existing column is removed or renamed, so the current admin keeps working.

1. Categories become a tree that can hold any Kashmiri product
   - `parent_slug` (nullable) builds departments, e.g. clothing > suits, food > saffron
   - `department` groups top-level navigation (clothing, shawls, food, home, crafts)
   - `seo_title`, `seo_intro` add landing-page copy for search engines
   - `updated_at` is kept current by a trigger

2. Products get the fields a large marketplace needs
   - `images text[]`: gallery (the `image` column stays as the cover image)
   - `mrp`: optional compare-at price, used to show a discount
   - `colour`, `craft`, `tags[]`, `attributes jsonb`: facets that work for any category
   - `origin`, `handmade`, `gi_certified`: authenticity signals
   - `seo_title`, `seo_description`, `updated_at`

3. Vendor storefronts (`profiles`)
   - `store_slug` (unique, generated from shop_name), `store_tagline`, `store_bio`, `location`
   - `verified` can be set only by the admin, through `admin_set_vendor_verified`

4. `order_enquiries`: each "Order on WhatsApp" tap is logged with a reference code
   before the buyer is sent to WhatsApp. Anyone can create one only through
   `create_order_enquiry` (SECURITY DEFINER). Nobody can read them except the
   admin (all) and the vendor (their own).
*/

BEGIN;

-- ---------- shared updated_at trigger ----------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ---------- categories ----------
ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_slug text REFERENCES categories(slug) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS department text NOT NULL DEFAULT 'clothing';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS seo_title text NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS seo_intro text NOT NULL DEFAULT '';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS categories_parent_idx ON categories (parent_slug);

DROP TRIGGER IF EXISTS categories_touch_updated_at ON categories;
CREATE TRIGGER categories_touch_updated_at BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ---------- products ----------
ALTER TABLE products ADD COLUMN IF NOT EXISTS images text[] NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN IF NOT EXISTS mrp numeric(10,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS colour text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS craft text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';
ALTER TABLE products ADD COLUMN IF NOT EXISTS attributes jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS origin text NOT NULL DEFAULT 'Kashmir, India';
ALTER TABLE products ADD COLUMN IF NOT EXISTS handmade boolean NOT NULL DEFAULT true;
ALTER TABLE products ADD COLUMN IF NOT EXISTS gi_certified boolean NOT NULL DEFAULT false;
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_title text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$ BEGIN
  ALTER TABLE products ADD CONSTRAINT products_mrp_gte_price CHECK (mrp IS NULL OR mrp >= price);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS products_craft_idx ON products (craft);
CREATE INDEX IF NOT EXISTS products_colour_idx ON products (colour);
CREATE INDEX IF NOT EXISTS products_tags_idx ON products USING gin (tags);
CREATE INDEX IF NOT EXISTS products_updated_at_idx ON products (updated_at DESC);

DROP TRIGGER IF EXISTS products_touch_updated_at ON products;
CREATE TRIGGER products_touch_updated_at BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Only the admin may mark a product GI-certified (a legal claim).
CREATE OR REPLACE FUNCTION public.protect_gi_claim()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.gi_certified := false;
    ELSIF NEW.gi_certified IS DISTINCT FROM OLD.gi_certified THEN
      RAISE EXCEPTION 'Only the platform admin can mark a product GI-certified';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS protect_gi_claim_trigger ON products;
CREATE TRIGGER protect_gi_claim_trigger BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION public.protect_gi_claim();

-- ---------- vendor storefronts ----------
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS store_slug text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS store_tagline text NOT NULL DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS store_bio text NOT NULL DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT 'Srinagar, Kashmir';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_store_slug_key ON profiles (store_slug);

CREATE OR REPLACE FUNCTION public.set_store_slug()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  base text;
  candidate text;
  n int := 1;
BEGIN
  IF NEW.store_slug IS NOT NULL AND NEW.store_slug <> '' THEN
    RETURN NEW;
  END IF;
  base := trim(both '-' from regexp_replace(lower(coalesce(NEW.shop_name, '')), '[^a-z0-9]+', '-', 'g'));
  IF base = '' THEN base := 'store'; END IF;
  candidate := base;
  WHILE EXISTS (SELECT 1 FROM profiles WHERE store_slug = candidate AND id <> NEW.id) LOOP
    n := n + 1;
    candidate := base || '-' || n;
  END LOOP;
  NEW.store_slug := candidate;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS profiles_set_store_slug ON profiles;
CREATE TRIGGER profiles_set_store_slug BEFORE INSERT OR UPDATE OF shop_name, store_slug ON profiles
FOR EACH ROW EXECUTE FUNCTION public.set_store_slug();

-- Backfill slugs for existing vendors.
UPDATE profiles SET store_slug = NULL WHERE store_slug IS NULL;

GRANT SELECT (store_slug, store_tagline, store_bio, location, verified) ON profiles TO anon, authenticated;
GRANT UPDATE (store_tagline, store_bio, location) ON profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_set_vendor_verified(vendor_id uuid, is_verified boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can verify vendors';
  END IF;
  UPDATE profiles SET verified = is_verified WHERE id = vendor_id AND role = 'vendor';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_set_vendor_verified(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_vendor_verified(uuid, boolean) TO authenticated;

-- ---------- order enquiries ----------
CREATE SEQUENCE IF NOT EXISTS order_enquiry_seq START 1001;

CREATE TABLE IF NOT EXISTS order_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text NOT NULL UNIQUE DEFAULT ('ORD-' || nextval('order_enquiry_seq')),
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  vendor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  product_code text NOT NULL,
  product_name text NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  quantity int NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 20),
  size text NOT NULL DEFAULT '',
  kind text NOT NULL DEFAULT 'order' CHECK (kind IN ('order','enquiry')),
  source text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','shipped','delivered','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS order_enquiries_vendor_idx ON order_enquiries (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS order_enquiries_created_idx ON order_enquiries (created_at DESC);

ALTER TABLE order_enquiries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_enquiries FROM anon;
GRANT SELECT ON order_enquiries TO authenticated;
GRANT UPDATE (status) ON order_enquiries TO authenticated;

DROP POLICY IF EXISTS "Admin and owning vendor can read orders" ON order_enquiries;
CREATE POLICY "Admin and owning vendor can read orders" ON order_enquiries
FOR SELECT TO authenticated USING (public.is_admin() OR vendor_id = auth.uid());

DROP POLICY IF EXISTS "Admin and owning vendor can update order status" ON order_enquiries;
CREATE POLICY "Admin and owning vendor can update order status" ON order_enquiries
FOR UPDATE TO authenticated
USING (public.is_admin() OR vendor_id = auth.uid())
WITH CHECK (public.is_admin() OR vendor_id = auth.uid());

-- The only way to create an enquiry: price and vendor are read from the product,
-- never trusted from the browser.
CREATE OR REPLACE FUNCTION public.create_order_enquiry(
  p_slug text,
  p_quantity int DEFAULT 1,
  p_size text DEFAULT '',
  p_kind text DEFAULT 'order',
  p_source text DEFAULT ''
)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prod products%ROWTYPE;
  new_ref text;
BEGIN
  SELECT * INTO prod FROM products WHERE slug = p_slug AND (is_listed OR vendor_id IS NULL);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;
  INSERT INTO order_enquiries (product_id, vendor_id, product_code, product_name, unit_price, quantity, size, kind, source)
  VALUES (
    prod.id, prod.vendor_id, prod.code, prod.name, prod.price,
    LEAST(GREATEST(coalesce(p_quantity, 1), 1), 20),
    left(coalesce(p_size, ''), 20),
    CASE WHEN p_kind = 'enquiry' THEN 'enquiry' ELSE 'order' END,
    left(coalesce(p_source, ''), 120)
  )
  RETURNING ref INTO new_ref;
  RETURN new_ref;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_order_enquiry(text, int, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order_enquiry(text, int, text, text, text) TO anon, authenticated;

-- ---------- departments for the first launch ----------
-- Existing suit collections sit under a "Kashmiri Suits" parent; future departments
-- (shawls, pherans, saffron, dry fruits, crafts) are added from the admin the same way.
INSERT INTO categories (slug, name, description, image, sort_order, department, seo_title, seo_intro)
VALUES (
  'kashmiri-suits', 'Kashmiri Suits',
  'Hand-embroidered Kashmiri suits: aari, sozni, tilla and kashida work.',
  'https://images.pexels.com/photos/20382095/pexels-photo-20382095.jpeg?auto=compress&cs=tinysrgb&w=900',
  0, 'clothing',
  'Kashmiri Suits Online: Aari, Sozni & Tilla Embroidered Suits',
  'Shop authentic Kashmiri suits made by artisans in the valley, from everyday cotton sets with fine thread work to festive silk suits with tilla and sozni embroidery. Every piece is reviewed before it goes live and ships from Kashmir.'
)
ON CONFLICT (slug) DO NOTHING;

UPDATE categories SET parent_slug = 'kashmiri-suits'
WHERE slug IN ('premium-suits','cotton-collection','aari-work','festive-wear')
  AND parent_slug IS NULL;

COMMIT;

-- ===== 20261216100000_review_notes.sql =====
/*
# Listing review notes

Lets the owner send a listing back to a vendor with a reason ("photo is blurry",
"add the back view") instead of silently leaving it unlisted.

Listing status is derived, no enum needed:
  - is_listed = true                        → Live
  - is_listed = false, review_note = ''     → In review
  - is_listed = false, review_note <> ''    → Changes requested

Only the admin can write `review_note` / `reviewed_at`. A vendor edit keeps the old note
(the admin clears or replaces it on the next review).
*/

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS review_note text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;

CREATE OR REPLACE FUNCTION public.protect_review_note()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.review_note := '';
    NEW.reviewed_at := NULL;
  ELSE
    NEW.review_note := OLD.review_note;
    NEW.reviewed_at := OLD.reviewed_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_review_note_trigger ON products;
CREATE TRIGGER protect_review_note_trigger BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION public.protect_review_note();

COMMIT;


-- ============================================================
-- 20261216110000_food_variants_fssai.sql
-- ============================================================
/*
  Marketplace v2.2: non-clothing departments (saffron, dry fruits, dates…).

  - products.variants: pack sizes with their own price, e.g.
      [{"label":"1 g","price":650,"mrp":null,"available":true}, {"label":"2 g","price":1250}]
    When variants exist, products.price holds the lowest variant price ("from ₹650").
  - products.attributes (already jsonb) carries food details: Net weight, Shelf life,
    Ingredients, Storage, Grade. Shown as a details table on the product page.
  - profiles.fssai_number: food sellers must show their FSSAI licence number.
    The seller enters it; the owner checks it before approving food listings.
  - categories.department ('clothing' | 'food' | 'crafts') decides which fields the
    product form asks for.
  - create_order_enquiry now records the chosen pack's price.
*/

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS variants jsonb NOT NULL DEFAULT '[]'::jsonb;

DO $$ BEGIN
  ALTER TABLE products ADD CONSTRAINT products_variants_is_array CHECK (jsonb_typeof(variants) = 'array');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS fssai_number text NOT NULL DEFAULT '';
GRANT SELECT (fssai_number) ON profiles TO anon, authenticated;
GRANT UPDATE (fssai_number) ON profiles TO authenticated;

DO $$ BEGIN
  ALTER TABLE categories ADD CONSTRAINT categories_department_check
    CHECK (department IN ('clothing', 'food', 'crafts', 'home', 'beauty'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE OR REPLACE FUNCTION public.create_order_enquiry(
  p_slug text,
  p_quantity int DEFAULT 1,
  p_size text DEFAULT '',
  p_kind text DEFAULT 'order',
  p_source text DEFAULT ''
)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prod products%ROWTYPE;
  unit numeric(10,2);
  v jsonb;
  new_ref text;
BEGIN
  SELECT * INTO prod FROM products WHERE slug = p_slug AND (is_listed OR vendor_id IS NULL);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  unit := prod.price;
  IF coalesce(p_size, '') <> '' THEN
    SELECT elem INTO v FROM jsonb_array_elements(prod.variants) elem WHERE elem->>'label' = p_size LIMIT 1;
    IF v IS NOT NULL AND (v->>'price') ~ '^[0-9]+(\.[0-9]+)?$' THEN
      unit := (v->>'price')::numeric;
    END IF;
  END IF;

  INSERT INTO order_enquiries (product_id, vendor_id, product_code, product_name, unit_price, quantity, size, kind, source)
  VALUES (
    prod.id, prod.vendor_id, prod.code, prod.name, unit,
    LEAST(GREATEST(coalesce(p_quantity, 1), 1), 20),
    left(coalesce(p_size, ''), 20),
    CASE WHEN p_kind = 'enquiry' THEN 'enquiry' ELSE 'order' END,
    left(coalesce(p_source, ''), 120)
  )
  RETURNING ref INTO new_ref;
  RETURN new_ref;
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_order_enquiry(text, int, text, text, text) TO anon, authenticated;

-- A second department, ready for the first saffron / dry-fruit seller.
INSERT INTO categories (slug, name, description, image, sort_order, parent_slug, department, seo_title, seo_intro)
VALUES
  ('saffron-dry-fruits', 'Saffron & Dry Fruits', 'Pampore saffron, Kashmiri walnuts, mamra almonds and more, from verified sellers.', '', 20, NULL, 'food',
   'Kashmiri Saffron & Dry Fruits Online: Pampore Kesar, Walnuts, Almonds',
   'Buy Kashmiri saffron (kesar) from Pampore, paper-shell walnuts (akhrot), mamra almonds and dried apricots directly from verified Kashmiri sellers. Every food seller shows an FSSAI licence and every listing is reviewed before it goes live.'),
  ('kashmiri-saffron', 'Kashmiri Saffron', 'Mongra and lacha saffron from Pampore.', '', 21, 'saffron-dry-fruits', 'food',
   'Kashmiri Saffron (Kesar) Online: Pure Pampore Mongra Saffron', ''),
  ('dry-fruits', 'Dry Fruits', 'Walnuts, almonds, apricots and dates.', '', 22, 'saffron-dry-fruits', 'food',
   'Kashmiri Dry Fruits Online: Walnuts, Mamra Almonds, Apricots', ''),
  ('dates', 'Dates', 'Medjool, Ajwa, Safawi and Kimia dates, packed in Srinagar.', '', 23, 'saffron-dry-fruits', 'food',
   'Buy Dates Online: Medjool, Ajwa, Safawi & Kimia Dates (Khajoor)', '')
ON CONFLICT (slug) DO NOTHING;

COMMIT;


-- ============================================================
-- 20261216120000_vendor_suspend.sql
-- ============================================================
/*
  Owner can disable (suspend) a seller: every product of that seller disappears from
  the storefront, search, sitemap and order links at once, and comes back unchanged
  when the seller is enabled again. Nothing is deleted.

  - profiles.status gains 'suspended' (distinct from 'rejected' = never approved).
  - The public product policy now also requires the seller to be approved. The seller
    still sees their own products (and the admin sees everything) in the dashboard.
  - create_order_enquiry refuses products of a suspended seller.
  - admin_set_vendor_status accepts 'suspended'.
*/

BEGIN;

ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_status_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_status_check
  CHECK (status IN ('pending', 'approved', 'rejected', 'suspended'));

-- SECURITY DEFINER so the policy can check the seller without profiles RLS getting in the way.
CREATE OR REPLACE FUNCTION public.vendor_is_active(v uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT v IS NULL OR EXISTS (SELECT 1 FROM profiles WHERE id = v AND status = 'approved');
$$;
GRANT EXECUTE ON FUNCTION public.vendor_is_active(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "Public can view listed products" ON products;
CREATE POLICY "Public can view listed products"
ON products FOR SELECT
TO anon, authenticated
USING (
  public.is_admin()
  OR vendor_id = auth.uid()
  OR vendor_id IS NULL
  OR (is_listed = TRUE AND public.vendor_is_active(vendor_id))
);

CREATE OR REPLACE FUNCTION public.admin_set_vendor_status(vendor_id uuid, new_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the platform admin can change vendor status';
  END IF;
  IF new_status NOT IN ('pending', 'approved', 'rejected', 'suspended') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;
  UPDATE profiles SET status = new_status WHERE id = vendor_id AND role = 'vendor';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.admin_set_vendor_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_vendor_status(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_order_enquiry(
  p_slug text,
  p_quantity int DEFAULT 1,
  p_size text DEFAULT '',
  p_kind text DEFAULT 'order',
  p_source text DEFAULT ''
)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  prod products%ROWTYPE;
  unit numeric(10,2);
  v jsonb;
  new_ref text;
BEGIN
  SELECT * INTO prod FROM products
  WHERE slug = p_slug
    AND (vendor_id IS NULL OR (is_listed AND public.vendor_is_active(vendor_id)));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found';
  END IF;

  unit := prod.price;
  IF coalesce(p_size, '') <> '' THEN
    SELECT elem INTO v FROM jsonb_array_elements(prod.variants) elem WHERE elem->>'label' = p_size LIMIT 1;
    IF v IS NOT NULL AND (v->>'price') ~ '^[0-9]+(\.[0-9]+)?$' THEN
      unit := (v->>'price')::numeric;
    END IF;
  END IF;

  INSERT INTO order_enquiries (product_id, vendor_id, product_code, product_name, unit_price, quantity, size, kind, source)
  VALUES (
    prod.id, prod.vendor_id, prod.code, prod.name, unit,
    LEAST(GREATEST(coalesce(p_quantity, 1), 1), 20),
    left(coalesce(p_size, ''), 20),
    CASE WHEN p_kind = 'enquiry' THEN 'enquiry' ELSE 'order' END,
    left(coalesce(p_source, ''), 120)
  )
  RETURNING ref INTO new_ref;
  RETURN new_ref;
END;
$$;
GRANT EXECUTE ON FUNCTION public.create_order_enquiry(text, int, text, text, text) TO anon, authenticated;

COMMIT;


-- ============================================================
-- 20261217090000_protect_orders.sql
-- ============================================================
/*
  # Kashmirwale Protect: checkout orders held by the platform

  Why: in the buyer panel, 93 of 100 passed on trust (paying a stranger on WhatsApp,
  returns "agreed with the seller"). Protect orders are placed on the website, paid to
  Kashmirwale (online) or in cash on delivery, and the seller is paid only after the
  return window closes. One written policy for every seller.

  1. `protect_orders`: one row per seller per checkout, with the buyer's delivery
     details. Buyers never read this table directly.
  2. Prices are computed HERE from `products` (and pack sizes in `variants`), never
     taken from the browser.
  3. Who can do what:
     - anyone: `create_protect_order` (place an order), `get_protect_order` and
       `request_protect_return` with the order's secret token (the buyer's link)
     - the owning seller: read their orders, confirm, ship (with tracking), mark delivered, cancel before shipping
     - the owner (admin): everything, plus release the payout and refund
     - the server only (service role): `protect_mark_paid` after it has verified the
       payment with the payment gateway
*/

BEGIN;

CREATE SEQUENCE IF NOT EXISTS protect_order_seq START 5001;

CREATE TABLE IF NOT EXISTS protect_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text NOT NULL UNIQUE DEFAULT ('KW-' || nextval('protect_order_seq')),
  token text NOT NULL DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
  checkout_id uuid NOT NULL,
  vendor_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  seller_name text NOT NULL DEFAULT '',
  lines jsonb NOT NULL CHECK (jsonb_typeof(lines) = 'array'),
  items_total numeric(12,2) NOT NULL CHECK (items_total > 0),
  delivery_fee numeric(12,2) NOT NULL DEFAULT 0,
  total numeric(12,2) NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('cod', 'online')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'held', 'collected', 'released', 'refunded')),
  payment_id text,
  status text NOT NULL DEFAULT 'placed'
    CHECK (status IN ('placed', 'confirmed', 'shipped', 'delivered', 'return_requested', 'returned', 'cancelled')),
  buyer_name text NOT NULL,
  buyer_phone text NOT NULL,
  buyer_email text NOT NULL DEFAULT '',
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  pincode text NOT NULL,
  tracking text,
  return_reason text,
  delivered_at timestamptz,
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS protect_orders_vendor_idx ON protect_orders (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS protect_orders_created_idx ON protect_orders (created_at DESC);
CREATE INDEX IF NOT EXISTS protect_orders_checkout_idx ON protect_orders (checkout_id);

DROP TRIGGER IF EXISTS protect_orders_touch ON protect_orders;
CREATE TRIGGER protect_orders_touch BEFORE UPDATE ON protect_orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE protect_orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON protect_orders FROM anon, authenticated;
-- Signed-in owner and sellers read through RLS; every change goes through the functions below.
GRANT SELECT ON protect_orders TO authenticated;

DROP POLICY IF EXISTS "Owner and the order's seller can read protect orders" ON protect_orders;
CREATE POLICY "Owner and the order's seller can read protect orders" ON protect_orders
  FOR SELECT TO authenticated
  USING (public.is_admin() OR vendor_id = auth.uid());

-- ---------------------------------------------------------------- place an order

/*
  p_items: [{ "slug": "...", "option": "M" | "500 g" | "", "qty": 1 }, ...] for ONE seller.
  p_buyer: { name, phone, email, address, city, state, pincode }
  Returns { ref, token, total }.
*/
CREATE OR REPLACE FUNCTION public.create_protect_order(
  p_checkout uuid,
  p_items jsonb,
  p_payment text,
  p_buyer jsonb
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  item jsonb;
  prod products%ROWTYPE;
  v jsonb;
  unit numeric;
  qty int;
  opt text;
  seller uuid;
  first boolean := true;
  out_lines jsonb := '[]'::jsonb;
  items numeric := 0;
  fee numeric;
  shop text := 'Kashmirwale';
  rec protect_orders%ROWTYPE;
  pin text := trim(coalesce(p_buyer->>'pincode', ''));
  phone text := regexp_replace(coalesce(p_buyer->>'phone', ''), '\D', '', 'g');
BEGIN
  IF p_payment NOT IN ('cod', 'online') THEN RAISE EXCEPTION 'Choose a payment method'; END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 OR jsonb_array_length(p_items) > 30 THEN
    RAISE EXCEPTION 'Your order has no items';
  END IF;
  IF length(trim(coalesce(p_buyer->>'name', ''))) < 2 THEN RAISE EXCEPTION 'Enter your name'; END IF;
  IF phone !~ '^(91)?[6-9][0-9]{9}$' THEN RAISE EXCEPTION 'Enter a valid 10-digit mobile number'; END IF;
  IF pin !~ '^[1-9][0-9]{5}$' THEN RAISE EXCEPTION 'Enter a valid 6-digit PIN code'; END IF;
  IF length(trim(coalesce(p_buyer->>'address', ''))) < 8 THEN RAISE EXCEPTION 'Enter your full address'; END IF;

  FOR item IN SELECT * FROM jsonb_array_elements(p_items) LOOP
    SELECT * INTO prod FROM products
    WHERE slug = item->>'slug'
      AND available
      AND (vendor_id IS NULL OR (is_listed AND public.vendor_is_active(vendor_id)));
    IF NOT FOUND THEN RAISE EXCEPTION 'An item in your cart is no longer available'; END IF;

    IF first THEN
      seller := prod.vendor_id;
      first := false;
    ELSIF prod.vendor_id IS DISTINCT FROM seller THEN
      RAISE EXCEPTION 'One order can only contain items from one seller';
    END IF;

    opt := left(coalesce(item->>'option', ''), 20);
    unit := prod.price;
    IF opt <> '' THEN
      SELECT elem INTO v FROM jsonb_array_elements(prod.variants) elem WHERE elem->>'label' = opt LIMIT 1;
      IF v IS NOT NULL AND (v->>'price') ~ '^[0-9]+(\.[0-9]+)?$' THEN unit := (v->>'price')::numeric; END IF;
    END IF;
    qty := LEAST(GREATEST(coalesce((item->>'qty')::int, 1), 1), 20);
    items := items + unit * qty;
    out_lines := out_lines || jsonb_build_object(
      'slug', prod.slug, 'code', prod.code, 'name', prod.name, 'option', opt,
      'qty', qty, 'unit', unit, 'image', prod.image
    );
  END LOOP;

  -- Keep in step with lib/protect.ts: free delivery from 5,000, else 99; COD up to 15,000.
  fee := CASE WHEN items >= 5000 THEN 0 ELSE 99 END;
  IF p_payment = 'cod' AND items + fee > 15000 THEN
    RAISE EXCEPTION 'Cash on delivery is available up to ₹15,000. Please pay online.';
  END IF;

  IF seller IS NOT NULL THEN
    SELECT coalesce(nullif(shop_name, ''), 'Kashmirwale seller') INTO shop FROM profiles WHERE id = seller;
  END IF;

  INSERT INTO protect_orders (
    checkout_id, vendor_id, seller_name, lines, items_total, delivery_fee, total, payment_method,
    buyer_name, buyer_phone, buyer_email, address, city, state, pincode
  ) VALUES (
    p_checkout, seller, shop, out_lines, items, fee, items + fee, p_payment,
    left(trim(p_buyer->>'name'), 80), right(phone, 10), left(trim(coalesce(p_buyer->>'email', '')), 120),
    left(trim(p_buyer->>'address'), 300), left(trim(coalesce(p_buyer->>'city', '')), 60),
    left(trim(coalesce(p_buyer->>'state', '')), 60), pin
  ) RETURNING * INTO rec;

  RETURN jsonb_build_object('ref', rec.ref, 'token', rec.token, 'total', rec.total);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.create_protect_order(uuid, jsonb, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_protect_order(uuid, jsonb, text, jsonb) TO anon, authenticated;

-- ---------------------------------------------------------------- buyer: track and return

CREATE OR REPLACE FUNCTION public.get_protect_order(p_ref text, p_token text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'id', id, 'ref', ref, 'vendor_id', vendor_id, 'seller_name', seller_name, 'lines', lines,
    'items_total', items_total, 'delivery_fee', delivery_fee, 'total', total,
    'payment_method', payment_method, 'payment_status', payment_status, 'status', status,
    'tracking', tracking, 'return_reason', return_reason, 'created_at', created_at, 'delivered_at', delivered_at,
    'buyer', jsonb_build_object('name', buyer_name, 'phone', buyer_phone, 'email', buyer_email,
      'address', address, 'city', city, 'state', state, 'pincode', pincode)
  )
  FROM protect_orders WHERE ref = p_ref AND token = p_token;
$$;
REVOKE EXECUTE ON FUNCTION public.get_protect_order(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_protect_order(text, text) TO anon, authenticated;

/* p_kind: 'return' (within 7 days) or 'authenticity' (not hand work as listed, within 30 days). */
CREATE OR REPLACE FUNCTION public.request_protect_return(p_ref text, p_token text, p_kind text, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o protect_orders%ROWTYPE;
  days int := CASE WHEN p_kind = 'authenticity' THEN 30 ELSE 7 END;
BEGIN
  SELECT * INTO o FROM protect_orders WHERE ref = p_ref AND token = p_token FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.status <> 'delivered' OR o.delivered_at IS NULL THEN RAISE EXCEPTION 'Returns open once the order is delivered'; END IF;
  IF o.payment_status = 'released' THEN RAISE EXCEPTION 'The return window for this order has closed'; END IF;
  IF now() > o.delivered_at + make_interval(days => days) THEN RAISE EXCEPTION 'The return window for this order has closed'; END IF;
  UPDATE protect_orders
  SET status = 'return_requested',
      return_reason = left(CASE WHEN p_kind = 'authenticity' THEN 'Not genuine as listed: ' ELSE '' END || coalesce(p_reason, ''), 500)
  WHERE id = o.id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.request_protect_return(text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_protect_return(text, text, text, text) TO anon, authenticated;

-- ---------------------------------------------------------------- seller and owner: move an order

CREATE OR REPLACE FUNCTION public.protect_set_status(p_id uuid, p_status text, p_tracking text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o protect_orders%ROWTYPE;
  admin boolean := public.is_admin();
BEGIN
  SELECT * INTO o FROM protect_orders WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF NOT admin AND (o.vendor_id IS DISTINCT FROM auth.uid() OR NOT public.vendor_is_active(auth.uid())) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  -- Sellers move orders forward only; the owner may also handle returns.
  IF NOT admin AND NOT (
       (o.status = 'placed' AND p_status IN ('confirmed', 'cancelled'))
    OR (o.status = 'confirmed' AND p_status IN ('shipped', 'cancelled'))
    OR (o.status = 'shipped' AND p_status = 'delivered')
  ) THEN
    RAISE EXCEPTION 'This change is not allowed for a seller';
  END IF;
  IF NOT admin AND o.payment_method = 'online' AND o.payment_status = 'pending' THEN
    RAISE EXCEPTION 'Wait until the buyer has paid';
  END IF;
  IF p_status = 'shipped' AND coalesce(trim(p_tracking), coalesce(o.tracking, '')) = '' THEN
    RAISE EXCEPTION 'Add the courier and tracking number before marking shipped';
  END IF;

  UPDATE protect_orders SET
    status = p_status,
    tracking = coalesce(nullif(trim(p_tracking), ''), tracking),
    delivered_at = CASE WHEN p_status = 'delivered' THEN coalesce(delivered_at, now()) ELSE delivered_at END,
    -- Cash on delivery is collected by the seller's courier: the seller has the money, and owes Kashmirwale its commission.
    payment_status = CASE WHEN p_status = 'delivered' AND payment_method = 'cod' AND payment_status = 'pending' THEN 'collected' ELSE payment_status END
  WHERE id = p_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_set_status(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.protect_set_status(uuid, text, text) TO authenticated;

/*
  Owner only.
  Online ('held'): 'released' pays the seller after the return window; 'refunded' pays the buyer back.
  Cash on delivery ('collected', the seller has the cash): 'released' records that the seller paid
  Kashmirwale its commission after the return window; 'refunded' records that the buyer got their money back.
*/
CREATE OR REPLACE FUNCTION public.protect_set_payment(p_id uuid, p_payment text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o protect_orders%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only the owner can move money'; END IF;
  SELECT * INTO o FROM protect_orders WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.payment_status NOT IN ('held', 'collected') THEN RAISE EXCEPTION 'There is no open payment on this order'; END IF;
  IF p_payment = 'released' THEN
    IF o.status <> 'delivered' OR o.delivered_at IS NULL OR now() <= o.delivered_at + interval '7 days' THEN
      RAISE EXCEPTION 'Settle with the seller after the 7-day return window';
    END IF;
    UPDATE protect_orders SET payment_status = 'released', released_at = now() WHERE id = p_id;
  ELSIF p_payment = 'refunded' THEN
    UPDATE protect_orders SET payment_status = 'refunded',
      status = CASE WHEN status IN ('return_requested', 'delivered') THEN 'returned' ELSE 'cancelled' END
    WHERE id = p_id;
  ELSE
    RAISE EXCEPTION 'Unknown payment action';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_set_payment(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.protect_set_payment(uuid, text) TO authenticated;

/* Server only, after verifying the payment signature with the gateway. */
CREATE OR REPLACE FUNCTION public.protect_mark_paid(p_checkout uuid, p_payment_id text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE protect_orders SET payment_status = 'held', payment_id = left(p_payment_id, 80)
  WHERE checkout_id = p_checkout AND payment_method = 'online' AND payment_status = 'pending';
$$;
REVOKE EXECUTE ON FUNCTION public.protect_mark_paid(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.protect_mark_paid(uuid, text) TO service_role;

COMMIT;
