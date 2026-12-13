import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Under the 01resolved.com proxy, pages arrive on that host but their assets live here.
  assetPrefix: process.env.ASSET_PREFIX || undefined,
  async headers() {
    // Fonts are fetched cross-origin when proxied, and they are public, immutable build output.
    return [{ source: '/_next/static/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] }];
  },
};

export default nextConfig;
