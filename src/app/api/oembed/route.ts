import { NextResponse } from 'next/server';
import { z } from 'zod';
import { BRAND } from '@/config/brand';
import { getPublicActivityById } from '@/features/activities/service';
import { getPublicEnv } from '@/lib/env';
import { problemResponse } from '@/lib/problem-details';

const QuerySchema = z.object({
  url: z.string().trim().min(1).max(2048),
  format: z.enum(['json']).default('json'),
  maxwidth: z.coerce.number().int().min(240).max(1920).optional(),
  maxheight: z.coerce.number().int().min(180).max(1080).optional(),
});

const RESOURCE_OR_EMBED_PATH_REGEX =
  /^\/(?:(?:vi|en)\/)?(?:resource|embed)\/([a-zA-Z0-9-]+)(?:\/[^/?#]+)?\/?$/;

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function extractActivityIdAndLocale(rawUrl: string): {
  activityId: string;
  localePrefix: string;
  origin: string;
} | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  if (parsed.username !== '' || parsed.password !== '') {
    return null;
  }

  const match = RESOURCE_OR_EMBED_PATH_REGEX.exec(parsed.pathname);
  const activityId = match?.[1];
  if (!activityId) {
    return null;
  }

  const localePrefix = parsed.pathname.startsWith('/en/') ? '/en' : '';
  return {
    activityId,
    localePrefix,
    origin: parsed.origin,
  };
}

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawFormat = searchParams.get('format');
  if (rawFormat !== null && rawFormat !== 'json') {
    return problemResponse({
      slug: 'unsupported-oembed-format',
      title: 'Unsupported oEmbed format',
      status: 501,
      detail: 'Only format=json is supported by LessonPlay oEmbed.',
      code: 'UNSUPPORTED_FORMAT',
    });
  }

  const parsedQuery = QuerySchema.safeParse({
    url: searchParams.get('url') ?? '',
    format: rawFormat ?? 'json',
    maxwidth: searchParams.get('maxwidth') ?? undefined,
    maxheight: searchParams.get('maxheight') ?? undefined,
  });

  if (!parsedQuery.success) {
    return problemResponse({
      slug: 'invalid-oembed-query',
      title: 'Invalid oEmbed request',
      status: 400,
      detail: 'Query parameter "url" must be a valid HTTP/HTTPS resource or embed URL.',
      code: 'INVALID_OEMBED_URL',
    });
  }

  const extracted = extractActivityIdAndLocale(parsedQuery.data.url);
  if (!extracted) {
    return problemResponse({
      slug: 'invalid-oembed-url',
      title: 'Unsupported oEmbed target URL',
      status: 400,
      detail: 'URL must match /resource/[id] or /embed/[id].',
      code: 'INVALID_OEMBED_TARGET',
    });
  }

  const activity = await getPublicActivityById(extracted.activityId);
  if (!activity) {
    return problemResponse({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'No public or unlisted activity exists for the supplied URL.',
      code: 'NOT_FOUND',
    });
  }

  const { appUrl } = getPublicEnv();
  const baseOrigin = extracted.origin || appUrl;
  const embedSrc = `${baseOrigin}${extracted.localePrefix}/embed/${encodeURIComponent(activity.id)}`;
  const width = Math.min(958, parsedQuery.data.maxwidth ?? 958);
  const height = Math.min(556, parsedQuery.data.maxheight ?? 556);
  const safeTitle = escapeHtmlAttr(activity.title);
  const safeSrc = escapeHtmlAttr(embedSrc);

  const html = `<iframe src="${safeSrc}" title="${safeTitle}" width="${width}" height="${height}" frameborder="0" allowfullscreen></iframe>`;

  return NextResponse.json(
    {
      type: 'rich',
      version: '1.0',
      provider_name: BRAND.oembedProviderName,
      provider_url: appUrl,
      title: activity.title,
      author_name: activity.author?.displayName ?? `${BRAND.name} Teacher`,
      width,
      height,
      html,
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=60',
      },
    }
  );
}