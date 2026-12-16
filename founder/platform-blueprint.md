# Kashmiri Marketplace: Platform Blueprint (India-first, WhatsApp-led)

*Prepared 16 Dec 2026, based on the current codebase (`D:\kashmiri-ecommerce`) and a live localhost audit.*

> **Founder-plan verdict: INCOMPLETE.** The founder pack has no numbers yet: no unit economics, no buyer panel, no competitor map. That means nobody can say yet whether this is profitable. This document covers the **product and operations blueprint**: how the platform should work. The business case still has to be built (see section 11). It is not financial, legal or tax advice. Confirm GST, e-commerce rules and GI labelling with a CA or lawyer.

---

## 1. The idea in two sentences

An India-focused **vertical marketplace for authentic Kashmiri products** (suits, pherans, pashmina, sozni/aari/kani work, later dry fruits, saffron and papier-mâché). Verified Kashmiri vendors list items, an admin approves each one, and buyers discover products on a fast, SEO-strong site, then order through **WhatsApp**, the channel Indian buyers already trust.

**Positioning: don't be Flipkart. Be the place Flipkart can't be.** Flipkart wins on breadth, price and logistics. You win on **authenticity** (verified artisans, GI-tag proof), **curation** (every listing reviewed by a person) and a **human conversation** (WhatsApp). Borrow Flipkart's *systems* (seller onboarding, listing QC, catalogue structure, search), not its *catalogue*.

---

## 2. Where you are today (from the code)

| Area | Status | Notes |
|---|---|---|
| Storefront (home, shop, collections, product, legal pages) | ✅ Built | Next.js App Router, luxury design |
| Vendor registration → admin approves vendor | ✅ Built | `profiles.status`: pending/approved/rejected |
| Vendor uploads → admin lists product | ✅ Built | `products.is_listed` boolean, admin-only toggle, enforced by trigger |
| Per-vendor WhatsApp order routing | ✅ Built | `wa.me` link to the vendor's number, pre-filled |
| Image upload | ⚠️ Basic | Only checks type and size (5 MB). **One image per product.** The paste-a-URL field skips all validation |
| SEO | ⚠️ Basic | Metadata, OG, sitemap, robots. **No JSON-LD, no canonical; sitemap uses `created_at`** |
| Moderation | ⚠️ Binary | Listed or not. No rejection reason, no queue, no history. **Editing a live product unlists it** |
| Orders | ❌ None | Nothing is recorded before the WhatsApp redirect. **You cannot measure sales or charge commission** |
| Payments / shipping / returns | ❌ None | |
| Vendor KYC (PAN/GSTIN/bank) | ❌ None | Email + shop name + WhatsApp only |
| Reviews | ❌ Fake placeholders | Testimonials are hard-coded (see risk in §9) |

**Localhost finding:** `/shop` shows **"Showing 0 of 0 designs"**. The connected Supabase project returns no products, so the seed migrations weren't applied there, or `.env` points to an empty project. Home sections below the hero render as blank space on mobile. The dev server also logged `EPERM` on `.next/trace`, which probably means another `next dev` is still running on port 3000.

---

## 3. How the marketplace should work end to end

```
VENDOR                      PLATFORM (auto)                 ADMIN                    BUYER
Register ─► KYC docs ─────► GSTIN/PAN format check ───────► Approve vendor
Create listing (draft) ───► Image checks + title score ───► Review queue ──┐
                            (quality score 0–100)           Approve ──────┼─► LIVE (indexed, in sitemap)
                                                            Changes req. ─┘   (reason sent to vendor on WhatsApp)
Edit a live listing ──────► New REVISION, old stays live ─► Approve rev. ──► Revision replaces live copy
                                                                             Buyer taps "Order on WhatsApp"
                            Order row created (ORD-xxxx) ◄─────────────────── (logged BEFORE redirect)
Vendor confirms / ships ──► Status updates via WhatsApp templates ─────────► Buyer gets tracking
```

### 3.1 Listing lifecycle (replace the `is_listed` boolean)

`draft → submitted → in_review → live` plus `changes_requested` (with reason), `rejected` (with reason), `paused` (vendor) and `blocked` (admin).

- **Keep the live copy while an edit is reviewed.** Flipkart and Amazon do this. Today an edit unlists the product, so it drops out of Google and loses its ranking. Store edits in a `product_revisions` table and swap on approval. Price and stock changes within limits (for example a ±20% price change) can auto-approve.
- **Rejection reasons come from a fixed list** ("image blurry", "watermark/other brand", "title doesn't match product", "wrong category", "price unrealistic", "GI claim without certificate") plus a free note. Vendors learn the rules faster from consistent reasons.
- **Audit log**: who approved what, and when (`moderation_events` table).
- **Review SLA**: within 24 hours. Show "Avg review time: X h" in Vendor Studio.
- **Fast lane**: listings that pass all automatic checks with a score of 85 or more, from vendors with 20+ clean approvals, go to a one-click queue. Spot-check about 10%.

### 3.2 Vendor onboarding (light KYC, India)

Required: legal or shop name, WhatsApp number (verify by OTP), PAN, bank account (penny-drop verification through your payment gateway when payments launch), pickup address with PIN code. GSTIN is required if they're registered. Optional and badge-earning: **GI authorisation** (Kashmir Pashmina, Sozani craft, Kani shawl, Kashmir saffron), artisan card, workshop photos or video.

Vendor tiers: **New** (everything reviewed) → **Trusted** (fast lane) → **Verified Artisan** (badge on listings, more visibility).

---

## 4. Image validation (two layers)

**Layer 1: in the browser, instant feedback** (extends `components/admin/image-upload.tsx`)

| Check | Rule |
|---|---|
| Format | JPEG / PNG / WebP / HEIC (convert HEIC). Reject GIF and SVG |
| Size | ≤ 10 MB in (compressed server-side) |
| Resolution | **Long side ≥ 1200 px** (block below that); recommend 1600–2000 px so zoom works |
| Aspect ratio | Apparel **3:4 portrait** (for example 1500×2000). Offer an in-browser crop tool rather than rejecting |
| Count | **At least 3, up to 8**: front (main), back, close-up of the embroidery/work, dupatta/full set. Pashmina needs a texture close-up |
| Main image | Product only, no collage, no text banner, no price stickers |
| Remove URL paste for vendors | It bypasses every check. Keep it admin-only |

**Layer 2: on the server, after upload** (Supabase Edge Function or storage webhook)

1. **Strip EXIF**, including **GPS location**. Vendors photographing at home are otherwise leaking their address.
2. **Re-encode** to WebP/AVIF in 3 sizes (400/800/1600). Next `<Image>` then serves fast pages.
3. **Blur check** (Laplacian variance below a threshold → flag "looks blurry").
4. **Exposure check** (too dark or blown out → flag).
5. **Duplicate and stolen-photo detection**: a perceptual hash (pHash) compared against all platform images. The same photo from 2 vendors, or a known brand catalogue photo, goes to manual review. This matters most for trust, because copied Pakistani and Lucknowi catalogue photos are common in this category.
6. **Text and watermark detection** (OCR): phone numbers or other shop names in the image → reject. This also stops vendors routing buyers off-platform.
7. **Safety moderation** (cloud vision API) for inappropriate content.

Each result feeds the **listing quality score** the admin sees beside the review button.

---

## 5. Titles and listing content

**Build titles from structured fields** (as Flipkart does) instead of letting vendors type free text. Vendors pick attributes, the system writes the title, and the vendor can edit it within the rules.

**Formula (apparel):**
`[Craft/Work] + [Fabric] + [Product type] + [Colour] + [Key detail] + [Set / stitching]`

Examples:
- `Aari Embroidered Pure Cotton Kashmiri Suit, Maroon, Unstitched 3-Piece with Dupatta`
- `Hand Sozni Pashmina Shawl, Ivory, GI-Certified, 40×80 in`
- `Tilla Work Woollen Pheran, Bottle Green, Free Size, Winter Wear`

**Rules (enforced by the validator):**
- 50–110 characters. The SEO `<title>` is cut to about 60 characters plus `| ShopName`, so put the important words first.
- No ALL CAPS, emojis, `!!!`, or "best / cheapest / 100% original / sale" (claims go in badges, not titles).
- No other brands or designers ("Sana Safinaz style") because of trademark risk.
- **"Pashmina" and "GI" only with a certificate on file.** Otherwise use "Pashmina-blend" or "fine wool". This protects buyers and keeps you legally safe.
- Colour must be one of a fixed list (a filterable facet).

**Required structured attributes** (these drive filters, SEO and the title): category, craft (aari, sozni, tilla, kani, crewel, chain-stitch), fabric (cotton, cotton-silk, georgette, chiffon, wool, pashmina, velvet), colour, set contents, stitched/unstitched, sizes, care instructions, **country of origin** (required by Indian e-commerce rules), handmade vs machine-made, production time if made to order.

**Description template:** craft story (2 lines), fabric and feel, what's in the set, measurements, care, delivery time. An AI "improve my description" button helps vendors who write little English. Also support Hindi and Urdu input for vendors.

---

## 6. SEO plan

**Technical (fix in code)**
1. **JSON-LD `Product`** on each product page: name, images[], description, sku (code), brand/seller, `offers` (price, `priceCurrency: INR`, availability InStock/OutOfStock, `url`). Add `BreadcrumbList` on product and collection pages, and `Organization` + `WebSite` (with SearchAction) on home.
2. **Canonical URLs** on every page, and canonicalise filter and sort variants of `/shop?…` to the clean URL.
3. **Sitemap**: use `updated_at` (add the column) and include only live products. Split it into product, collection and vendor sitemaps once you pass a few thousand URLs.
4. **Out of stock**: keep the page live (marked OutOfStock) with "similar designs". Don't 404 it, or it loses its ranking.
5. **Rejected or blocked listings**: 410 Gone.
6. **Image SEO**: descriptive filenames (`aari-cotton-suit-maroon-front.webp`) and auto alt text from the attributes.
7. **Core Web Vitals**: the hero is a large photo. Use `priority` and AVIF, and keep LCP under 2.5 s on 4G. Most Indian traffic is mid-range Android.

**Content and structure (where traffic comes from)**
- **Landing pages per search intent**, each with a curated grid and around 300 words: *Kashmiri suits online*, *aari work suits*, *Kashmiri pheran for women*, *pashmina shawl GI certified*, *sozni embroidery shawl*, *Kashmiri suits for winter*, *Eid / wedding Kashmiri suits*.
- **Attribute pages**: `/c/suits/fabric/cotton`, `/c/suits/craft/aari`. Index only the combinations with 6+ products.
- **Vendor storefront pages** (`/store/[vendor]`) with the artisan's story. These are unique content, and vendors share them, which earns links.
- **Guides**: "How to identify real pashmina", "Aari vs sozni embroidery", "GI tag explained". Authentic-Kashmir searches come from people researching, so guides that answer them build authority.
- **Google Business Profile** for the Srinagar base, and **Google Merchant Center free listings**. Merchant Center normally expects a purchasable landing page, so WhatsApp-only ordering may be limited until on-site checkout exists. Check their current policy.

---

## 7. WhatsApp strategy (phased)

| Phase | What | Why |
|---|---|---|
| **Now** | Click-to-chat (`wa.me`), but **log an order row first** (product, vendor, buyer session, UTM) and add an order ID to the message (`Order ref: ORD-1042`) | Gives you GMV, conversion rates and commission tracking. It's also what stops vendors from cutting you out |
| **Phase 2** | **WhatsApp Business Platform (Cloud API)** on a **platform-owned number**: catalogue sync, utility templates (order confirmed / shipped / delivered), abandoned-enquiry follow-up, shared inbox where vendors reply through your dashboard | You own the customer relationship. Per-vendor numbers leak buyers off-platform |
| **Phase 3** | Payments inside WhatsApp / UPI payment links (Razorpay/Cashfree) with **split settlement** (Route/Easy Split) that pays vendors after deducting commission | Turns chats into tracked, paid orders |

**The routing decision:** routing to each vendor's own number (today) is simple, but you lose control and can't enforce quality. **Recommendation:** move to one platform number. Keep vendor routing only during the soft launch, while order logging is added.

Meta charges per template message, and the rates for India change. Check the current rate card. Service replies inside the 24-hour window are free.

---

## 8. UI/UX audit (localhost, desktop and mobile)

**What's good:** a strong luxury identity (serif + gold), a clear hero, a persistent WhatsApp FAB, clean filters on `/shop` (sort / collection / size / price chips), and a simple vendor sign-in.

**What to change (a marketplace PM's view):**

1. **Mobile hero takes the whole first screen and shows no product.** Indian mobile shoppers expect products in the first scroll. Shrink the hero to about 55% of the viewport height, then show a horizontal "Shop by craft" chip row, then products.
2. **No search in the header.** Search is the #1 entry point on Flipkart and Myntra. Add a sticky search bar on mobile with suggestions (craft, fabric, product code).
3. **Blank space when sections are empty** (seen on mobile). Hide empty sections, or show skeletons and "New arrivals coming soon", never white space.
4. **The empty shop state** needs a fallback: "Notify me on WhatsApp" opt-in plus the best-sellers from other categories.
5. **No wishlist / "Save".** It's the main remarketing hook. Add a heart without login (stored locally) and offer "Send my wishlist to WhatsApp".
6. **Product page gaps**: one image (needs a swipeable gallery with zoom), no size chart, no delivery estimate by PIN code, no seller card ("Sold by ___ · Srinagar · Verified Artisan · Replies in ~1 h"), no returns summary next to the CTA. These are the trust signals that make a ₹5,000+ purchase happen.
7. **Trust strip** under the hero: "Verified Kashmiri artisans · GI-certified pashmina · Confirmed personally on WhatsApp · Easy returns". Only state what is true.
8. **Filters on mobile**: the current chip rows take about 4 lines on a phone. Use a bottom-sheet "Filter (3)" plus "Sort" bar, as Myntra does.
9. **Vendor Studio UX**: a listing checklist with a progress bar ("Add 2 more photos to reach 85% quality"), rejection reasons shown inline, an image-guide overlay with phone-photography tips, and a Hindi/Urdu toggle.
10. **Admin review screen**: a split view with images and auto-check flags on the left, attributes and title score on the right, and keyboard shortcuts (A approve, R reject + reason, J/K next/previous) so one person can review 200+ listings a day.
11. **Accessibility**: check contrast on gold-on-ivory text (the announcement bar and small gold labels look borderline), make tap targets at least 44 px, and give the WhatsApp FAB an aria-label.

---

## 9. Compliance and trust (India)

- **Consumer Protection (E-Commerce) Rules, 2020**: a marketplace must show seller name, address and contact, a grievance officer with contact details, return/refund/exchange terms, price breakdown and **country of origin**. Add these to the product page and footer.
- **Fake reviews**: the hard-coded testimonials ("A customer from Delhi…") have to go before launch. BIS standard IS 19000:2022 and CCPA guidance treat unverified reviews as misleading. Replace them with real reviews from verified orders only.
- **GST**: marketplace operators that collect payment have TCS duties, and seller registration rules apply when they sell through an e-commerce operator. While orders are WhatsApp-to-vendor with no platform payment, your position is different. **Get a CA opinion before Phase 3.**
- **GI claims**: only certified products may use "GI Pashmina" etc. Store the certificate on the listing.
- **Privacy**: DPDP Act 2023. Buyer phone numbers from WhatsApp are personal data, so publish a privacy notice and keep the data minimal. Strip image GPS (see §4).

---

## 10. Data model additions

```
profiles        + pan, gstin, kyc_status, tier, gi_certs[], pickup_pincode, avg_response_mins
products        + status (enum), updated_at, attributes jsonb, colour, craft, fabric,
                  stitched, origin, quality_score, seo_title, seo_description
product_images  (product_id, url, position, width, height, phash, blur_score, flags[])
product_revisions (product_id, payload jsonb, status, submitted_at, reviewed_by, reason)
moderation_events (entity, entity_id, action, reason_code, note, actor, at)
orders          (ref, product_id, vendor_id, qty, size, price, channel, utm, status, created_at)
reviews         (order_id, rating, text, photos[], verified)
```

---

## 11. Roadmap

| Weeks | Deliverable |
|---|---|
| **0–1** | Fix the empty catalogue (apply seed / correct env), remove the fake testimonials, add JSON-LD + canonicals + `updated_at` sitemap, **log orders before the WhatsApp redirect** |
| **2–3** | Multi-image upload + browser checks + crop; structured attributes + title generator; status enum + rejection reasons + revisions |
| **4–5** | Server image pipeline (EXIF strip, WebP, blur, pHash, OCR); admin review console; vendor KYC fields |
| **6–8** | Mobile UX pass (search, compact hero, filter sheet, gallery, seller card, PIN delivery estimate); intent landing pages + 5 guides |
| **9–12** | WhatsApp Cloud API on the platform number + templates; Razorpay/Cashfree split payments; Shiprocket; verified reviews |

**The business work running alongside, before spending on Phase 2:** run the founder pack in this order: `/founder-board` (is the idea worth funding?) → `/founder-competitors` (Etsy-style craft sites, Kashmir-specific D2C brands, Flipkart/Amazon/Myntra sellers, Instagram boutiques) → `/founder-consumer` (would buyers order through WhatsApp from a marketplace?) → `/founder-pricing` (commission %) → `/founder-cfo` (does commission × GMV cover review staff, WhatsApp fees and marketing?). Then `/founder-plan` produces the real verdict.

---

## 12. The one thing to do this week

**Log every WhatsApp order click as an `orders` row with a reference ID before redirecting.** Without it you have no sales data, no commission, and no proof for investors that the model works. Everything else in this document depends on that number.
