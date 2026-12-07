import { NextResponse } from 'next/server';
import {
  deleteFolder,
  FolderServiceError,
  renameFolder,
} from '@/features/activities/folder-service';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function requireAuthenticatedUser(): Promise<
  { userId: string } | { errorResponse: Response }
> {
  if (!isSupabaseConfigured()) {
    return {
      errorResponse: problemResponse({
        slug: 'service-unavailable',
        title: 'Database service unavailable',
        status: 503,
        detail: 'Supabase must be configured to manage folders.',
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
        detail: 'Log in to modify or delete folders.',
        code: 'LOGIN_REQUIRED',
      }),
    };
  }

  return { userId: user.id };
}

export async function PATCH(
  request: Request,
  context: RouteContext
): Promise<Response> {
  const auth = await requireAuthenticatedUser();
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
    const folder = await renameFolder(auth.userId, id, rawBody);
    return NextResponse.json({ folder }, { status: 200 });
  } catch (err) {
    if (err instanceof FolderServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to update folder.',
      code: 'INTERNAL_ERROR',
    });
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext
): Promise<Response> {
  const auth = await requireAuthenticatedUser();
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { id } = await context.params;
  try {
    await deleteFolder(auth.userId, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    if (err instanceof FolderServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to delete folder.',
      code: 'INTERNAL_ERROR',
    });
  }
}
