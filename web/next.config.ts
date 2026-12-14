import type {NextConfig} from 'next';
import {fileURLToPath} from 'node:url';

const dev = process.env.NODE_ENV !== 'production';
// Scripts: Next.js and next-themes need inline bootstrap scripts. No third-party origins are allowed.
const csp = (frameAncestors: string) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'none'",
  "form-action 'self'",
  `frame-ancestors ${frameAncestors}`,
].join('; ');

const common = [
  {key: 'X-Content-Type-Options', value: 'nosniff'},
  {key: 'Referrer-Policy', value: 'no-referrer'},
  {key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()'},
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: false,
  // web/ has its own lockfile beside the repository's; build from here.
  turbopack: {root: fileURLToPath(new URL('.', import.meta.url))},
  async headers() {
    return [
      {source: '/((?!embed/).*)', headers: [...common, {key: 'Content-Security-Policy', value: csp("'none'")}]},
      {source: '/embed/:path*', headers: [...common, {key: 'Content-Security-Policy', value: csp('*')}]},
    ];
  },
};

export default nextConfig;
