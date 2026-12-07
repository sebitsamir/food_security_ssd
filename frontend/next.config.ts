import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const appRoot = dirname(fileURLToPath(import.meta.url));

// Vercel runs this Next.js frontend separately from the FastAPI service. Do not
// allow a production deployment that silently points API requests at localhost.
if (process.env.VERCEL_ENV === 'production') {
  const apiUrl = process.env.API_URL?.trim() || 'https://food-security-ssd.onrender.com';
  let parsedApiUrl: URL;
  try {
    parsedApiUrl = new URL(apiUrl);
  } catch {
    throw new Error('API_URL must be an absolute HTTPS URL for the deployed Food Security API.');
  }
  if (parsedApiUrl.protocol !== 'https:' || ['localhost', '127.0.0.1', '::1'].includes(parsedApiUrl.hostname)) {
    throw new Error('Production API_URL must use HTTPS and cannot point to localhost.');
  }
}

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

const config: NextConfig = {
  outputFileTracingRoot: appRoot,
  // 'standalone' (small Docker image) needs symlink rights on Windows, so it is opt-in: the Dockerfile sets it.
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default config;
