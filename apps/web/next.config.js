/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  transpilePackages: ['@agent/shared'],
  experimental: {
    turbo: {
      resolveAlias: {
        '@agent/shared': './packages/shared/src',
      },
    },
  },
  env: {
    NEXT_PUBLIC_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || '',
    BACKEND_API_URL: process.env.BACKEND_API_URL || 'http://localhost:3000',
  },
  async rewrites() {
    return [
      {
        source: '/agent/:path*',
        destination: 'http://localhost:3000/agent/:path*',
      },
      {
        source: '/auth/:path*',
        destination: 'http://localhost:3000/auth/:path*',
      },
      {
        source: '/knowledge/:path*',
        destination: 'http://localhost:3000/knowledge/:path*',
      },
      {
        source: '/users/:path*',
        destination: 'http://localhost:3000/users/:path*',
      },
    ];
  },
};

export default nextConfig;
