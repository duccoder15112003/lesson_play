import * as React from 'react';
import '@testing-library/jest-dom/vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import enCommon from '../../../../messages/en/common.json';
import enCommunity from '../../../../messages/en/community.json';
import viCommon from '../../../../messages/vi/common.json';
import viCommunity from '../../../../messages/vi/community.json';

const mockResolveViewerContext = vi.hoisted(() =>
  vi.fn(async (): Promise<{ userId: string | null; planTier: 'guest' | 'basic' | 'standard' | 'pro' | 'school' }> => ({
    userId: null,
    planTier: 'guest',
  }))
);

vi.mock('server-only', () => ({}));

vi.mock('@/features/player/server-loader', () => ({
  resolveViewerContext: mockResolveViewerContext,
}));

vi.mock('@/i18n/routing', () => ({
  Link: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/community',
}));

import { GET as getCommunity } from '@/app/api/v1/community/route';
import {
  SAMPLE_TAGS,
  SAMPLE_TEACHER_IDS,
} from '@/features/templates/sample-activities';
import { resetInMemoryRateLimits } from '@/lib/rate-limit';
import { CommunityClient } from '../CommunityClient';
import type { CommunitySearchResult, CommunityTagDto } from '../schemas';
import {
  getTeacherProfileWithActivities,
  searchCommunityActivities,
} from '../service';

const TAGS_DTO: CommunityTagDto[] = SAMPLE_TAGS.map((tag) => ({
  id: tag.id,
  slug: tag.slug,
  category: tag.category,
  labelVi: tag.labelVi,
  labelEn: tag.labelEn,
  sortOrder: tag.sortOrder,
}));

function renderWithIntl(ui: React.ReactElement, locale: 'en' | 'vi' = 'en') {
  const messages = {
    common: locale === 'vi' ? viCommon : enCommon,
    community: locale === 'vi' ? viCommunity : enCommunity,
  };
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      {ui}
    </NextIntlClientProvider>
  );
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
  resetInMemoryRateLimits();
  mockResolveViewerContext.mockResolvedValue({ userId: null, planTier: 'guest' });
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe('GET /api/v1/community', () => {
  it('allows Guest search when q is non-empty without subscription gating', async () => {
    mockResolveViewerContext.mockResolvedValue({ userId: null, planTier: 'guest' });

    const req = new Request('https://lessonplay.app/api/v1/community?q=quiz');
    const res = await getCommunity(req);

    expect(res.status).toBe(200);
    const body = (await res.json()) as CommunitySearchResult;
    expect(Array.isArray(body.items)).toBe(true);
  });

  it('allows Basic user accent-insensitive search when q is non-empty', async () => {
    mockResolveViewerContext.mockResolvedValue({
      userId: SAMPLE_TEACHER_IDS.basic,
      planTier: 'basic',
    });

    const req = new Request('https://lessonplay.app/api/v1/community?q=toan');
    const res = await getCommunity(req);

    expect(res.status).toBe(200);
    const body = (await res.json()) as CommunitySearchResult;
    expect(body.items.length).toBeGreaterThanOrEqual(1);
  });

  it('allows Guest browsing when q is empty and excludes private activities and emails', async () => {
    const req = new Request('https://lessonplay.app/api/v1/community?limit=40');
    const res = await getCommunity(req);

    expect(res.status).toBe(200);
    const body = (await res.json()) as CommunitySearchResult;
    expect(body.items.length).toBeGreaterThanOrEqual(40);
    expect(body.limit).toBe(40);

    // Ensure private sample activity (#12) is never exposed
    expect(
      body.items.some((item) => item.id === '30000000-0000-4000-8000-000000000012')
    ).toBe(false);

    // Ensure no author object contains email
    for (const item of body.items) {
      if (item.author) {
        expect('email' in item.author).toBe(false);
      }
    }
  });

  it('allows Standard+ accent-insensitive search across Vietnamese and English samples', async () => {
    mockResolveViewerContext.mockResolvedValue({
      userId: SAMPLE_TEACHER_IDS.standard,
      planTier: 'standard',
    });

    // Unaccented "qua tao" matches "Quả táo" inside sample activity content
    const req = new Request(
      'https://lessonplay.app/api/v1/community?q=qua%20tao'
    );
    const res = await getCommunity(req);

    expect(res.status).toBe(200);
    const body = (await res.json()) as CommunitySearchResult;
    expect(body.items.length).toBeGreaterThanOrEqual(1);
    expect(body.items.some((item) => item.defaultTemplateKey === 'anagram')).toBe(
      true
    );

    // Unaccented "dong vat" matches "Động vật"
    const req2 = new Request(
      'https://lessonplay.app/api/v1/community?q=dong%20vat'
    );
    const res2 = await getCommunity(req2);
    expect(res2.status).toBe(200);
    const body2 = (await res2.json()) as CommunitySearchResult;
    expect(body2.items.length).toBeGreaterThanOrEqual(2);
  });

  it('rejects limit > 40 with 400 VALIDATION_ERROR Problem Details', async () => {
    const req = new Request('https://lessonplay.app/api/v1/community?limit=41');
    const res = await getCommunity(req);

    expect(res.status).toBe(400);
    expect(res.headers.get('content-type')).toContain('application/problem+json');
    const body = (await res.json()) as { code: string };
    expect(body.code).toBe('VALIDATION_ERROR');
  });

  it('enforces 30 req/min rate limit on community search', async () => {
    mockResolveViewerContext.mockResolvedValue({
      userId: SAMPLE_TEACHER_IDS.pro,
      planTier: 'pro',
    });

    for (let i = 0; i < 30; i++) {
      const okRes = await getCommunity(
        new Request(`https://lessonplay.app/api/v1/community?q=quiz`)
      );
      expect(okRes.status).toBe(200);
    }

    const throttledRes = await getCommunity(
      new Request('https://lessonplay.app/api/v1/community?q=quiz')
    );
    expect(throttledRes.status).toBe(429);
    const body = (await throttledRes.json()) as { code: string };
    expect(body.code).toBe('RATE_LIMITED');
  });
});

describe('community service offline fallback', () => {
  it('filters accurately by tag and template', async () => {
    const res = await searchCommunityActivities({
      tag: 'toan-hoc',
      template: 'quiz',
      page: 1,
      limit: 30,
    });

    expect(res.items.length).toBeGreaterThanOrEqual(2);
    for (const item of res.items) {
      expect(item.defaultTemplateKey).toBe('quiz');
      expect(item.tags.some((t) => t.slug === 'toan-hoc')).toBe(true);
    }
  });

  it('returns safe teacher public profile without email and computes totalLikes', async () => {
    const profile = await getTeacherProfileWithActivities(
      SAMPLE_TEACHER_IDS.pro
    );

    expect(profile).not.toBeNull();
    expect(profile?.teacher.isVerifiedCreator).toBe(true);
    expect('email' in (profile?.teacher ?? {})).toBe(false);
    expect(profile?.activities.length).toBeGreaterThan(0);

    const expectedLikes = profile?.activities.reduce(
      (sum, a) => sum + a.likeCount,
      0
    );
    expect(profile?.totalLikes).toBe(expectedLikes);

    const missing = await getTeacherProfileWithActivities('not-a-uuid');
    expect(missing).toBeNull();
  });
});

describe('CommunityClient UI', () => {
  it('renders 4-column grid without promo sidebar and allows guest/basic search directly', async () => {
    const initialData = await searchCommunityActivities({ page: 1, limit: 8 });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => initialData,
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <CommunityClient
        initialData={initialData}
        tags={TAGS_DTO}
        planTier="basic"
        initialFilters={{ q: '', tag: '', template: '', locale: 'all', page: 1 }}
      />
    );

    const grid = screen.getByTestId('community-grid');
    expect(grid).toHaveClass('grid-cols-1', 'sm:grid-cols-2', 'lg:grid-cols-4');
    expect(screen.queryByTestId('community-promo-sidebar')).not.toBeInTheDocument();

    // Verify author link points to /teacher/[id]
    const firstActivity = initialData.items[0]!;
    const card = screen.getByTestId(`community-card-${firstActivity.id}`);
    expect(card).toBeInTheDocument();
    if (firstActivity.author) {
      const teacherLink = card.querySelector(
        `a[href="/teacher/${firstActivity.author.id}"]`
      );
      expect(teacherLink).not.toBeNull();
    }

    // Submitting search as Basic fetches directly without subscription modal
    const input = screen.getByTestId('community-search-input');
    fireEvent.change(input, { target: { value: 'fractions' } });
    fireEvent.click(screen.getByTestId('community-search-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/community?q=fractions')
      );
    });
  });

  it('allows Standard user to search, expand Show all tags, and filter by tag via API', async () => {
    const initialData = await searchCommunityActivities({ page: 1, limit: 8 });
    const mathData = await searchCommunityActivities({
      tag: 'toan-hoc',
      page: 1,
      limit: 30,
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mathData,
    });
    vi.stubGlobal('fetch', fetchMock);

    renderWithIntl(
      <CommunityClient
        initialData={initialData}
        tags={TAGS_DTO}
        planTier="standard"
        initialFilters={{ q: '', tag: '', template: '', locale: 'all', page: 1 }}
      />
    );

    // Topics section hidden until Show all is clicked
    expect(screen.queryByTestId('community-tag-tu-vung')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('community-show-all-tags'));
    expect(screen.getByTestId('community-tag-tu-vung')).toBeInTheDocument();

    // Filter by Mathematics tag
    fireEvent.click(screen.getByTestId('community-tag-toan-hoc'));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/community?tag=toan-hoc')
      );
    });

    // Search submits query to API for Standard tier
    const input = screen.getByTestId('community-search-input');
    fireEvent.change(input, { target: { value: 'toan' } });
    fireEvent.click(screen.getByTestId('community-search-btn'));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('q=toan')
      );
    });
  });
});
