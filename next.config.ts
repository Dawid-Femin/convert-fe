import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone, used by the Docker image
  output: "standalone",
  async redirects() {
    return [
      // The developer docs page was replaced by a user help page
      { source: '/:locale(en|pl)/docs', destination: '/:locale/help', permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
