const path = require('path');

const propertyAssetsLoader = path.resolve(__dirname, 'scripts/property-assets-loader.cjs');

/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
];

const noIndexHeaders = [
  { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/(.*)', headers: securityHeaders },
      { source: '/dashboard/:path*', headers: noIndexHeaders },
      { source: '/admin/:path*', headers: noIndexHeaders },
      { source: '/auth/:path*', headers: noIndexHeaders },
      { source: '/track/:path*', headers: noIndexHeaders },
      { source: '/api/:path*', headers: noIndexHeaders },
    ];
  },
  outputFileTracingIncludes: {
    '/api/**': ['./public/housus-logo-cream.png'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
    ],
  },
  webpack(config) {
    config.module.rules.push({
      test: /[\\/]data[\\/]propertyAssets\.ts$/,
      enforce: 'pre',
      use: [{ loader: propertyAssetsLoader }],
    });
    return config;
  },
};

module.exports = nextConfig;
