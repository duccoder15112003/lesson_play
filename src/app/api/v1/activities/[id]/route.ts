import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ActivityServiceError,
  deleteActivity,
  getActivityById,
  updateActivity,
} from '@/features/activities/service';
import { isTemplateKey } from '@/features/templates/registry';
import {
  ActivitySettingsSchema,
  ContentJSONSchema,
  FontKeySchema,
  VisibilitySchema,
  VisualStyleKeySchema,
} from '@/features/templates/schemas';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{ id: string }>;
}

const PatchActivityBodySchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  instruction: z.string().trim().max(300).optional(),
  folderId: z.string().uuid().nullable().optional(),
  visibility: VisibilitySchema.optional(),
  tagIds: z.array(z.string().uuid()).max(10).optional(),
  defaultTemplateKey: z
    .string()
    .refine(isTemplateKey, { message: 'Unknown template key' })
    .optional(),
  defaultVisualStyleKey: VisualStyleKeySchema.optional(),
  fontKey: FontKeySchema.optional(),
  settingsJson: ActivitySettingsSchema.optional(),
  settings: ActivitySettingsSchema.optional(),
  contentJson: ContentJSONSchema.optional(),
  content: ContentJSONSchema.optional(),
});

async function requireAuthenticatedUser(): Promise<
  { userId: string } | { errorResponse: Response }
> {
  if (!isSupabaseConfigured()) {
    return {
      errorResponse: problemResponse({
        slug: 'service-unavailable',
        title: 'Database service unavailable',
        status: 503,
        detail: 'Supabase must be configured to modify activities.',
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
        detail: 'Log in to update or delete this activity.',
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
  const { id } = await context.params;
  let viewerUserId: string | undefined;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      viewerUserId = user?.id;
    }
  }

  try {
    const activity = await getActivityById(id, viewerUserId);
    if (!activity) {
      return problemResponse({
        slug: 'not-found',
        title: 'Activity not found',
        status: 404,
        detail: 'The requested activity does not exist or is private.',
        code: 'NOT_FOUND',
      });
    }
    return NextResponse.json({ activity }, { status: 200 });
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to retrieve activity.',
      code: 'INTERNAL_ERROR',
    });
  }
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

  const parsed = PatchActivityBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return problemResponse({
      slug: 'validation-error',
      title: 'Invalid activity update payload',
      status: 400,
      detail: 'Update data did not pass schema validation.',
      code: 'VALIDATION_ERROR',
    });
  }

  const data = parsed.data;
  const normalizedPatch = {
    ...(data.title !== undefined ? { title: data.title } : {}),
    ...(data.instruction !== undefined ? { instruction: data.instruction } : {}),
    ...(data.folderId !== undefined ? { folderId: data.folderId } : {}),
    ...(data.visibility !== undefined ? { visibility: data.visibility } : {}),
    ...(data.tagIds !== undefined ? { tagIds: data.tagIds } : {}),
    ...(data.defaultTemplateKey !== undefined
      ? { defaultTemplateKey: data.defaultTemplateKey }
      : {}),
    ...(data.defaultVisualStyleKey !== undefined
      ? { defaultVisualStyleKey: data.defaultVisualStyleKey }
      : {}),
    ...(data.fontKey !== undefined ? { fontKey: data.fontKey } : {}),
    ...(data.settingsJson !== undefined || data.settings !== undefined
      ? { settingsJson: data.settingsJson ?? data.settings }
      : {}),
    ...(data.contentJson !== undefined || data.content !== undefined
      ? { contentJson: data.contentJson ?? data.content }
      : {}),
  };

  const { id } = await context.params;
  try {
    const updated = await updateActivity(auth.userId, id, normalizedPatch);
    return NextResponse.json(
      {
        id: updated.id,
        slug: updated.slug,
        activity: updated,
      },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to update activity.',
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
    await deleteActivity(auth.userId, id);
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to delete activity.',
      code: 'INTERNAL_ERROR',
    });
  }
}
