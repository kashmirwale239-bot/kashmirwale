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
