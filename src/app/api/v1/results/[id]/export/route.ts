import { formatSubmissionsCsv } from '@/features/results/analytics';
import {
  getAssignmentResultsDetail,
  ResultsServiceError,
} from '@/features/results/service';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  if (!isSupabaseConfigured()) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Database service unavailable',
      status: 503,
      detail: 'Supabase must be configured to export assignment results.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Database service unavailable',
      status: 503,
      detail: 'Unable to initialize session client.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return problemResponse({
      slug: 'unauthorized',
      title: 'Authentication required',
      status: 401,
      detail: 'Log in to export assignment results.',
      code: 'LOGIN_REQUIRED',
    });
  }

  const { id } = await context.params;
  try {
    const detail = await getAssignmentResultsDetail(user.id, id);
    const csv = formatSubmissionsCsv({
      assignmentTitle: detail.assignment.title,
      accessCode: detail.assignment.accessCode,
      submissions: detail.submissions,
    });
    const safeCode = detail.assignment.accessCode.replace(/[^A-Z0-9_-]/gi, '');

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="lessonplay-${safeCode || 'assignment'}-results.csv"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    if (err instanceof ResultsServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to export assignment results.',
      code: 'INTERNAL_ERROR',
    });
  }
}
