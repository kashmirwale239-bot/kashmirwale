/** @type {import('next').NextConfig} */
const nextConfig = {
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
