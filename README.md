# Kashmiri marketplace

> **Marketplace v2 (Dec 2026).** Mobile-first storefront rebuilt as a multi-vendor marketplace:
> app-style bottom navigation, search with suggestions, wishlist (no login), filter and sort bottom
> sheets, swipeable product gallery, seller storefronts (`/store/[slug]`), buying guides
> (`/guides`), JSON-LD structured data, canonicals and a full sitemap, and order logging through
> `/o/[slug]` before every WhatsApp hand-off.
>
> **URLs:** product `/p/[slug]`, category `/c/[slug]`, all categories `/categories`, search
> `/shop?q=`. Old `/product/*` and `/collections/*` links redirect permanently.
>
> **Before going live:**
> 1. Apply **every** file in `supabase/migrations/` in order in the Supabase SQL editor (the
>    configured project currently has no tables; in development the site shows a demo catalogue
>    and a yellow banner until you do). The newest migration adds the category tree, product
>    gallery/facets, seller storefronts and the `order_enquiries` table.
> 2. Set `NEXT_PUBLIC_SITE_URL` (canonicals, sitemap and WhatsApp links use it),
>    `NEXT_PUBLIC_WHATSAPP_NUMBER`, and optionally `NEXT_PUBLIC_SITE_NAME`,
>    `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_INSTAGRAM_URL`.
> 3. Submit `/sitemap.xml` in Google Search Console.
>
> The full product, SEO and operations plan is in `founder/platform-blueprint.md`.


A premium online boutique for Kashmiri women's suits. The storefront is built to convert visitors into WhatsApp orders — there is no cart or checkout; every "Order on WhatsApp" button opens a pre-filled chat with the product code, name, price, link and quantity.

## Features

- **Home** — cinematic hero, curated collections, best sellers, new arrivals, brand story, testimonials, WhatsApp call-to-action.
- **Shop** — search by product code or name, category filters, sorting, stock status, visible prices.
- **Product pages** — large image, product details, availability, quantity, related designs, share (native share with copy-link fallback), and a sticky WhatsApp order bar on mobile.
- **Collections** — premium suits, cotton collection, aari work, festive wear, new arrivals (all editable).
- **Our Story, Contact with FAQs, Privacy Policy, Terms, Shipping & Return Policy** — all editable content.
- **Admin dashboard** (`/admin`) — email/password sign-in; add, edit and delete products; change prices, sizes and stock; upload images to Supabase Storage; manage collections; approve or reject vendor accounts; toggle any product's public listing.
- **SEO** — metadata, Open Graph tags, `sitemap.xml`, `robots.txt` (admin is excluded), semantic HTML and responsive images.
- **Vendor marketplace** — vendors register at `/admin`, get approved by the platform admin, then run their own Vendor Studio: upload products with images, pricing and sizes, and receive customer WhatsApp orders on **their own** WhatsApp number. All metrics and order routing are tracked per vendor.

### How the vendor flow works

1. A vendor opens `/admin`, chooses **Register as a vendor**, and signs up with email, password, shop name and their WhatsApp number. New vendor accounts start **pending**.
2. The platform admin signs in at `/admin` and sees the **Vendors** panel — approve, reject, or set back to pending.
3. Approved vendors get the **Vendor Studio**: stats (products, listed count, awaiting-listing count, in-stock count), editable shop details, and product uploads (photo, price, sizes, fabric, work, set contents).
4. Vendor products start **unlisted**. Only the admin can flip the "Listed" switch per product; editing a listed product sends it back for re-review.
5. Every "Order on WhatsApp" button on a vendor's product opens a chat with **that vendor's** WhatsApp number (with the product code, price, chosen size, quantity and link pre-filled). Platform-owned products use the business number from `NEXT_PUBLIC_WHATSAPP_NUMBER`.

> **First account becomes admin.** The very first account created on a fresh database automatically becomes the platform admin (approved). If you already created an auth user before the vendor migration, the migration backfills a profile row — the earliest-created account becomes admin. Verify in Supabase Studio: `profiles` table → your row should show `role = admin`.

All sample products, testimonials and prices are clearly-marked placeholders — edit them from the admin dashboard or the seed data before going live.

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase: Postgres database, email/password authentication, image storage
- Lucide icons, shadcn/ui components

## Setup

### 1. Environment variables

Create `.env.local` (or configure in your hosting dashboard) with:

```bash
# Supabase (Project Settings → API)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Your business WhatsApp number in international format, digits only.
# Example: 919876543210. No +, spaces, or dashes. Leave empty to disable WhatsApp links.
NEXT_PUBLIC_WHATSAPP_NUMBER=

# Public site URL used in sitemap, Open Graph and WhatsApp order messages
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# Contact email shown on the contact page and footer
NEXT_PUBLIC_CONTACT_EMAIL=hello@your-domain.com
```

> **Never expose the service-role key in the frontend.** Only the URL and anon key are public by design; security is enforced by Row Level Security.

### 2. Database schema

The full schema lives in `supabase/migrations/` — apply all of them in order in Supabase Studio (SQL Editor). They create:

- `categories` and `products` tables (with `vendor_id`, `is_listed`, `sizes`) with Row Level Security
- `profiles` (vendor/admin accounts) with approval workflow, triggers and the `admin_set_vendor_status` RPC
- the `product-images` storage bucket with public reads, admin uploads, and approved-vendor uploads scoped to each vendor's own folder
- sample categories and products

Public visitors can only read approved vendors' shop name and WhatsApp number; vendor
emails and account statuses remain private. Vendor uploads are stored under their
authenticated user ID and cannot be overwritten or deleted by another vendor.

### 3. Create the admin account

1. Visit `/admin` on the site and register the first account. On a fresh database it automatically becomes the platform admin.
2. Vendors register themselves at the same page; approve them from the Vendors panel.

### 4. Configure Supabase Auth

In Supabase **Authentication → URL Configuration**:

- Set **Site URL** to the public origin of the deployed storefront.
- Add `http://localhost:3000/admin` and the deployed `/admin` URL to **Redirect URLs**.

In **Authentication → Providers → Email**, enable email/password sign-in. Keep email
confirmation enabled for production. Configure a verified SMTP sender under
**Authentication → SMTP Settings** before launch so account confirmation and password
recovery emails are delivered reliably; do not use a service-role key in the app.

The admin sign-in screen supports password recovery. Users request a reset link by
email, then set a new password after Supabase redirects them back to `/admin`.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000 for the storefront and /admin for the dashboard.

## Deploying to Vercel

1. Push this project to a Git repository.
2. In Vercel, **Add New → Project** and import the repository (framework: Next.js — detected automatically).
3. Add the environment variables from step 1 under **Settings → Environment Variables**.
4. Deploy. After the first deploy, set `NEXT_PUBLIC_SITE_URL` to your final domain (e.g. `https://kashmirisuits.vercel.app` or your custom domain) and redeploy so sitemap/OG links are correct.
5. (Optional) Point a custom domain in **Settings → Domains**.

## Customising

- **Business number & announcement** — `NEXT_PUBLIC_WHATSAPP_NUMBER` and `lib/site-config.ts`.
- **Brand colours & fonts** — `app/globals.css` (CSS variables) and `app/layout.tsx` (fonts).
- **Sample content** — testimonials in `components/testimonials.tsx`; legal pages in `app/privacy-policy`, `app/terms`, `app/shipping-return-policy` (review the template wording before going live).
- **Images** — upload from the admin dashboard (stored in Supabase Storage) or paste any image URL.
#   k a s h m i r w a l e  
 