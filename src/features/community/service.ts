import 'server-only';

import { z } from 'zod';
import { isTemplateKey } from '@/features/templates/registry';
import {
  getPublicSampleActivities,
  getSampleTeacherById,
  SAMPLE_TAGS,
  type SampleActivity,
} from '@/features/templates/sample-activities';
import { VisualStyleKeySchema } from '@/features/templates/schemas';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import { type CreateProblemDetailsOptions } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Database } from '@/lib/supabase/types';
import {
  COMMUNITY_DEFAULT_LIMIT,
  COMMUNITY_MAX_LIMIT,
  CommunitySearchParamsSchema,
  normalizeSearchText,
  type CommunityActivityItem,
  type CommunityAuthorDto,
  type CommunitySearchResult,
  type CommunityTagDto,
  type TeacherProfileWithActivities,
} from './schemas';

export class CommunityServiceError extends Error {
  public readonly problem: CreateProblemDetailsOptions;

  constructor(problem: CreateProblemDetailsOptions) {
    super(problem.detail);
    this.name = 'CommunityServiceError';
    this.problem = problem;
  }
}

export interface SearchCommunityInput {
  q?: string;
  tag?: string;
  template?: string;
  locale?: 'all' | 'vi' | 'en';
  page?: number;
  limit?: number;
}

type ActivityRow = Database['public']['Tables']['activities']['Row'];
type TagRow = Database['public']['Tables']['tags']['Row'];
type PublicProfileRow = Database['public']['Views']['public_profiles']['Row'];

const UuidSchema = z.string().uuid();

function mapSampleTag(slug: string): CommunityTagDto | null {
  const tag = SAMPLE_TAGS.find((t) => t.slug === slug);
  if (!tag) {
    return null;
  }
  return {
    id: tag.id,
    slug: tag.slug,
    category: tag.category,
    labelVi: tag.labelVi,
    labelEn: tag.labelEn,
    sortOrder: tag.sortOrder,
  };
}

function mapSampleActivityToItem(sample: SampleActivity): CommunityActivityItem {
  const teacher = getSampleTeacherById(sample.ownerId);
  const tags = sample.tagSlugs
    .map(mapSampleTag)
    .filter((t): t is CommunityTagDto => t !== null);

  return {
    id: sample.id,
    title: sample.title,
    slug: sample.slug,
    instruction: sample.instruction,
    defaultTemplateKey: sample.defaultTemplateKey,
    defaultVisualStyleKey: sample.defaultVisualStyleKey,
    locale: sample.locale,
    likeCount: sample.likeCount,
    playCount: sample.playCount,
    tags,
    author: teacher
      ? {
          id: teacher.id,
          displayName: teacher.displayName,
          avatarUrl: null,
          isVerifiedCreator: teacher.isVerifiedCreator,
          createdAt: sample.createdAt,
        }
      : {
          id: sample.ownerId,
          displayName: sample.authorName,
          avatarUrl: null,
          isVerifiedCreator: sample.authorVerified,
          createdAt: sample.createdAt,
        },
    createdAt: sample.createdAt,
  };
}

function mapTagRow(row: TagRow): CommunityTagDto {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    labelVi: row.label_vi,
    labelEn: row.label_en,
    sortOrder: row.sort_order,
  };
}

function mapPublicProfileRow(row: PublicProfileRow): CommunityAuthorDto {
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    isVerifiedCreator: row.is_verified_creator,
    createdAt: row.created_at,
  };
}

function mapActivityRowToItem(
  row: ActivityRow,
  tags: CommunityTagDto[],
  author: CommunityAuthorDto | null
): CommunityActivityItem {
  const templateKey = isTemplateKey(row.default_template_key)
    ? row.default_template_key
    : 'quiz';
  const parsedStyle = VisualStyleKeySchema.safeParse(
    row.default_visual_style_key
  );

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    instruction: row.instruction,
    defaultTemplateKey: templateKey,
    defaultVisualStyleKey: parsedStyle.success ? parsedStyle.data : 'classic',
    locale: row.locale,
    likeCount: row.like_count,
    playCount: row.play_count,
    tags,
    author,
    createdAt: row.created_at,
  };
}

function buildSampleSearchHaystack(sample: SampleActivity): string {
  const tagLabels = sample.tagSlugs
    .map((slug) => SAMPLE_TAGS.find((t) => t.slug === slug))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .flatMap((t) => [t.slug, t.labelVi, t.labelEn]);

  return normalizeSearchText(
    [
      sample.title,
      sample.instruction,
      sample.authorName,
      ...tagLabels,
      JSON.stringify(sample.content),
    ].join(' ')
  );
}

function searchSampleActivities(input: {
  q: string;
  tag: string;
  template: string;
  locale: 'all' | 'vi' | 'en';
  page: number;
  limit: number;
}): CommunitySearchResult {
  const normalizedQ = normalizeSearchText(input.q);
  const queryTokens =
    normalizedQ.length > 0
      ? normalizedQ.split(/\s+/).filter((t) => t.length > 0)
      : [];

  const filtered = getPublicSampleActivities()
    .filter((sample) => {
      if (input.tag && !sample.tagSlugs.includes(input.tag)) {
        return false;
      }
      if (input.template && sample.defaultTemplateKey !== input.template) {
        return false;
      }
      if (input.locale !== 'all' && sample.locale !== input.locale) {
        return false;
      }
      if (queryTokens.length > 0) {
        const haystack = buildSampleSearchHaystack(sample);
        return queryTokens.every((token) => haystack.includes(token));
      }
      return true;
    })
    .sort((a, b) => {
      if (b.likeCount !== a.likeCount) {
        return b.likeCount - a.likeCount;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / input.limit);
  const start = (input.page - 1) * input.limit;
  const pageItems = filtered
    .slice(start, start + input.limit)
    .map(mapSampleActivityToItem);

  return {
    items: pageItems,
    total,
    page: input.page,
    limit: input.limit,
    totalPages,
  };
}

async function hydrateCommunityActivities(
  rows: readonly ActivityRow[]
): Promise<CommunityActivityItem[]> {
  if (rows.length === 0) {
    return [];
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return [];
  }

  const activityIds = rows.map((r) => r.id);
  const ownerIds = [...new Set(rows.map((r) => r.owner_id))];

  // Query public_profiles view (never profiles table / never email)
  const [tagLinksRes, profilesRes] = await Promise.all([
    supabase
      .from('activity_tags')
      .select('activity_id, tags(*)')
      .in('activity_id', activityIds),
    supabase
      .from('public_profiles')
      .select('id, display_name, avatar_url, is_verified_creator, created_at')
      .in('id', ownerIds),
  ]);

  const tagsByActivity = new Map<string, CommunityTagDto[]>();
  for (const link of tagLinksRes.data ?? []) {
    const joinedTag = link.tags as unknown as TagRow | null;
    if (!joinedTag) {
      continue;
    }
    const existing = tagsByActivity.get(link.activity_id) ?? [];
    existing.push(mapTagRow(joinedTag));
    tagsByActivity.set(link.activity_id, existing);
  }

  const profileById = new Map<string, CommunityAuthorDto>();
  for (const profile of profilesRes.data ?? []) {
    profileById.set(profile.id, mapPublicProfileRow(profile));
  }

  return rows.map((row) =>
    mapActivityRowToItem(
      row,
      tagsByActivity.get(row.id) ?? [],
      profileById.get(row.owner_id) ?? null
    )
  );
}

/**
 * Searches public community activities with Postgres `search_vector` FTS (`simple` + `unaccent`),
 * tag/template/locale filtering, and safe `public_profiles` joins.
 * Falls back cleanly to accent-insensitive filtering on `SAMPLE_ACTIVITIES` when Supabase is unconfigured.
 */
export async function searchCommunityActivities(
  rawInput: SearchCommunityInput = {}
): Promise<CommunitySearchResult> {
  const parsed = CommunitySearchParamsSchema.safeParse({
    q: rawInput.q ?? '',
    tag: rawInput.tag ?? '',
    template: rawInput.template ?? '',
    locale: rawInput.locale ?? 'all',
    page: rawInput.page ?? 1,
    limit: rawInput.limit ?? COMMUNITY_DEFAULT_LIMIT,
  });

  if (!parsed.success) {
    throw new CommunityServiceError({
      slug: 'validation-error',
      title: 'Invalid community search parameters',
      status: 400,
      detail: 'One or more community query parameters are invalid.',
      code: 'VALIDATION_ERROR',
    });
  }

  const params = parsed.data;
  const clampedLimit = Math.min(COMMUNITY_MAX_LIMIT, Math.max(1, params.limit));

  if (!isSupabaseConfigured()) {
    return searchSampleActivities({
      ...params,
      limit: clampedLimit,
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return searchSampleActivities({
      ...params,
      limit: clampedLimit,
    });
  }

  let taggedActivityIds: string[] | null = null;
  if (params.tag) {
    const { data: tagRow, error: tagErr } = await supabase
      .from('tags')
      .select('id')
      .eq('slug', params.tag)
      .maybeSingle();

    if (tagErr) {
      logger.error('Failed to look up community tag', { errorCode: tagErr.code });
      throw new CommunityServiceError({
        slug: 'community-search-failed',
        title: 'Community search failed',
        status: 500,
        detail: 'Could not filter community activities by tag.',
        code: 'COMMUNITY_SEARCH_FAILED',
      });
    }

    if (!tagRow) {
      return {
        items: [],
        total: 0,
        page: params.page,
        limit: clampedLimit,
        totalPages: 0,
      };
    }

    const { data: links, error: linkErr } = await supabase
      .from('activity_tags')
      .select('activity_id')
      .eq('tag_id', tagRow.id);

    if (linkErr) {
      logger.error('Failed to query activity_tags', { errorCode: linkErr.code });
      throw new CommunityServiceError({
        slug: 'community-search-failed',
        title: 'Community search failed',
        status: 500,
        detail: 'Could not filter community activities by tag.',
        code: 'COMMUNITY_SEARCH_FAILED',
      });
    }

    taggedActivityIds = (links ?? []).map((l) => l.activity_id);
    if (taggedActivityIds.length === 0) {
      return {
        items: [],
        total: 0,
        page: params.page,
        limit: clampedLimit,
        totalPages: 0,
      };
    }
  }

  const from = (params.page - 1) * clampedLimit;
  const to = from + clampedLimit - 1;

  let query = supabase
    .from('activities')
    .select('*', { count: 'exact' })
    .eq('visibility', 'public');

  if (taggedActivityIds !== null) {
    query = query.in('id', taggedActivityIds);
  }
  if (params.template) {
    query = query.eq('default_template_key', params.template);
  }
  if (params.locale !== 'all') {
    query = query.eq('locale', params.locale);
  }

  const normalizedQ = normalizeSearchText(params.q);
  if (normalizedQ.length > 0) {
    query = query.textSearch('search_vector', normalizedQ, {
      type: 'websearch',
      config: 'simple',
    });
  }

  const { data: rows, count, error } = await query
    .order('like_count', { ascending: false })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    logger.error('Failed to search community activities', {
      errorCode: error.code,
    });
    throw new CommunityServiceError({
      slug: 'community-search-failed',
      title: 'Community search failed',
      status: 500,
      detail: 'Could not search public community activities.',
      code: 'COMMUNITY_SEARCH_FAILED',
    });
  }

  const items = await hydrateCommunityActivities(rows ?? []);
  const total = count ?? items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / clampedLimit);

  return {
    items,
    total,
    page: params.page,
    limit: clampedLimit,
    totalPages,
  };
}

/**
 * Fetches a teacher's safe public profile (`public_profiles`, zero `email` exposure)
 * along with their `'public'` activities and aggregated like/play totals.
 */
export async function getTeacherProfileWithActivities(
  teacherId: string
): Promise<TeacherProfileWithActivities | null> {
  if (!UuidSchema.safeParse(teacherId).success) {
    return null;
  }

  if (!isSupabaseConfigured()) {
    const sampleTeacher = getSampleTeacherById(teacherId);
    if (!sampleTeacher) {
      return null;
    }

    const publicSamples = getPublicSampleActivities()
      .filter((a) => a.ownerId === sampleTeacher.id)
      .sort((a, b) => {
        if (b.likeCount !== a.likeCount) {
          return b.likeCount - a.likeCount;
        }
        return b.createdAt.localeCompare(a.createdAt);
      });

    const activities = publicSamples.map(mapSampleActivityToItem);
    const totalLikes = activities.reduce((sum, item) => sum + item.likeCount, 0);
    const totalPlays = activities.reduce((sum, item) => sum + item.playCount, 0);

    return {
      teacher: {
        id: sampleTeacher.id,
        displayName: sampleTeacher.displayName,
        avatarUrl: null,
        isVerifiedCreator: sampleTeacher.isVerifiedCreator,
        createdAt: publicSamples[0]?.createdAt ?? '2026-11-01T08:00:00.000Z',
      },
      activities,
      totalLikes,
      totalPlays,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const { data: profileRow, error: profileErr } = await supabase
    .from('public_profiles')
    .select('id, display_name, avatar_url, is_verified_creator, created_at')
    .eq('id', teacherId)
    .maybeSingle();

  if (profileErr || !profileRow) {
    return null;
  }

  const { data: activityRows, error: actErr } = await supabase
    .from('activities')
    .select('*')
    .eq('owner_id', teacherId)
    .eq('visibility', 'public')
    .order('like_count', { ascending: false })
    .order('created_at', { ascending: false });

  if (actErr) {
    logger.error('Failed to load teacher public activities', {
      teacherId,
      errorCode: actErr.code,
    });
    throw new CommunityServiceError({
      slug: 'teacher-activities-failed',
      title: 'Failed to load teacher activities',
      status: 500,
      detail: 'Could not retrieve public activities for this teacher.',
      code: 'TEACHER_ACTIVITIES_FAILED',
    });
  }

  const activities = await hydrateCommunityActivities(activityRows ?? []);
  const totalLikes = activities.reduce((sum, item) => sum + item.likeCount, 0);
  const totalPlays = activities.reduce((sum, item) => sum + item.playCount, 0);

  return {
    teacher: mapPublicProfileRow(profileRow),
    activities,
    totalLikes,
    totalPlays,
  };
}
