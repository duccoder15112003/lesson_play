import { NextResponse } from 'next/server';
import { ActivityServiceError, forkActivity } from '@/features/activities/service';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  if (!isSupabaseConfigured()) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Database service unavailable',
      status: 503,
      detail: 'Supabase must be configured to fork activities.',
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
      detail: 'Log in to copy and edit this activity.',
      code: 'LOGIN_REQUIRED',
    });
  }

  const { id } = await context.params;
  try {
    const forked = await forkActivity(user.id, id);
    return NextResponse.json(
      {
        id: forked.id,
        slug: forked.slug,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to copy this activity right now.',
      code: 'INTERNAL_ERROR',
    });
  }
}