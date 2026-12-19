import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@autoweb/core',
    '@autoweb/workflow',
    '@autoweb/form-engine',
    '@autoweb/theme-sdk',
    '@autoweb/theme-corporate-b2b',
    '@autoweb/db',
    '@autoweb/seed-smart-maven-orbit',
  ],
};

export default nextConfig;
