import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: path.join(__dirname),
  allowedDevOrigins: [
    'localhost:*',
    '127.0.0.1:*',
    '192.168.0.116:*',
    '192.168.0.116',
    '192.168.0.*',
    '192.168.1.*',
  ],
};

export default nextConfig;
