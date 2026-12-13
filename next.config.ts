import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Under the 01resolved.com proxy, pages arrive on that host but their assets live here.
  assetPrefix: process.env.ASSET_PREFIX || undefined,
  webpack(config) {
    // Fonts are always CORS-mode requests. Amplify serves static assets before Next can add
    // headers, so inline Open Sauce One instead of letting the proxied page fall back to serif.
    config.module.rules.push({
      test: /open-sauce-one-latin-.*\.woff2$/,
      type: 'asset',
      parser: { dataUrlCondition: { maxSize: 128 * 1024 } },
    });
    return config;
  },
};

export default nextConfig;
