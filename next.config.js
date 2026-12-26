/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  // Metadata must render in <head> on every route: browsers only read
  // <link rel="manifest"> from <head>, and the room pages render on demand.
  htmlLimitedBots: /.*/,
  productionBrowserSourceMaps: true,
  images: {
    formats: ['image/webp'],
  },
  webpack: (config, { buildId, dev, isServer, defaultLoaders, nextRuntime, webpack }) => {
    // Important: return the modified config
    config.module.rules.push({
      test: /\.mjs$/,
      enforce: 'pre',
      use: ['source-map-loader'],
    });

    return config;
  },
  headers: async () => {
    return [
      {
        // Not the mock-up previews: the copilot shows those in a frame.
        source: '/((?!preview/).*)',
        headers: [
          {
            key: 'Cross-Origin-Opener-Policy',
            // allow-popups: Josh's page buttons keep reusing one spare window when there's no online browser.
            value: 'same-origin-allow-popups',
          },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
