import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Page not found</p>
      <h1 className="mt-4 font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
        This path leads somewhere else
      </h1>
      <p className="mt-4 max-w-md text-muted-foreground">
        The page you were looking for doesn’t exist — perhaps it moved, or perhaps a better suit is
        waiting in the shop.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className="rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition hover:brightness-110"
        >
          Back to home
        </Link>
        <Link
          href="/shop"
          className="rounded-full border border-primary/30 px-7 py-3 text-sm font-semibold text-primary transition hover:bg-muted"
        >
          Browse the shop
        </Link>
      </div>
    </div>
  );
}
