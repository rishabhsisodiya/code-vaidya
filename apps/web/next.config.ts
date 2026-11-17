import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // pino uses worker threads; keep it out of the server bundle.
  serverExternalPackages: ['pino'],
};

export default config;
