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
