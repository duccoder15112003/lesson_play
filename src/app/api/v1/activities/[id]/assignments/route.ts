import { NextResponse } from 'next/server';
import {
  AssignmentServiceError,
  createAssignment,
  listActivityAssignmentsForTeacher,
} from '@/features/assignments/service';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function requireTeacherUser(): Promise<
  { userId: string } | { errorResponse: Response }
> {
  if (!isSupabaseConfigured()) {
    return {
      errorResponse: problemResponse({
        slug: 'service-unavailable',
        title: 'Database service unavailable',
        status: 503,
        detail: 'Supabase must be configured to manage assignments.',
        code: 'SUPABASE_UNCONFIGURED',
      }),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      errorResponse: problemResponse({
        slug: 'service-unavailable',
        title: 'Database service unavailable',
        status: 503,
        detail: 'Unable to initialize session client.',
        code: 'SUPABASE_UNCONFIGURED',
      }),
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      errorResponse: problemResponse({
        slug: 'unauthorized',
        title: 'Authentication required',
        status: 401,
        detail: 'Log in as a teacher to view or create assignments.',
        code: 'LOGIN_REQUIRED',
      }),
    };
  }

  return { userId: user.id };
}

export async function GET(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const auth = await requireTeacherUser();
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await context.params;
  try {
    const assignments = await listActivityAssignmentsForTeacher(auth.userId, id);
    return NextResponse.json(
      { assignments },
      { status: 200, headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (err) {
    if (err instanceof AssignmentServiceError) {
      return problemResponse(err.problem, err.headers);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to load assignments.',
      code: 'INTERNAL_ERROR',
    });
  }
}

export async function POST(
  request: Request,
  context: RouteContext
): Promise<Response> {
  const auth = await requireTeacherUser();
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return problemResponse({
      slug: 'invalid-json',
      title: 'Invalid JSON body',
      status: 400,
      detail: 'Request body must be valid JSON.',
      code: 'INVALID_JSON',
    });
  }

  const { id } = await context.params;
  try {
    const assignment = await createAssignment(auth.userId, id, rawBody);
    return NextResponse.json(
      { assignment },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    if (err instanceof AssignmentServiceError) {
      return problemResponse(err.problem, err.headers);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to create assignment.',
      code: 'INTERNAL_ERROR',
    });
  }
}
