import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Keeps pages just visited or loaded ahead for a short while, so switching tabs is instant. Saving
  // anything clears this, so people do not see their own old numbers.
  experimental: { staleTimes: { dynamic: 30, static: 60 } },
};

export default nextConfig;
