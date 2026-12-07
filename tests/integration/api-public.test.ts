import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { GET as getHealth } from '@/app/api/health/route';
import { GET as getOembed } from '@/app/api/oembed/route';
import { GET as getLeaderboard } from '@/app/api/v1/activities/[id]/leaderboard/route';
import { GET as getTags } from '@/app/api/v1/tags/route';
import { BRAND } from '@/config/brand';
import * as activitiesService from '@/features/activities/service';
import type { ActivityDto } from '@/features/activities/service';

const SAMPLE_QUIZ_ID = '30000000-0000-4000-8000-000000000001';
const SAMPLE_QUIZ_SLUG = 'prepositions-of-place-in-on-under';
const SAMPLE_SPIN_WHEEL_ID = '30000000-0000-4000-8000-000000000024';
const MISSING_ID = '99999999-9999-4999-8999-999999999999';

const FORBIDDEN_PII_KEYS = [
  'email',
  'userId',
  'user_id',
  'ipAddress',
  'ip_address',
  'phone',
  'address',
  'itemResponses',
  'item_responses_json',
] as const;

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'http://localhost:3000');
  vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'false');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('GET /api/health', () => {
  it('returns 200 ok payload with ISO timestamp and supabaseConfigured flag', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      status: string;
      timestamp: string;
      supabaseConfigured: boolean;
    };
    expect(body.status).toBe('ok');
    expect(typeof body.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(body.timestamp))).toBe(false);
    expect(body.supabaseConfigured).toBe(false);
  });
});

describe('GET /api/v1/tags', () => {
  it('returns localized bilingual tags catalog across age, subject, and topic categories', async () => {
    const res = await getTags();
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      tags: Array<{
        id: string;
        slug: string;
        category: string;
        labelVi: string;
        labelEn: string;
        sortOrder: number;
      }>;
    };

    expect(Array.isArray(body.tags)).toBe(true);
    expect(body.tags.length).toBeGreaterThanOrEqual(15);

    const categories = new Set(body.tags.map((tag) => tag.category));
    expect(categories.has('age')).toBe(true);
    expect(categories.has('subject')).toBe(true);
    expect(categories.has('topic')).toBe(true);

    for (const tag of body.tags) {
      expect(tag.id.length).toBeGreaterThan(0);
      expect(tag.slug.length).toBeGreaterThan(0);
      expect(tag.labelVi.length).toBeGreaterThan(0);
      expect(tag.labelEn.length).toBeGreaterThan(0);
    }
  });
});

describe('GET /api/oembed', () => {
  it('returns valid oEmbed 1.0 JSON for public /resource/[id]/[slug] and /en/embed/[id] URLs', async () => {
    const resourceReq = new Request(
      `http://localhost:3000/api/oembed?url=${encodeURIComponent(
        `https://lessonplay.app/resource/${SAMPLE_QUIZ_ID}/${SAMPLE_QUIZ_SLUG}`
      )}&format=json`
    );

    const resourceRes = await getOembed(resourceReq);
    expect(resourceRes.status).toBe(200);
    const body = (await resourceRes.json()) as {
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
    expect(body.provider_name).toBe(BRAND.name);
    expect(body.width).toBe(958);
    expect(body.height).toBe(556);
    expect(body.html).toContain(`<iframe src="https://lessonplay.app/embed/${SAMPLE_QUIZ_ID}"`);
    expect(body.html).toContain('allowfullscreen');

    const embedReq = new Request(
      `http://localhost:3000/api/oembed?url=${encodeURIComponent(
        `https://lessonplay.app/en/embed/${SAMPLE_QUIZ_ID}`
      )}&maxwidth=640&maxheight=360`
    );
    const embedRes = await getOembed(embedReq);
    expect(embedRes.status).toBe(200);
    const embedBody = (await embedRes.json()) as {
      width: number;
      height: number;
      html: string;
    };
    expect(embedBody.width).toBe(640);
    expect(embedBody.height).toBe(360);
    expect(embedBody.html).toContain(`/en/embed/${SAMPLE_QUIZ_ID}`);
  });

  it('rejects missing, non-HTTP, non-matching, unsupported format, and unknown URLs', async () => {
    const missingRes = await getOembed(
      new Request('http://localhost:3000/api/oembed')
    );
    expect(missingRes.status).toBe(400);
    expect(missingRes.headers.get('content-type')).toContain('application/problem+json');

    const jsRes = await getOembed(
      new Request(
        `http://localhost:3000/api/oembed?url=${encodeURIComponent('javascript:alert(1)')}`
      )
    );
    expect(jsRes.status).toBe(400);

    const wrongPathRes = await getOembed(
      new Request(
        `http://localhost:3000/api/oembed?url=${encodeURIComponent('https://lessonplay.app/features')}`
      )
    );
    expect(wrongPathRes.status).toBe(400);

    const xmlRes = await getOembed(
      new Request(
        `http://localhost:3000/api/oembed?url=${encodeURIComponent(
          `https://lessonplay.app/resource/${SAMPLE_QUIZ_ID}/${SAMPLE_QUIZ_SLUG}`
        )}&format=xml`
      )
    );
    expect(xmlRes.status).toBe(501);

    const notFoundRes = await getOembed(
      new Request(
        `http://localhost:3000/api/oembed?url=${encodeURIComponent(
          `https://lessonplay.app/resource/${MISSING_ID}/missing-activity`
        )}`
      )
    );
    expect(notFoundRes.status).toBe(404);
  });

  it('HTML-escapes special characters in embedded iframe attributes to prevent attribute/XSS injection', async () => {
    const xssTitle = `<script>alert("xss")</script> & 'quoted'`;
    const sampleActivity = await activitiesService.getPublicActivityById(SAMPLE_QUIZ_ID);
    expect(sampleActivity).not.toBeNull();

    const mockedActivity: ActivityDto = {
      ...(sampleActivity as ActivityDto),
      title: xssTitle,
    };
    const spy = vi
      .spyOn(activitiesService, 'getPublicActivityById')
      .mockResolvedValueOnce(mockedActivity);

    const res = await getOembed(
      new Request(
        `http://localhost:3000/api/oembed?url=${encodeURIComponent(
          `https://lessonplay.app/resource/${SAMPLE_QUIZ_ID}/${SAMPLE_QUIZ_SLUG}`
        )}`
      )
    );

    expect(spy).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(200);

    const body = (await res.json()) as { title: string; html: string };
    expect(body.title).toBe(xssTitle);
    expect(body.html).not.toContain('<script>');
    expect(body.html).toContain(
      'title="&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;quoted&#39;"'
    );
  });
});

describe('GET /api/v1/activities/[id]/leaderboard', () => {
  it('returns only safe non-PII fields for public leaderboard-enabled activities', async () => {
    const res = await getLeaderboard(
      new Request(`http://localhost:3000/api/v1/activities/${SAMPLE_QUIZ_ID}/leaderboard`),
      { params: Promise.resolve({ id: SAMPLE_QUIZ_ID }) }
    );
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      activityId: string;
      supportsLeaderboard: boolean;
      entries: Array<Record<string, unknown>>;
    };
    expect(body.activityId).toBe(SAMPLE_QUIZ_ID);
    expect(body.supportsLeaderboard).toBe(true);
    expect(body.entries.length).toBeGreaterThan(0);

    for (const entry of body.entries) {
      const keys = Object.keys(entry).sort();
      expect(keys).toEqual([
        'durationMs',
        'maxScore',
        'score',
        'studentName',
        'submittedAt',
      ]);
      for (const forbidden of FORBIDDEN_PII_KEYS) {
        expect(entry).not.toHaveProperty(forbidden);
      }
      expect(typeof entry.studentName).toBe('string');
      expect(String(entry.studentName)).not.toContain('@');
    }
  });

  it('returns supportsLeaderboard: false with empty entries for open classroom tools and 404 for missing activities', async () => {
    const wheelRes = await getLeaderboard(
      new Request(
        `http://localhost:3000/api/v1/activities/${SAMPLE_SPIN_WHEEL_ID}/leaderboard`
      ),
      { params: Promise.resolve({ id: SAMPLE_SPIN_WHEEL_ID }) }
    );
    expect(wheelRes.status).toBe(200);
    const wheelBody = (await wheelRes.json()) as {
      supportsLeaderboard: boolean;
      entries: unknown[];
    };
    expect(wheelBody.supportsLeaderboard).toBe(false);
    expect(wheelBody.entries).toEqual([]);

    const missingRes = await getLeaderboard(
      new Request(`http://localhost:3000/api/v1/activities/${MISSING_ID}/leaderboard`),
      { params: Promise.resolve({ id: MISSING_ID }) }
    );
    expect(missingRes.status).toBe(404);
    expect(missingRes.headers.get('content-type')).toContain('application/problem+json');
  });
});
