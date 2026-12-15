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
