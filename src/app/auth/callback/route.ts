import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeInternalRedirectPath } from '@/features/auth/redirect';
import { logger } from '@/lib/logger';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get('code');
  const nextPath = sanitizeInternalRedirectPath(searchParams.get('next'));

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(
      new URL('/account/login?error=service_unconfigured', origin)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL('/account/login?error=missing_code', origin)
    );
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    logger.warn('OAuth callback exchange failed', {
      errorCode: error.code ?? 'oauth_exchange_failed',
    });
    return NextResponse.redirect(
      new URL('/account/login?error=oauth_failed', origin)
    );
  }

  return NextResponse.redirect(new URL(nextPath, origin));
}
