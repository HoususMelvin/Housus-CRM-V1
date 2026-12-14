const path = require('path');

const propertyAssetsLoader = path.resolve(__dirname, 'scripts/property-assets-loader.cjs');

/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    outputFileTracingIncludes: {
      '/api/**': ['./public/housus-logo-cream.png'],
    },
  },
  images: {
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
