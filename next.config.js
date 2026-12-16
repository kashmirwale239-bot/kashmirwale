/** @type {import('next').NextConfig} */
// On Vercel, fall back to the project's production address when NEXT_PUBLIC_SITE_URL is not set,
// so links in WhatsApp messages, the sitemap and share buttons never point at localhost.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

const nextConfig = {
  env: {
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : ''),
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  async redirects() {
    // Old URLs → new marketplace URLs (permanent, so any existing links keep their value).
    return [
      { source: '/product/:slug', destination: '/p/:slug', permanent: true },
      { source: '/collections/:slug', destination: '/c/:slug', permanent: true },
      { source: '/collections', destination: '/categories', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
