import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { GET as getOembed } from '@/app/api/oembed/route';
import { GET as getLeaderboard } from '@/app/api/v1/activities/[id]/leaderboard/route';
import { BRAND } from '@/config/brand';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const SAMPLE_QUIZ_ID = '30000000-0000-4000-8000-000000000001';
const SAMPLE_WHEEL_ID = '30000000-0000-4000-8000-000000000024';

describe('GET /api/oembed', () => {
  it('returns standard oEmbed 1.0 JSON for a valid public /resource/[id]/[slug] URL', async () => {
    const req = new Request(
      `https://lessonplay.app/api/oembed?url=${encodeURIComponent(
        `https://lessonplay.app/resource/${SAMPLE_QUIZ_ID}/prepositions-of-place-in-on-under`
      )}&format=json`
    );

    const res = await getOembed(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      type: string;
      version: string;
      provider_name: string;
      title: string;
      author_name: string;
      width: number;
      height: number;
      html: string;
    };

    expect(body.type).toBe('rich');
    expect(body.version).toBe('1.0');
    expect(body.provider_name).toBe(BRAND.oembedProviderName);
    expect(body.width).toBe(958);
    expect(body.height).toBe(556);
    expect(body.html).toContain(`<iframe src="https://lessonplay.app/embed/${SAMPLE_QUIZ_ID}"`);
    expect(body.html).toContain('allowfullscreen');
  });

  it('supports /en/embed/[id] URLs and respects maxwidth/maxheight bounds', async () => {
    const req = new Request(
      `https://lessonplay.app/api/oembed?url=${encodeURIComponent(
        `https://lessonplay.app/en/embed/${SAMPLE_QUIZ_ID}`
      )}&maxwidth=640&maxheight=360`
    );

    const res = await getOembed(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { width: number; height: number; html: string };
    expect(body.width).toBe(640);
    expect(body.height).toBe(360);
    expect(body.html).toContain(`/en/embed/${SAMPLE_QUIZ_ID}`);
  });

  it('rejects non-HTTP or non-matching target URLs with RFC 9457 Problem Details', async () => {
    const badReq = new Request(
      'https://lessonplay.app/api/oembed?url=javascript:alert(1)'
    );
    const badRes = await getOembed(badReq);
    expect(badRes.status).toBe(400);
    expect(badRes.headers.get('content-type')).toContain('application/problem+json');

    const unknownReq = new Request(
      'https://lessonplay.app/api/oembed?url=https://lessonplay.app/resource/99999999-9999-4999-8999-999999999999/missing'
    );
    const unknownRes = await getOembed(unknownReq);
    expect(unknownRes.status).toBe(404);
  });
});

describe('GET /api/v1/activities/[id]/leaderboard', () => {
  it('returns safe non-PII leaderboard entries for public activities in offline fallback mode', async () => {
    const req = new Request(
      `https://lessonplay.app/api/v1/activities/${SAMPLE_QUIZ_ID}/leaderboard`
    );
    const res = await getLeaderboard(req, {
      params: Promise.resolve({ id: SAMPLE_QUIZ_ID }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      supportsLeaderboard: boolean;
      entries: Record<string, unknown>[];
    };
    expect(body.supportsLeaderboard).toBe(true);
    expect(body.entries.length).toBeGreaterThan(0);

    const first = body.entries[0];
    expect(first).toBeDefined();
    expect(Object.keys(first ?? {}).sort()).toEqual([
      'durationMs',
      'maxScore',
      'score',
      'studentName',
      'submittedAt',
    ]);
  });

  it('reports supportsLeaderboard: false for Spin the wheel', async () => {
    const req = new Request(
      `https://lessonplay.app/api/v1/activities/${SAMPLE_WHEEL_ID}/leaderboard`
    );
    const res = await getLeaderboard(req, {
      params: Promise.resolve({ id: SAMPLE_WHEEL_ID }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      supportsLeaderboard: boolean;
      entries: unknown[];
    };
    expect(body.supportsLeaderboard).toBe(false);
    expect(body.entries).toEqual([]);
  });
});