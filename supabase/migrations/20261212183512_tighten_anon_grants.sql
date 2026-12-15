/*
# Tighten anon grants on catalogue tables

1. Changes
- The storefront only ever reads products and categories as `anon`; writes happen
  exclusively through the signed-in admin (`authenticated`).
- This migration REVOKEs INSERT, UPDATE and DELETE on `categories` and `products`
  from `anon`. RLS policies already blocked those writes, but removing the unused
  grants enforces least privilege at both layers.
- `anon` keeps SELECT (the public catalogue). `authenticated` keeps full CRUD for
  the admin dashboard. No policies are changed.

2. Security
- Reduces the attack surface: even a future policy mistake could not let the
  anonymous role write catalogue data.
*/

REVOKE INSERT, UPDATE, DELETE ON categories FROM anon;
REVOKE INSERT, UPDATE, DELETE ON products FROM anon;