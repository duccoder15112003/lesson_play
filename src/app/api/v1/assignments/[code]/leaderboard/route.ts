import { NextResponse } from 'next/server';
import {
  AssignmentServiceError,
  getAssignmentLeaderboardByCode,
} from '@/features/assignments/service';
import { problemResponse } from '@/lib/problem-details';

interface RouteContext {
  params: Promise<{ code: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const { code } = await context.params;
  try {
    const payload = await getAssignmentLeaderboardByCode(code);
    return NextResponse.json(payload, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    if (err instanceof AssignmentServiceError) {
      return problemResponse(err.problem, err.headers);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to fetch assignment leaderboard.',
      code: 'INTERNAL_ERROR',
    });
  }
}
