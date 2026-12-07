import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ActivityServiceError,
  createActivity,
  listUserActivities,
} from '@/features/activities/service';
import { isTemplateKey } from '@/features/templates/registry';
import {
  ActivitySettingsSchema,
  ContentJSONSchema,
  DEFAULT_ACTIVITY_SETTINGS,
  FontKeySchema,
  SchemaTypeSchema,
  VisibilitySchema,
  VisualStyleKeySchema,
} from '@/features/templates/schemas';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const CreateActivityRouteBodySchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    instruction: z.string().trim().max(300).default(''),
    schemaType: SchemaTypeSchema.optional(),
    content: ContentJSONSchema.optional(),
    contentJson: ContentJSONSchema.optional(),
    defaultTemplateKey: z
      .string()
      .refine(isTemplateKey, { message: 'Unknown template key' }),
    defaultVisualStyleKey: VisualStyleKeySchema.default('classic'),
    fontKey: FontKeySchema.default('default'),
    settings: ActivitySettingsSchema.optional(),
    settingsJson: ActivitySettingsSchema.optional(),
    folderId: z.string().uuid().nullable().optional(),
    visibility: VisibilitySchema.default('private'),
    locale: z.enum(['vi', 'en']).default('vi'),
    tagIds: z.array(z.string().uuid()).max(10).default([]),
  })
  .superRefine((val, ctx) => {
    const resolvedContent = val.content ?? val.contentJson;
    if (!resolvedContent) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'content or contentJson is required',
        path: ['contentJson'],
      });
      return;
    }
    if (val.schemaType !== undefined && val.schemaType !== resolvedContent.schemaType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'schemaType must match content.schemaType',
        path: ['schemaType'],
      });
    }
  });

const ListQuerySchema = z.object({
  visibility: z.enum(['all', 'private', 'public', 'saved']).optional(),
  folderId: z.string().optional(),
  q: z.string().trim().max(120).optional(),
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
        detail: 'Supabase must be configured to manage activities.',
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
        detail: 'Log in to create or view your activities.',
        code: 'LOGIN_REQUIRED',
      }),
    };
  }

  return { userId: user.id };
}

export async function GET(request: Request): Promise<Response> {
  const auth = await requireAuthenticatedUser();
  if ('errorResponse' in auth) {
    return auth.errorResponse;
  }

  const { searchParams } = new URL(request.url);
  const parsedQuery = ListQuerySchema.safeParse({
    visibility: searchParams.get('visibility') ?? undefined,
    folderId: searchParams.get('folderId') ?? undefined,
    q: searchParams.get('q') ?? undefined,
  });

  if (!parsedQuery.success) {
    return problemResponse({
      slug: 'validation-error',
      title: 'Invalid query parameters',
      status: 400,
      detail: 'One or more activity filter parameters are invalid.',
      code: 'VALIDATION_ERROR',
    });
  }

  const rawFolderId = parsedQuery.data.folderId;
  const folderId =
    rawFolderId === undefined
      ? undefined
      : rawFolderId === 'null' || rawFolderId === ''
        ? null
        : rawFolderId;

  try {
    const activities = await listUserActivities(auth.userId, {
      visibility: parsedQuery.data.visibility,
      folderId,
      q: parsedQuery.data.q,
    });
    return NextResponse.json({ activities }, { status: 200 });
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to load activities.',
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

  const parsedBody = CreateActivityRouteBodySchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return problemResponse({
      slug: 'validation-error',
      title: 'Invalid activity payload',
      status: 400,
      detail: 'Activity data did not pass schema validation.',
      code: 'VALIDATION_ERROR',
    });
  }

  const body = parsedBody.data;
  const normalizedPayload = {
    title: body.title,
    instruction: body.instruction,
    content: body.content ?? body.contentJson,
    defaultTemplateKey: body.defaultTemplateKey,
    defaultVisualStyleKey: body.defaultVisualStyleKey,
    fontKey: body.fontKey,
    settings: body.settings ?? body.settingsJson ?? DEFAULT_ACTIVITY_SETTINGS,
    folderId: body.folderId ?? null,
    visibility: body.visibility,
    locale: body.locale,
    tagIds: body.tagIds,
  };

  try {
    const created = await createActivity(auth.userId, normalizedPayload);
    return NextResponse.json(
      {
        id: created.id,
        slug: created.slug,
        activity: created,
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
      detail: 'Unable to create activity.',
      code: 'INTERNAL_ERROR',
    });
  }
}
