import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

function getLocalSupabaseCspOrigins(): { httpOrigin: string; wsOrigin: string } | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return {
        httpOrigin: parsed.origin,
        wsOrigin: `ws://${parsed.host}`,
      };
    }
  } catch {
    return null;
  }
  return null;
}

const localSupabase = getLocalSupabaseCspOrigins();

const BASE_CSP_DIRECTIVES = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https:${localSupabase ? ` ${localSupabase.httpOrigin}` : ''}`,
  `media-src 'self' blob: https:${localSupabase ? ` ${localSupabase.httpOrigin}` : ''}`,
  "font-src 'self' https://fonts.gstatic.com",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://accounts.google.com${localSupabase ? ` ${localSupabase.httpOrigin} ${localSupabase.wsOrigin}` : ''}`,
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
];

const STANDARD_CSP = [...BASE_CSP_DIRECTIVES, "frame-ancestors 'self'"].join('; ') + ';';
const EMBED_CSP = [...BASE_CSP_DIRECTIVES, 'frame-ancestors *'].join('; ') + ';';

const COMMON_SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  serverExternalPackages: ['unpdf', 'mammoth'],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/((?!embed|vi/embed|en/embed).*)',
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: STANDARD_CSP },
          ...COMMON_SECURITY_HEADERS,
        ],
      },
      {
        source: '/embed/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: EMBED_CSP },
          ...COMMON_SECURITY_HEADERS,
        ],
      },
      {
        source: '/:locale/embed/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: EMBED_CSP },
          ...COMMON_SECURITY_HEADERS,
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
