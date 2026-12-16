/*
  # Plain-English labels for the whole database

  Changes no data and no rules. It adds:
  1. A description on every table, column and function. Supabase shows these in the
     Table Editor, so anyone opening the database can understand what each thing is.
  2. Five read-only "owner views" with obvious names, for checking the business at a glance
     in the Table Editor. They follow the same security rules as the tables underneath
     (security_invoker), so a seller still sees only their own data and the public sees nothing.
*/

-- ============================== TABLES ==============================

COMMENT ON TABLE public.profiles IS
  'ACCOUNTS: one row per person who can log in to /admin. The first account is the OWNER (role = admin); everyone after that is a SELLER (role = vendor) who must be approved before their products go live.';
COMMENT ON COLUMN public.profiles.id IS 'Login ID (same as the user in Authentication > Users).';
COMMENT ON COLUMN public.profiles.email IS 'Login email.';
COMMENT ON COLUMN public.profiles.shop_name IS 'Shop name shown to buyers, e.g. "Valley Atelier".';
COMMENT ON COLUMN public.profiles.whatsapp_number IS 'Seller WhatsApp number with country code, digits only (e.g. 919876543210). Buyer questions and orders go here.';
COMMENT ON COLUMN public.profiles.role IS 'admin = platform owner. vendor = seller.';
COMMENT ON COLUMN public.profiles.status IS 'Seller approval: pending (waiting for owner), approved (can sell; products can go live), rejected (switched off; products hidden).';
COMMENT ON COLUMN public.profiles.created_at IS 'When the account was created.';
COMMENT ON COLUMN public.profiles.store_slug IS 'Web address of the seller''s shop page: /store/<store_slug>.';
COMMENT ON COLUMN public.profiles.store_tagline IS 'One-line description on the shop page.';
COMMENT ON COLUMN public.profiles.store_bio IS 'About the seller, shown on the shop page.';
COMMENT ON COLUMN public.profiles.location IS 'Where the seller is, e.g. "Srinagar".';
COMMENT ON COLUMN public.profiles.verified IS 'TRUE when the owner has checked the seller''s documents. Shows a verified tick to buyers.';
COMMENT ON COLUMN public.profiles.fssai_number IS 'Food licence number. Required before a seller can list food (saffron, dry fruits, dates).';

COMMENT ON TABLE public.categories IS
  'CATEGORIES: the shop''s sections (Suits, Saffron, Dry fruits...). Each has a page at /c/<slug>.';
COMMENT ON COLUMN public.categories.slug IS 'Web address of the category page: /c/<slug>.';
COMMENT ON COLUMN public.categories.name IS 'Name shown to buyers.';
COMMENT ON COLUMN public.categories.description IS 'Short description shown on the category page.';
COMMENT ON COLUMN public.categories.image IS 'Picture shown on the category tile.';
COMMENT ON COLUMN public.categories.sort_order IS 'Display order: lower numbers first.';
COMMENT ON COLUMN public.categories.parent_slug IS 'If this is a sub-category, the slug of its parent.';
COMMENT ON COLUMN public.categories.department IS 'clothing or food. Decides sizes vs pack sizes, and which return rules apply.';
COMMENT ON COLUMN public.categories.seo_title IS 'Title shown in Google results for this category.';
COMMENT ON COLUMN public.categories.seo_intro IS 'Intro text on the category page, written for Google.';

COMMENT ON TABLE public.products IS
  'PRODUCTS: everything sellers list. A product is LIVE when is_listed = TRUE and its seller is approved. New and edited products wait for the owner''s review (is_listed = FALSE).';
COMMENT ON COLUMN public.products.slug IS 'Web address of the product page: /p/<slug>.';
COMMENT ON COLUMN public.products.code IS 'Short product code (e.g. KS-101) used in orders and WhatsApp messages.';
COMMENT ON COLUMN public.products.name IS 'Product title shown to buyers.';
COMMENT ON COLUMN public.products.price IS 'Selling price in rupees (the lowest pack price when the product has packs).';
COMMENT ON COLUMN public.products.mrp IS 'Original price before discount, in rupees. Shown struck through. Empty = no discount.';
COMMENT ON COLUMN public.products.category IS 'Category slug this product belongs to (see categories.slug).';
COMMENT ON COLUMN public.products.description IS 'Full description written by the seller.';
COMMENT ON COLUMN public.products.fabric IS 'Clothing: fabric, e.g. cotton silk, pashmina.';
COMMENT ON COLUMN public.products.work IS 'Clothing: embroidery details as written by the seller.';
COMMENT ON COLUMN public.products.pieces IS 'Clothing: what is included, e.g. 3-piece (kameez, salwar, dupatta).';
COMMENT ON COLUMN public.products.image IS 'Main photo (the first of images).';
COMMENT ON COLUMN public.products.images IS 'All photos, in display order.';
COMMENT ON COLUMN public.products.available IS 'TRUE = in stock. FALSE = sold out (page stays visible, Buy is disabled).';
COMMENT ON COLUMN public.products.featured IS 'TRUE = shown on the home page.';
COMMENT ON COLUMN public.products.vendor_id IS 'The seller who owns this product (profiles.id).';
COMMENT ON COLUMN public.products.is_listed IS 'Owner approval. TRUE = live on the site. FALSE = waiting for review, or sent back to the seller (see review_note).';
COMMENT ON COLUMN public.products.review_note IS 'Owner''s note to the seller when changes are needed. Empty while waiting for review or when live.';
COMMENT ON COLUMN public.products.reviewed_at IS 'When the owner last reviewed this product.';
COMMENT ON COLUMN public.products.sizes IS 'Clothing: available sizes, comma separated (S, M, L...).';
COMMENT ON COLUMN public.products.variants IS 'Food: pack sizes with their own prices, e.g. 250 g ₹499, 1 kg ₹1,699.';
COMMENT ON COLUMN public.products.colour IS 'Main colour, used for filters.';
COMMENT ON COLUMN public.products.craft IS 'Embroidery craft (aari, sozni, tilla, kashida), used for filters and craft pages.';
COMMENT ON COLUMN public.products.tags IS 'Extra search words.';
COMMENT ON COLUMN public.products.attributes IS 'Other details as label/value pairs (grade, harvest year, shelf life...).';
COMMENT ON COLUMN public.products.origin IS 'Where it is made or grown, e.g. Pampore.';
COMMENT ON COLUMN public.products.handmade IS 'TRUE = sold as hand-made. KashmirWale Protect refunds the buyer if this turns out to be false.';
COMMENT ON COLUMN public.products.gi_certified IS 'TRUE = carries a GI (Geographical Indication) certificate. Only the owner can set this.';
COMMENT ON COLUMN public.products.seo_title IS 'Title shown in Google results.';
COMMENT ON COLUMN public.products.seo_description IS 'Description shown in Google results.';
COMMENT ON COLUMN public.products.created_at IS 'When the product was first added.';
COMMENT ON COLUMN public.products.updated_at IS 'When the product was last changed.';

COMMENT ON TABLE public.protect_orders IS
  'ORDERS: every order placed through checkout on the website (one row per seller in a checkout). Covered by KashmirWale Protect. Follow status for delivery and payment_status for money.';
COMMENT ON COLUMN public.protect_orders.ref IS 'Order number shown to buyer and seller, e.g. KW-5001.';
COMMENT ON COLUMN public.protect_orders.token IS 'Secret part of the buyer''s private order link (/orders/<ref>?t=<token>). Never share.';
COMMENT ON COLUMN public.protect_orders.checkout_id IS 'Groups orders paid together in one checkout (a cart with two sellers makes two orders with the same checkout_id).';
COMMENT ON COLUMN public.protect_orders.vendor_id IS 'Seller of this order (profiles.id).';
COMMENT ON COLUMN public.protect_orders.seller_name IS 'Seller''s shop name at the time of the order.';
COMMENT ON COLUMN public.protect_orders.lines IS 'Items ordered: product, code, size or pack, quantity and price each.';
COMMENT ON COLUMN public.protect_orders.items_total IS 'Price of the items, in rupees.';
COMMENT ON COLUMN public.protect_orders.delivery_fee IS 'Delivery charge, in rupees (0 when free).';
COMMENT ON COLUMN public.protect_orders.total IS 'What the buyer pays: items_total + delivery_fee.';
COMMENT ON COLUMN public.protect_orders.payment_method IS 'cod = cash on delivery (seller''s courier collects it). online = paid to KashmirWale by UPI/card.';
COMMENT ON COLUMN public.protect_orders.payment_status IS 'pending = not paid yet. held = paid online, KashmirWale holds it until the return window closes. collected = cash on delivery, the seller has the cash and owes commission. released = settled with the seller. refunded = buyer got their money back.';
COMMENT ON COLUMN public.protect_orders.payment_id IS 'Payment gateway reference for online payments.';
COMMENT ON COLUMN public.protect_orders.status IS 'placed → confirmed → shipped → delivered. Or return_requested → returned, or cancelled.';
COMMENT ON COLUMN public.protect_orders.buyer_name IS 'Buyer''s name.';
COMMENT ON COLUMN public.protect_orders.buyer_phone IS 'Buyer''s mobile number (10 digits).';
COMMENT ON COLUMN public.protect_orders.buyer_email IS 'Buyer''s email, if given.';
COMMENT ON COLUMN public.protect_orders.address IS 'Delivery address (house, street, area).';
COMMENT ON COLUMN public.protect_orders.city IS 'Delivery city.';
COMMENT ON COLUMN public.protect_orders.state IS 'Delivery state.';
COMMENT ON COLUMN public.protect_orders.pincode IS 'Delivery PIN code.';
COMMENT ON COLUMN public.protect_orders.tracking IS 'Courier name and tracking number. Required before marking shipped.';
COMMENT ON COLUMN public.protect_orders.return_reason IS 'Why the buyer asked for a return.';
COMMENT ON COLUMN public.protect_orders.delivered_at IS 'When it was delivered. The 7-day return window starts here.';
COMMENT ON COLUMN public.protect_orders.released_at IS 'When money was settled with the seller.';
COMMENT ON COLUMN public.protect_orders.created_at IS 'When the order was placed.';
COMMENT ON COLUMN public.protect_orders.updated_at IS 'When the order last changed.';

COMMENT ON TABLE public.order_enquiries IS
  'WHATSAPP TAPS: a log of every "Order on WhatsApp" or "Ask a question" tap, for counting interest. Not a real order: the conversation continues on WhatsApp.';
COMMENT ON COLUMN public.order_enquiries.ref IS 'Reference shown in the WhatsApp message.';
COMMENT ON COLUMN public.order_enquiries.kind IS 'order = buyer tapped to order. enquiry = buyer asked a question.';
COMMENT ON COLUMN public.order_enquiries.source IS 'Which button or page it came from.';
COMMENT ON COLUMN public.order_enquiries.status IS 'Seller''s own tracking: new, confirmed, shipped, delivered, cancelled.';

-- ============================== FUNCTIONS ==============================

COMMENT ON FUNCTION public.handle_new_user() IS 'Runs on every sign-up: creates the account row. First account becomes the owner; later ones become pending sellers.';
COMMENT ON FUNCTION public.is_admin() IS 'TRUE if the logged-in person is the owner.';
COMMENT ON FUNCTION public.is_approved_vendor() IS 'TRUE if the logged-in person is an approved seller.';
COMMENT ON FUNCTION public.admin_set_vendor_status(uuid, text) IS 'Owner only: approve, reject or switch off a seller.';
COMMENT ON FUNCTION public.admin_set_vendor_verified(uuid, boolean) IS 'Owner only: give or remove a seller''s verified tick.';
COMMENT ON FUNCTION public.create_protect_order(uuid, jsonb, text, jsonb) IS 'Checkout: creates an order. Prices are taken from the products table, never from the buyer''s browser.';
COMMENT ON FUNCTION public.get_protect_order(text, text) IS 'Buyer''s order page: returns one order if the order number and secret token match.';
COMMENT ON FUNCTION public.request_protect_return(text, text, text, text) IS 'Buyer asks for a return (within 7 days, or 30 days if not genuine as listed).';
COMMENT ON FUNCTION public.protect_set_status(uuid, text, text) IS 'Seller or owner moves an order forward: confirm, ship (tracking required), deliver, cancel.';
COMMENT ON FUNCTION public.protect_set_payment(uuid, text) IS 'Owner only: record a payout/commission settled with the seller, or a refund to the buyer.';
COMMENT ON FUNCTION public.protect_mark_paid(uuid, text) IS 'Website server only: marks an online payment as received after the gateway confirms it.';
COMMENT ON FUNCTION public.create_order_enquiry(text, integer, text, text, text) IS 'Logs a WhatsApp order/question tap.';

-- ============================== OWNER VIEWS ==============================
-- Read-only shortcuts with obvious names. security_invoker = the reader's own access rules apply.

CREATE OR REPLACE VIEW public.owner_sellers_waiting_for_approval WITH (security_invoker = true) AS
SELECT shop_name, email, whatsapp_number, location, created_at AS signed_up_at
FROM public.profiles
WHERE role = 'vendor' AND status = 'pending'
ORDER BY created_at;
COMMENT ON VIEW public.owner_sellers_waiting_for_approval IS 'Sellers who signed up and are waiting for the owner to approve them. Approve in /admin > Sellers.';

CREATE OR REPLACE VIEW public.owner_products_waiting_for_review WITH (security_invoker = true) AS
SELECT p.code, p.name, p.price, p.category, s.shop_name AS seller, p.updated_at AS last_changed
FROM public.products p
LEFT JOIN public.profiles s ON s.id = p.vendor_id
WHERE p.is_listed = false AND p.review_note = ''
ORDER BY p.updated_at;
COMMENT ON VIEW public.owner_products_waiting_for_review IS 'Products waiting for the owner''s review before going live. Review in /admin > Review.';

CREATE OR REPLACE VIEW public.owner_orders_needing_action WITH (security_invoker = true) AS
SELECT ref, seller_name, status, payment_method, payment_status, total, buyer_name, city, created_at AS placed_at
FROM public.protect_orders
WHERE status IN ('placed', 'confirmed', 'return_requested')
   OR (status = 'shipped' AND created_at < now() - interval '10 days')
ORDER BY created_at;
COMMENT ON VIEW public.owner_orders_needing_action IS 'Orders to confirm or ship, returns to handle, and shipments that look stuck (shipped more than 10 days ago).';

CREATE OR REPLACE VIEW public.owner_money_to_settle WITH (security_invoker = true) AS
SELECT ref, seller_name, payment_method, total,
  round((items_total * 0.10))::numeric AS commission,
  CASE WHEN payment_method = 'online' THEN 'Pay seller ' || (total - round(items_total * 0.10))::text
       ELSE 'Collect commission ' || round(items_total * 0.10)::text END AS what_to_do,
  delivered_at
FROM public.protect_orders
WHERE status = 'delivered'
  AND payment_status IN ('held', 'collected')
  AND delivered_at < now() - interval '7 days'
ORDER BY delivered_at;
COMMENT ON VIEW public.owner_money_to_settle IS 'Delivered orders whose 7-day return window has closed: pay the seller (online) or collect commission (cash on delivery). Commission shown at 10%.';

CREATE OR REPLACE VIEW public.owner_sales_by_day WITH (security_invoker = true) AS
SELECT (created_at AT TIME ZONE 'Asia/Kolkata')::date AS day,
  count(*) AS orders,
  sum(total) FILTER (WHERE status <> 'cancelled') AS sales_rupees,
  count(*) FILTER (WHERE payment_method = 'cod') AS cash_on_delivery_orders
FROM public.protect_orders
GROUP BY 1
ORDER BY 1 DESC;
COMMENT ON VIEW public.owner_sales_by_day IS 'Orders and sales per day (India time), newest first.';

REVOKE ALL ON public.owner_sellers_waiting_for_approval, public.owner_products_waiting_for_review,
  public.owner_orders_needing_action, public.owner_money_to_settle, public.owner_sales_by_day FROM anon;
