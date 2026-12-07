import { NextResponse } from 'next/server';
import {
  createFolder,
  FolderServiceError,
  listFolders,
} from '@/features/activities/folder-service';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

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
        detail: 'Log in to view or create folders.',
        code: 'LOGIN_REQUIRED',
      }),
    };
  }

  return { userId: user.id };
}

export async function GET(): Promise<Response> {
  const auth = await requireAuthenticatedUser();
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  try {
    const folders = await listFolders(auth.userId);
    return NextResponse.json({ folders }, { status: 200 });
  } catch (err) {
    if (err instanceof FolderServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to load folders.',
      code: 'INTERNAL_ERROR',
    });
  }
}

export async function POST(request: Request): Promise<Response> {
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

  try {
    const folder = await createFolder(auth.userId, rawBody);
    return NextResponse.json({ folder }, { status: 201 });
  } catch (err) {
    if (err instanceof FolderServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to create folder.',
      code: 'INTERNAL_ERROR',
    });
  }
}
