import { NextResponse } from 'next/server';
import { CommunitySearchParamsSchema } from '@/features/community/schemas';
import {
  CommunityServiceError,
  searchCommunityActivities,
} from '@/features/community/service';
import { resolveViewerContext } from '@/features/player/server-loader';
import { can } from '@/lib/entitlements';
import { logger } from '@/lib/logger';
import { problemResponse } from '@/lib/problem-details';
import { checkRateLimit } from '@/lib/rate-limit';

const COMMUNITY_SEARCH_RATE_LIMIT = 30;
const COMMUNITY_SEARCH_WINDOW_SECONDS = 60;

function extractClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }
  return 'anonymous';
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);

  const rawParams = {
    q: searchParams.get('q') ?? undefined,
    tag: searchParams.get('tag') ?? undefined,
    template: searchParams.get('template') ?? undefined,
    locale: searchParams.get('locale') ?? undefined,
    page: searchParams.get('page') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
  };

  const parsed = CommunitySearchParamsSchema.safeParse(rawParams);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? 'query');
      const existing = fieldErrors[field] ?? [];
      existing.push(issue.message);
      fieldErrors[field] = existing;
    }
    return problemResponse({
      slug: 'validation-error',
      title: 'Invalid community query parameters',
      status: 400,
      detail: 'Check query parameters q, tag, template, locale, page, and limit (max 40).',
      code: 'VALIDATION_ERROR',
      errors: fieldErrors,
    });
  }

  const params = parsed.data;

  if (params.q.length > 0) {
    const viewer = await resolveViewerContext();
    const searchDecision = can(viewer.planTier, 'community:search');
    if (!searchDecision.allowed) {
      return problemResponse({
        slug: 'subscription-required',
        title: 'Subscription required',
        status: 403,
        detail:
          'Searching the LessonPlay community library requires a Standard or Pro subscription.',
        code: searchDecision.reason ?? 'SUBSCRIPTION_REQUIRED',
      });
    }

    const rateKey = `community:search:${viewer.userId ?? extractClientKey(request)}`;
    const rate = await checkRateLimit({
      key: rateKey,
      limit: COMMUNITY_SEARCH_RATE_LIMIT,
      windowSeconds: COMMUNITY_SEARCH_WINDOW_SECONDS,
    });

    if (!rate.allowed) {
      return problemResponse(
        {
          slug: 'rate-limit-exceeded',
          title: 'Too many search requests',
          status: 429,
          detail: 'Community search rate limit exceeded (30 requests per minute). Please wait a moment.',
          code: 'RATE_LIMITED',
        },
        {
          'Retry-After': String(COMMUNITY_SEARCH_WINDOW_SECONDS),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': rate.resetAt,
        }
      );
    }
  }

  try {
    const result = await searchCommunityActivities(params);
    return NextResponse.json(result, {
      status: 200,
      headers: {
        'Cache-Control':
          params.q.length > 0
            ? 'private, no-store'
            : 'public, max-age=30, stale-while-revalidate=60',
      },
    });
  } catch (err) {
    if (err instanceof CommunityServiceError) {
      return problemResponse(err.problem);
    }
    logger.error('Unexpected error in GET /api/v1/community', {
      reason: err instanceof Error ? err.message : 'unknown',
    });
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to load community activities right now.',
      code: 'INTERNAL_ERROR',
    });
  }
}
