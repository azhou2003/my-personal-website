import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  images: { qualities: [75, 95] },
  turbopack: { root: process.cwd() },
};
export default config;
