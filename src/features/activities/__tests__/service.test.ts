import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { GET as healthGet } from '@/app/api/health/route';
import { GET as tagsGet } from '@/app/api/v1/tags/route';
import {
  createActivity,
  getActivityById,
  getPublicActivityById,
  getTeacherPublicProfile,
  listTags,
  updateActivity,
} from '@/features/activities/service';
import { SAMPLE_ACTIVITIES, SAMPLE_TEACHER_IDS } from '@/features/templates/sample-activities';

describe('activities service & M2 route handlers (offline fallback)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('serves public sample activities offline while hiding private activities from non-owners', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const publicSample = SAMPLE_ACTIVITIES.find((a) => a.visibility === 'public')!;
    const privateSample = SAMPLE_ACTIVITIES.find((a) => a.visibility === 'private')!;

    const loadedPublic = await getPublicActivityById(publicSample.id);
    expect(loadedPublic?.id).toBe(publicSample.id);
    expect(loadedPublic?.title).toBe(publicSample.title);

    const blockedPrivate = await getPublicActivityById(privateSample.id);
    expect(blockedPrivate).toBeNull();

    const blockedByDefault = await getActivityById(privateSample.id);
    expect(blockedByDefault).toBeNull();
  });

  it('returns tags and safe teacher public profiles without exposing email', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const tags = await listTags();
    expect(tags.length).toBeGreaterThanOrEqual(20);

    const teacherProfile = await getTeacherPublicProfile(SAMPLE_TEACHER_IDS.pro);
    expect(teacherProfile).not.toBeNull();
    expect(teacherProfile?.teacher.isVerifiedCreator).toBe(true);
    expect(Object.keys(teacherProfile?.teacher ?? {})).not.toContain('email');
    expect(teacherProfile?.activities.every((a) => a.visibility === 'public')).toBe(true);
  });

  it('rejects mutations with 503 Problem Details when Supabase is unconfigured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    await expect(
      createActivity(SAMPLE_TEACHER_IDS.basic, {
        title: 'Test',
        defaultTemplateKey: 'quiz',
        content: {
          schemaType: 'QUESTION_SET',
          items: [
            {
              id: 'q1',
              prompt: { text: 'Q?' },
              options: [
                { id: 'a', text: 'A', isCorrect: true },
                { id: 'b', text: 'B', isCorrect: false },
              ],
            },
          ],
        },
      })
    ).rejects.toMatchObject({
      problem: {
        status: 503,
        code: 'SUPABASE_UNCONFIGURED',
      },
    });

    await expect(
      updateActivity(SAMPLE_TEACHER_IDS.basic, SAMPLE_ACTIVITIES[0]!.id, {
        title: 'Renamed',
      })
    ).rejects.toMatchObject({
      problem: {
        status: 503,
        code: 'SUPABASE_UNCONFIGURED',
      },
    });
  });

  it('serves /api/health and /api/v1/tags cleanly', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const healthRes = await healthGet();
    expect(healthRes.status).toBe(200);
    const healthBody = (await healthRes.json()) as {
      status: string;
      supabaseConfigured: boolean;
    };
    expect(healthBody.status).toBe('ok');
    expect(healthBody.supabaseConfigured).toBe(false);

    const tagsRes = await tagsGet();
    expect(tagsRes.status).toBe(200);
    const tagsBody = (await tagsRes.json()) as { tags: unknown[] };
    expect(tagsBody.tags.length).toBeGreaterThanOrEqual(20);
  });
});
