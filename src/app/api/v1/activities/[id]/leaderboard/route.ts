import { NextResponse } from 'next/server';
import {
  ActivityServiceError,
  getActivityById,
} from '@/features/activities/service';
import { getTemplateByKey } from '@/features/templates/registry';
import {
  getSampleActivityById,
  getSampleLeaderboardForActivity,
} from '@/features/templates/sample-activities';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface PublicLeaderboardEntry {
  studentName: string;
  score: number;
  maxScore: number;
  durationMs: number;
  submittedAt: string;
}

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const { id } = await context.params;

  if (!isSupabaseConfigured()) {
    const sample = getSampleActivityById(id);
    if (!sample || sample.visibility === 'private') {
      return problemResponse({
        slug: 'not-found',
        title: 'Activity not found',
        status: 404,
        detail: 'The requested activity could not be found.',
        code: 'NOT_FOUND',
      });
    }

    const template = getTemplateByKey(sample.defaultTemplateKey);
    const supportsLeaderboard = template?.supportsLeaderboard ?? false;
    const entries: PublicLeaderboardEntry[] = supportsLeaderboard
      ? getSampleLeaderboardForActivity(id).map((row) => ({
          studentName: row.studentName,
          score: row.score,
          maxScore: row.maxScore,
          durationMs: row.durationMs,
          submittedAt: row.submittedAt,
        }))
      : [];

    return NextResponse.json(
      {
        activityId: id,
        supportsLeaderboard,
        entries,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Database service unavailable',
      status: 503,
      detail: 'Unable to initialize database client.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    const activity = await getActivityById(id, user?.id);
    if (!activity) {
      return problemResponse({
        slug: 'not-found',
        title: 'Activity not found',
        status: 404,
        detail: 'The requested activity is private or does not exist.',
        code: 'NOT_FOUND',
      });
    }

    const template = getTemplateByKey(activity.defaultTemplateKey);
    const supportsLeaderboard = template?.supportsLeaderboard ?? false;
    if (!supportsLeaderboard) {
      return NextResponse.json(
        {
          activityId: id,
          supportsLeaderboard: false,
          entries: [] satisfies PublicLeaderboardEntry[],
        },
        {
          status: 200,
          headers: { 'Cache-Control': 'no-store' },
        }
      );
    }

    const { data, error } = await supabase.rpc('get_activity_leaderboard', {
      p_activity_id: id,
    });

    if (error) {
      logger.error('Failed to query activity leaderboard RPC', {
        activityId: id,
        errorCode: error.code,
      });
      return problemResponse({
        slug: 'leaderboard-fetch-failed',
        title: 'Failed to load leaderboard',
        status: 500,
        detail: 'Could not retrieve leaderboard scores.',
        code: 'LEADERBOARD_FETCH_FAILED',
      });
    }

    const entries: PublicLeaderboardEntry[] = (data ?? []).map((row) => ({
      studentName: row.student_name,
      score: row.score,
      maxScore: row.max_score,
      durationMs: row.duration_ms,
      submittedAt: row.submitted_at,
    }));

    return NextResponse.json(
      {
        activityId: id,
        supportsLeaderboard: true,
        entries,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to load leaderboard.',
      code: 'INTERNAL_ERROR',
    });
  }
}