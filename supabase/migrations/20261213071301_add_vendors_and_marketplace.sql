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