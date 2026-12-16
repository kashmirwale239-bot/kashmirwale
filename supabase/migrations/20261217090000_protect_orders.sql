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
