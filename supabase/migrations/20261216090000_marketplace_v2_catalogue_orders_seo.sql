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
