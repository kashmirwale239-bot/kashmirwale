# Project memory

## Product intent & audience

- Luxury e-commerce site for a premium Kashmiri women's suit boutique.
- Commerce model is WhatsApp-focused: product CTAs drive inquiries to the owner's WhatsApp number rather than full checkout.
- Audience: women seeking high-end, traditional/ethnic luxury suits; presentation must feel boutique-grade.
- Stack: Next.js + Tailwind + shadcn/ui + Lucide icons; Supabase for data; admin dashboard at `/admin` for owner account creation and inventory management.
- Database seeded with 12 sample products across 5 collections as placeholder inventory.

## Brand personality & voice

- Luxury, warm, and dramatic — "jewelry-box" feel rather than flat/minimal.
- Elegant, refined tone; imagery and copy lean on heritage and craftsmanship of Kashmiri suits.
- WhatsApp CTA framing is personal/direct ("message us"), fitting a boutique-owner relationship.

## Visual design & UX direction

- Palette (re-tuned per user feedback from a dull dusty scheme): warm ivory canvas, deep espresso-walnut text, jewel-toned burgundy accents, radiant antique gold highlights.
- Gold gradient (champagne → deep gold) on: announcement bar, hero top edge, footer top edge, primary "Shop Collection" button, "Best seller" badges.
- Dark sections (hero, story banner, collection banners, WhatsApp CTA band) use near-black walnut with champagne-gold text for drama and contrast.
- Details: thin gold rules under section headings, italic gold highlights in hero headline, deep antique gold price tags, frosted-glass treatment on product detail panels.
- Interaction pattern: cards lift on hover with golden border glow and soft luxe shadow; page background has subtle golden/burgundy glow.
- Admin upload UX: instant image preview in the form with a spinner during upload; save disabled until upload completes so a product can never be saved without a photo.
- Avoid: dusty/muted mustards, flat low-contrast combinations — user explicitly rejected the earlier dull palette.

## Decisions, constraints & rationale

- Admin product flow: uploads include image, price, name, code, collection, fabric, work, set contents, and "In stock"/"Best seller" toggles; images go to secure storage and render directly on product pages.
- Storefront freshness: product/collection create, edit, and delete now trigger instant revalidation of home, shop, collections, and product pages via shared write helpers (dialogs and dashboard write through these, not directly to Supabase) — removes the prior up-to-a-minute cache delay.
- Production build verified: all pages compile; prior stale CSS diagnostics resolved.
- WhatsApp number and site URL are configuration values to be set by the owner before going live (documented in README); keep these as config only — never hardcode secrets.
- Admin auth: owner creates their account via `/admin`; keep auth requirements and secure storage references in place; never store credentials/tokens in code or memory.
- Sample products are placeholders to be replaced with real inventory by the owner.

## Open questions & assumptions

- Real WhatsApp number and production site URL not yet confirmed.
- Assumed full checkout is out of scope in favor of WhatsApp-based ordering — confirm if online payments should be added later.
- Currency, shipping regions, and return policy for Kashmiri suits not yet specified.
- Whether collections/product photography will be owner-supplied (sample data is placeholder).