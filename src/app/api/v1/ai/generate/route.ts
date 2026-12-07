import { NextResponse } from 'next/server';
import {
  DocumentExtractionError,
  extractDocumentText,
} from '@/features/ai/extract-text';
import {
  AiGeneratorError,
  generateActivityDraft,
} from '@/features/ai/generator';
import { can, type PlanTier } from '@/lib/entitlements';
import { isSupabaseConfigured } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';
import { checkRateLimit } from '@/lib/rate-limit';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const maxDuration = 60;

const AI_RATE_LIMIT_PER_MIN = 10;
const AI_RATE_WINDOW_SECONDS = 60;

export async function POST(request: Request): Promise<Response> {
  if (!isSupabaseConfigured()) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Service unavailable',
      status: 503,
      detail: 'Supabase must be configured to use AI generation.',
      code: 'SUPABASE_UNCONFIGURED',
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return problemResponse({
      slug: 'service-unavailable',
      title: 'Service unavailable',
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
      detail: 'Log in to generate activities with AI.',
      code: 'LOGIN_REQUIRED',
    });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('plan_tier')
    .eq('id', user.id)
    .maybeSingle();

  const planTier: PlanTier = profile?.plan_tier ?? 'basic';
  const aiDecision = can(planTier, 'ai:generate');
  if (!aiDecision.allowed) {
    return problemResponse({
      slug: 'subscription-required',
      title: 'Subscription required',
      status: 403,
      detail:
        'Generate With AI is available on Standard, Pro, and School plans.',
      code: aiDecision.reason ?? 'SUBSCRIPTION_REQUIRED',
    });
  }

  const rateResult = await checkRateLimit({
    key: `ai_generate:${user.id}`,
    limit: AI_RATE_LIMIT_PER_MIN,
    windowSeconds: AI_RATE_WINDOW_SECONDS,
  });

  if (!rateResult.allowed) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((new Date(rateResult.resetAt).getTime() - Date.now()) / 1000)
    );
    return problemResponse(
      {
        slug: 'rate-limit-exceeded',
        title: 'Rate limit exceeded',
        status: 429,
        detail: 'Too many AI generation requests. Please wait a minute and try again.',
        code: 'RATE_LIMIT_EXCEEDED',
      },
      { 'Retry-After': String(retryAfterSeconds) }
    );
  }

  const contentType = request.headers.get('content-type') ?? '';
  let rawPayload: Record<string, unknown> = {};

  try {
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const fileEntry = formData.get('file');
      let documentText: string | undefined;

      if (fileEntry instanceof File && fileEntry.size > 0) {
        const bytes = new Uint8Array(await fileEntry.arrayBuffer());
        const extracted = await extractDocumentText({
          fileName: fileEntry.name,
          mimeType: fileEntry.type,
          bytes,
        });
        documentText = extracted.text;
      }

      rawPayload = {
        topic: String(formData.get('topic') ?? ''),
        ageGroup: String(formData.get('ageGroup') ?? ''),
        language: String(formData.get('language') ?? 'vi'),
        count: formData.get('count') ?? 6,
        templateKey: String(formData.get('templateKey') ?? 'quiz'),
        ...(documentText !== undefined ? { documentText } : {}),
      };
    } else {
      const json = (await request.json()) as unknown;
      if (typeof json !== 'object' || json === null || Array.isArray(json)) {
        return problemResponse({
          slug: 'validation-error',
          title: 'Invalid request body',
          status: 400,
          detail: 'JSON payload must be an object.',
          code: 'VALIDATION_ERROR',
        });
      }
      rawPayload = json as Record<string, unknown>;
    }
  } catch (err) {
    if (err instanceof DocumentExtractionError) {
      return problemResponse({
        slug: 'document-extraction-error',
        title: 'Document processing failed',
        status: err.status,
        detail: err.message,
        code: err.code,
      });
    }
    return problemResponse({
      slug: 'invalid-request-body',
      title: 'Invalid request payload',
      status: 400,
      detail: 'Could not parse AI generation request.',
      code: 'INVALID_REQUEST',
    });
  }

  try {
    const draft = await generateActivityDraft(rawPayload);
    return NextResponse.json(draft, { status: 200 });
  } catch (err) {
    if (err instanceof AiGeneratorError) {
      return problemResponse({
        slug: 'ai-generation-error',
        title: 'AI generation failed',
        status: err.status,
        detail: err.message,
        code: err.code,
      });
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to generate AI draft right now.',
      code: 'INTERNAL_ERROR',
    });
  }
}
