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
