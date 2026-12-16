/**
 * Demo panels (owner and seller dashboards with sample data, no password) are allowed in
 * development, and on a deployed preview that has no database connected yet. As soon as
 * Supabase is configured in production, they switch off and only real logins work.
 */
export const demoAllowed =
  process.env.NODE_ENV !== 'production' || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
