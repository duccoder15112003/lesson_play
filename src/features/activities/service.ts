import 'server-only';

import { z } from 'zod';
import {
  getTemplateByKey,
  isTemplateKey,
  type TemplateKey,
} from '@/features/templates/registry';
import {
  getPublicSampleActivities,
  getSampleActivityById,
  getSampleTeacherById,
  SAMPLE_TAGS,
} from '@/features/templates/sample-activities';
import {
  ActivitySettingsSchema,
  ContentJSONSchema,
  DEFAULT_ACTIVITY_SETTINGS,
  FontKeySchema,
  VisibilitySchema,
  VisualStyleKeySchema,
  type ActivitySettings,
  type ContentJSON,
  type FontKey,
  type SchemaType,
  type Visibility,
  type VisualStyleKey,
} from '@/features/templates/schemas';
import {
  can,
  hasAdvancedSettings,
  type PlanTier,
} from '@/lib/entitlements';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import { type CreateProblemDetailsOptions } from '@/lib/problem-details';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Database, Json } from '@/lib/supabase/types';
import { slugify } from '@/lib/utils';

export class ActivityServiceError extends Error {
  public readonly problem: CreateProblemDetailsOptions;

  constructor(problem: CreateProblemDetailsOptions) {
    super(problem.detail);
    this.name = 'ActivityServiceError';
    this.problem = problem;
  }
}

export interface TagDto {
  id: string;
  slug: string;
  category: 'age' | 'subject' | 'topic';
  labelVi: string;
  labelEn: string;
  sortOrder: number;
}

export interface PublicTeacherDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  isVerifiedCreator: boolean;
  createdAt: string;
}

export interface ActivityDto {
  id: string;
  ownerId: string;
  folderId: string | null;
  forkedFromId: string | null;
  title: string;
  slug: string;
  instruction: string;
  schemaType: SchemaType;
  content: ContentJSON;
  defaultTemplateKey: TemplateKey;
  defaultVisualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  settings: ActivitySettings;
  visibility: Visibility;
  locale: 'vi' | 'en';
  likeCount: number;
  playCount: number;
  tags: TagDto[];
  author: PublicTeacherDto | null;
  createdAt: string;
  updatedAt: string;
}

export const CreateActivityInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  instruction: z.string().trim().max(300).default(''),
  content: ContentJSONSchema,
  defaultTemplateKey: z
    .string()
    .refine(isTemplateKey, { message: 'Unknown template key' }),
  defaultVisualStyleKey: VisualStyleKeySchema.default('classic'),
  fontKey: FontKeySchema.default('default'),
  settings: ActivitySettingsSchema.default(DEFAULT_ACTIVITY_SETTINGS),
  folderId: z.string().uuid().nullable().optional(),
  visibility: VisibilitySchema.default('private'),
  locale: z.enum(['vi', 'en']).default('vi'),
  tagIds: z.array(z.string().uuid()).max(10).default([]),
});

export type CreateActivityInput = z.infer<typeof CreateActivityInputSchema>;

export const UpdateActivityInputSchema = z.object({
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
  contentJson: ContentJSONSchema.optional(),
});

export type UpdateActivityInput = z.infer<typeof UpdateActivityInputSchema>;

export interface ListUserActivitiesFilters {
  visibility?: 'all' | 'private' | 'public' | 'saved';
  folderId?: string | null;
  q?: string;
}

function serviceUnavailableError(): ActivityServiceError {
  return new ActivityServiceError({
    slug: 'service-unavailable',
    title: 'Database service unavailable',
    status: 503,
    detail:
      'Supabase is not configured in this environment. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.',
    code: 'SUPABASE_UNCONFIGURED',
  });
}

function isQuotaTriggerError(message: string, code?: string): boolean {
  return (
    code === '42501' ||
    message.includes('BASIC_QUOTA_EXCEEDED')
  );
}

function mapSampleTag(slug: string): TagDto | null {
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

function mapSampleActivityToDto(
  sample: NonNullable<ReturnType<typeof getSampleActivityById>>
): ActivityDto {
  const teacher = getSampleTeacherById(sample.ownerId);
  const tags = sample.tagSlugs
    .map(mapSampleTag)
    .filter((t): t is TagDto => t !== null);

  return {
    id: sample.id,
    ownerId: sample.ownerId,
    folderId: null,
    forkedFromId: null,
    title: sample.title,
    slug: sample.slug,
    instruction: sample.instruction,
    schemaType: sample.schemaType,
    content: sample.content,
    defaultTemplateKey: sample.defaultTemplateKey,
    defaultVisualStyleKey: sample.defaultVisualStyleKey,
    fontKey: sample.fontKey,
    settings: sample.settings,
    visibility: sample.visibility,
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
      : null,
    createdAt: sample.createdAt,
    updatedAt: sample.createdAt,
  };
}

type ActivityRow = Database['public']['Tables']['activities']['Row'];
type TagRow = Database['public']['Tables']['tags']['Row'];
type PublicProfileRow = Database['public']['Views']['public_profiles']['Row'];

function mapActivityRowToDto(
  row: ActivityRow,
  tags: TagDto[],
  author: PublicTeacherDto | null
): ActivityDto {
  const parsedContent = ContentJSONSchema.safeParse(row.content_json);
  if (!parsedContent.success) {
    throw new ActivityServiceError({
      slug: 'invalid-activity-content',
      title: 'Invalid activity content',
      status: 500,
      detail: 'Stored activity content failed schema validation.',
      code: 'INVALID_CONTENT_JSON',
    });
  }

  const parsedSettings = ActivitySettingsSchema.safeParse(row.settings_json);
  const settings = parsedSettings.success
    ? parsedSettings.data
    : { ...DEFAULT_ACTIVITY_SETTINGS };

  const templateKey = isTemplateKey(row.default_template_key)
    ? row.default_template_key
    : 'quiz';
  const visualStyle = VisualStyleKeySchema.safeParse(row.default_visual_style_key);

  return {
    id: row.id,
    ownerId: row.owner_id,
    folderId: row.folder_id,
    forkedFromId: row.forked_from_id,
    title: row.title,
    slug: row.slug,
    instruction: row.instruction,
    schemaType: parsedContent.data.schemaType,
    content: parsedContent.data,
    defaultTemplateKey: templateKey,
    defaultVisualStyleKey: visualStyle.success ? visualStyle.data : 'classic',
    fontKey: row.font_key,
    settings,
    visibility: row.visibility,
    locale: row.locale,
    likeCount: row.like_count,
    playCount: row.play_count,
    tags,
    author,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTagRow(row: TagRow): TagDto {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    labelVi: row.label_vi,
    labelEn: row.label_en,
    sortOrder: row.sort_order,
  };
}

function mapPublicProfileRow(row: PublicProfileRow): PublicTeacherDto {
  return {
    id: row.id,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    isVerifiedCreator: row.is_verified_creator,
    createdAt: row.created_at,
  };
}

async function hydrateActivities(
  rows: readonly ActivityRow[]
): Promise<ActivityDto[]> {
  if (rows.length === 0) {
    return [];
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const activityIds = rows.map((r) => r.id);
  const ownerIds = [...new Set(rows.map((r) => r.owner_id))];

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

  const tagsByActivity = new Map<string, TagDto[]>();
  for (const link of tagLinksRes.data ?? []) {
    const joinedTag = link.tags as unknown as TagRow | null;
    if (!joinedTag) {
      continue;
    }
    const existing = tagsByActivity.get(link.activity_id) ?? [];
    existing.push(mapTagRow(joinedTag));
    tagsByActivity.set(link.activity_id, existing);
  }

  const profileById = new Map<string, PublicTeacherDto>();
  for (const profile of profilesRes.data ?? []) {
    profileById.set(profile.id, mapPublicProfileRow(profile));
  }

  return rows.map((row) =>
    mapActivityRowToDto(
      row,
      tagsByActivity.get(row.id) ?? [],
      profileById.get(row.owner_id) ?? null
    )
  );
}

async function getUserPlanAndActivityCount(
  userId: string
): Promise<{ planTier: PlanTier; activityCount: number }> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const [profileRes, countRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('plan_tier')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('activities')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', userId),
  ]);

  if (profileRes.error || !profileRes.data) {
    throw new ActivityServiceError({
      slug: 'profile-not-found',
      title: 'User profile not found',
      status: 403,
      detail: 'Authenticated user profile does not exist.',
      code: 'PROFILE_NOT_FOUND',
    });
  }

  return {
    planTier: profileRes.data.plan_tier,
    activityCount: countRes.count ?? 0,
  };
}

export async function getActivityById(
  activityId: string,
  viewerUserId?: string
): Promise<ActivityDto | null> {
  if (!isSupabaseConfigured()) {
    const sample = getSampleActivityById(activityId);
    if (!sample) {
      return null;
    }
    if (sample.visibility === 'private' && viewerUserId !== sample.ownerId) {
      return null;
    }
    return mapSampleActivityToDto(sample);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('id', activityId)
    .maybeSingle();

  if (error) {
    logger.error('Failed to fetch activity by id', {
      activityId,
      errorCode: error.code,
    });
    throw new ActivityServiceError({
      slug: 'activity-fetch-failed',
      title: 'Failed to load activity',
      status: 500,
      detail: 'Could not retrieve the requested activity.',
      code: 'ACTIVITY_FETCH_FAILED',
    });
  }

  if (!data) {
    return null;
  }

  if (data.visibility === 'private' && data.owner_id !== viewerUserId) {
    return null;
  }

  const hydrated = await hydrateActivities([data]);
  return hydrated[0] ?? null;
}

export async function getPublicActivityById(
  activityId: string
): Promise<ActivityDto | null> {
  if (!isSupabaseConfigured()) {
    const sample = getSampleActivityById(activityId);
    if (!sample || sample.visibility === 'private') {
      return null;
    }
    return mapSampleActivityToDto(sample);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('id', activityId)
    .in('visibility', ['public', 'unlisted'])
    .maybeSingle();

  if (error) {
    logger.error('Failed to fetch public activity', {
      activityId,
      errorCode: error.code,
    });
    return null;
  }

  if (!data) {
    return null;
  }

  const hydrated = await hydrateActivities([data]);
  return hydrated[0] ?? null;
}

export async function listUserActivities(
  userId: string,
  filters: ListUserActivitiesFilters = {}
): Promise<ActivityDto[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  if (filters.visibility === 'saved') {
    const { data: bookmarkRows, error: bmErr } = await supabase
      .from('bookmarks')
      .select('activity_id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (bmErr) {
      throw new ActivityServiceError({
        slug: 'bookmarks-fetch-failed',
        title: 'Failed to load saved activities',
        status: 500,
        detail: 'Could not load bookmarked activities.',
        code: 'BOOKMARKS_FETCH_FAILED',
      });
    }

    const ids = (bookmarkRows ?? []).map((b) => b.activity_id);
    if (ids.length === 0) {
      return [];
    }

    const { data: savedRows, error: savedErr } = await supabase
      .from('activities')
      .select('*')
      .in('id', ids)
      .order('updated_at', { ascending: false });

    if (savedErr) {
      throw new ActivityServiceError({
        slug: 'activities-fetch-failed',
        title: 'Failed to load activities',
        status: 500,
        detail: 'Could not load saved activity records.',
        code: 'ACTIVITIES_FETCH_FAILED',
      });
    }

    const hydrated = await hydrateActivities(savedRows ?? []);
    if (!filters.q || filters.q.trim().length === 0) {
      return hydrated;
    }
    const needle = filters.q.trim().toLowerCase();
    return hydrated.filter((a) => a.title.toLowerCase().includes(needle));
  }

  let query = supabase
    .from('activities')
    .select('*')
    .eq('owner_id', userId)
    .order('updated_at', { ascending: false });

  if (filters.visibility === 'private' || filters.visibility === 'public') {
    query = query.eq('visibility', filters.visibility);
  }
  if (filters.folderId !== undefined) {
    if (filters.folderId === null) {
      query = query.is('folder_id', null);
    } else {
      query = query.eq('folder_id', filters.folderId);
    }
  }
  if (filters.q && filters.q.trim().length > 0) {
    query = query.ilike('title', `%${filters.q.trim()}%`);
  }

  const { data, error } = await query;
  if (error) {
    throw new ActivityServiceError({
      slug: 'activities-fetch-failed',
      title: 'Failed to load activities',
      status: 500,
      detail: 'Could not query your activities.',
      code: 'ACTIVITIES_FETCH_FAILED',
    });
  }

  return hydrateActivities(data ?? []);
}

export async function createActivity(
  userId: string,
  rawInput: unknown
): Promise<ActivityDto> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const parsed = CreateActivityInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ActivityServiceError({
      slug: 'validation-error',
      title: 'Invalid activity payload',
      status: 400,
      detail: 'Activity data did not pass schema validation.',
      code: 'VALIDATION_ERROR',
    });
  }
  const input = parsed.data;

  const template = getTemplateByKey(input.defaultTemplateKey);
  if (!template) {
    throw new ActivityServiceError({
      slug: 'invalid-template',
      title: 'Unsupported template',
      status: 400,
      detail: 'Selected template does not exist.',
      code: 'INVALID_TEMPLATE',
    });
  }

  if (input.visibility === 'public' && input.tagIds.length === 0) {
    throw new ActivityServiceError({
      slug: 'tags-required-for-public',
      title: 'Tags required for public visibility',
      status: 400,
      detail: 'Select at least one tag before publishing an activity.',
      code: 'PUBLIC_TAGS_REQUIRED',
    });
  }

  const { planTier, activityCount } = await getUserPlanAndActivityCount(userId);

  const createDecision = can(planTier, 'activity:create', {
    currentActivityCount: activityCount,
  });
  if (!createDecision.allowed) {
    throw new ActivityServiceError({
      slug: 'quota-exceeded',
      title: 'Activity quota exceeded',
      status: 403,
      detail:
        'Basic accounts can create up to 3 activities. Upgrade to Standard for unlimited activities.',
      code: createDecision.reason ?? 'QUOTA_EXCEEDED',
    });
  }

  const templateDecision = can(planTier, 'activity:use_template', {
    templateTier: template.tier,
  });
  if (!templateDecision.allowed) {
    throw new ActivityServiceError({
      slug: 'pro-required',
      title: 'Pro template required',
      status: 403,
      detail: 'This template requires a Pro subscription.',
      code: templateDecision.reason ?? 'PRO_REQUIRED',
    });
  }

  if (hasAdvancedSettings(input.settings)) {
    const advDecision = can(planTier, 'activity:configure_advanced_settings');
    if (!advDecision.allowed) {
      throw new ActivityServiceError({
        slug: 'subscription-required',
        title: 'Subscription required for advanced settings',
        status: 403,
        detail:
          'Countdown timer, lives, and anti-cheat tab blur require Standard or Pro.',
        code: advDecision.reason ?? 'SUBSCRIPTION_REQUIRED',
      });
    }
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: inserted, error: insertError } = await supabase
    .from('activities')
    .insert({
      owner_id: userId,
      folder_id: input.folderId ?? null,
      title: input.title,
      slug: slugify(input.title),
      instruction: input.instruction,
      schema_type: input.content.schemaType,
      content_json: input.content as unknown as Json,
      default_template_key: template.key,
      default_visual_style_key: input.defaultVisualStyleKey,
      font_key: input.fontKey,
      settings_json: input.settings as unknown as Json,
      visibility: input.visibility,
      locale: input.locale,
    })
    .select('*')
    .single();

  if (insertError || !inserted) {
    if (
      insertError &&
      isQuotaTriggerError(insertError.message, insertError.code)
    ) {
      throw new ActivityServiceError({
        slug: 'quota-exceeded',
        title: 'Activity quota exceeded',
        status: 403,
        detail:
          'Basic accounts can create up to 3 activities. Upgrade to Standard for unlimited activities.',
        code: 'QUOTA_EXCEEDED',
      });
    }

    logger.error('Failed to insert activity', {
      errorCode: insertError?.code ?? 'unknown',
    });
    throw new ActivityServiceError({
      slug: 'activity-create-failed',
      title: 'Failed to create activity',
      status: 500,
      detail: 'Could not save the new activity.',
      code: 'ACTIVITY_CREATE_FAILED',
    });
  }

  if (input.tagIds.length > 0) {
    const uniqueTagIds = [...new Set(input.tagIds)];
    const { error: tagErr } = await supabase.from('activity_tags').insert(
      uniqueTagIds.map((tagId) => ({
        activity_id: inserted.id,
        tag_id: tagId,
      }))
    );
    if (tagErr) {
      logger.warn('Failed to attach tags during createActivity', {
        activityId: inserted.id,
        errorCode: tagErr.code,
      });
    }
  }

  const hydrated = await hydrateActivities([inserted]);
  const created = hydrated[0];
  if (!created) {
    throw new ActivityServiceError({
      slug: 'activity-create-failed',
      title: 'Failed to load created activity',
      status: 500,
      detail: 'Activity was created but could not be hydrated.',
      code: 'ACTIVITY_HYDRATE_FAILED',
    });
  }
  return created;
}

export async function updateActivity(
  userId: string,
  activityId: string,
  rawInput: unknown
): Promise<ActivityDto> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const parsed = UpdateActivityInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ActivityServiceError({
      slug: 'validation-error',
      title: 'Invalid activity update payload',
      status: 400,
      detail: 'Update data did not pass schema validation.',
      code: 'VALIDATION_ERROR',
    });
  }
  const input = parsed.data;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: existing, error: fetchError } = await supabase
    .from('activities')
    .select('*')
    .eq('id', activityId)
    .maybeSingle();

  if (fetchError) {
    throw new ActivityServiceError({
      slug: 'activity-fetch-failed',
      title: 'Failed to load activity',
      status: 500,
      detail: 'Could not load activity for update.',
      code: 'ACTIVITY_FETCH_FAILED',
    });
  }
  if (!existing) {
    throw new ActivityServiceError({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'The requested activity does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (existing.owner_id !== userId) {
    throw new ActivityServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the activity owner can modify this activity.',
      code: 'FORBIDDEN',
    });
  }

  const { planTier } = await getUserPlanAndActivityCount(userId);

  if (input.defaultTemplateKey !== undefined) {
    const targetTemplate = getTemplateByKey(input.defaultTemplateKey);
    if (!targetTemplate) {
      throw new ActivityServiceError({
        slug: 'invalid-template',
        title: 'Unsupported template',
        status: 400,
        detail: 'Selected template does not exist.',
        code: 'INVALID_TEMPLATE',
      });
    }
    const tplDecision = can(planTier, 'activity:use_template', {
      templateTier: targetTemplate.tier,
    });
    if (!tplDecision.allowed) {
      throw new ActivityServiceError({
        slug: 'pro-required',
        title: 'Pro template required',
        status: 403,
        detail: 'This template requires a Pro subscription.',
        code: tplDecision.reason ?? 'PRO_REQUIRED',
      });
    }
  }

  if (input.settingsJson !== undefined && hasAdvancedSettings(input.settingsJson)) {
    const advDecision = can(planTier, 'activity:configure_advanced_settings');
    if (!advDecision.allowed) {
      throw new ActivityServiceError({
        slug: 'subscription-required',
        title: 'Subscription required for advanced settings',
        status: 403,
        detail:
          'Countdown timer, lives, and anti-cheat tab blur require Standard or Pro.',
        code: advDecision.reason ?? 'SUBSCRIPTION_REQUIRED',
      });
    }
  }

  if (input.visibility === 'public') {
    let effectiveTagCount = input.tagIds?.length;
    if (effectiveTagCount === undefined) {
      const { count } = await supabase
        .from('activity_tags')
        .select('tag_id', { count: 'exact', head: true })
        .eq('activity_id', activityId);
      effectiveTagCount = count ?? 0;
    }
    if (effectiveTagCount < 1) {
      throw new ActivityServiceError({
        slug: 'tags-required-for-public',
        title: 'Tags required for public visibility',
        status: 400,
        detail: 'Select at least one tag before publishing an activity.',
        code: 'PUBLIC_TAGS_REQUIRED',
      });
    }
  }

  const updatePatch: Database['public']['Tables']['activities']['Update'] = {};
  if (input.title !== undefined) {
    updatePatch.title = input.title;
    updatePatch.slug = slugify(input.title);
  }
  if (input.instruction !== undefined) {
    updatePatch.instruction = input.instruction;
  }
  if (input.folderId !== undefined) {
    updatePatch.folder_id = input.folderId;
  }
  if (input.visibility !== undefined) {
    updatePatch.visibility = input.visibility;
  }
  if (input.defaultTemplateKey !== undefined) {
    updatePatch.default_template_key = input.defaultTemplateKey;
  }
  if (input.defaultVisualStyleKey !== undefined) {
    updatePatch.default_visual_style_key = input.defaultVisualStyleKey;
  }
  if (input.fontKey !== undefined) {
    updatePatch.font_key = input.fontKey;
  }
  if (input.settingsJson !== undefined) {
    updatePatch.settings_json = input.settingsJson as unknown as Json;
  }
  if (input.contentJson !== undefined) {
    updatePatch.schema_type = input.contentJson.schemaType;
    updatePatch.content_json = input.contentJson as unknown as Json;
  }

  let updatedRow: ActivityRow = existing;
  if (Object.keys(updatePatch).length > 0) {
    const { data: updated, error: updateError } = await supabase
      .from('activities')
      .update(updatePatch)
      .eq('id', activityId)
      .eq('owner_id', userId)
      .select('*')
      .single();

    if (updateError || !updated) {
      throw new ActivityServiceError({
        slug: 'activity-update-failed',
        title: 'Failed to update activity',
        status: 500,
        detail: 'Could not persist activity updates.',
        code: 'ACTIVITY_UPDATE_FAILED',
      });
    }
    updatedRow = updated;
  }

  if (input.tagIds !== undefined) {
    const { error: delErr } = await supabase
      .from('activity_tags')
      .delete()
      .eq('activity_id', activityId);
    if (delErr) {
      throw new ActivityServiceError({
        slug: 'activity-tags-update-failed',
        title: 'Failed to update activity tags',
        status: 500,
        detail: 'Could not update tags for this activity.',
        code: 'ACTIVITY_TAGS_UPDATE_FAILED',
      });
    }

    const uniqueTagIds = [...new Set(input.tagIds)];
    if (uniqueTagIds.length > 0) {
      const { error: insErr } = await supabase.from('activity_tags').insert(
        uniqueTagIds.map((tagId) => ({
          activity_id: activityId,
          tag_id: tagId,
        }))
      );
      if (insErr) {
        throw new ActivityServiceError({
          slug: 'activity-tags-update-failed',
          title: 'Failed to update activity tags',
          status: 500,
          detail: 'Could not attach new tags to this activity.',
          code: 'ACTIVITY_TAGS_UPDATE_FAILED',
        });
      }
    }
  }

  const hydrated = await hydrateActivities([updatedRow]);
  const dto = hydrated[0];
  if (!dto) {
    throw new ActivityServiceError({
      slug: 'activity-update-failed',
      title: 'Failed to load updated activity',
      status: 500,
      detail: 'Activity updated but could not be hydrated.',
      code: 'ACTIVITY_HYDRATE_FAILED',
    });
  }
  return dto;
}

export async function deleteActivity(
  userId: string,
  activityId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: existing, error: fetchError } = await supabase
    .from('activities')
    .select('id, owner_id')
    .eq('id', activityId)
    .maybeSingle();

  if (fetchError) {
    throw new ActivityServiceError({
      slug: 'activity-delete-failed',
      title: 'Failed to delete activity',
      status: 500,
      detail: 'Could not verify activity ownership.',
      code: 'ACTIVITY_DELETE_FAILED',
    });
  }
  if (!existing) {
    throw new ActivityServiceError({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'The requested activity does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (existing.owner_id !== userId) {
    throw new ActivityServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the activity owner can delete this activity.',
      code: 'FORBIDDEN',
    });
  }

  const { error: deleteError } = await supabase
    .from('activities')
    .delete()
    .eq('id', activityId)
    .eq('owner_id', userId);

  if (deleteError) {
    throw new ActivityServiceError({
      slug: 'activity-delete-failed',
      title: 'Failed to delete activity',
      status: 500,
      detail: 'Could not delete activity.',
      code: 'ACTIVITY_DELETE_FAILED',
    });
  }
}

export async function forkActivity(
  userId: string,
  sourceActivityId: string
): Promise<ActivityDto> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: source, error: sourceError } = await supabase
    .from('activities')
    .select('*')
    .eq('id', sourceActivityId)
    .maybeSingle();

  if (sourceError) {
    throw new ActivityServiceError({
      slug: 'activity-fork-failed',
      title: 'Failed to fork activity',
      status: 500,
      detail: 'Could not load source activity.',
      code: 'ACTIVITY_FORK_FAILED',
    });
  }
  if (!source) {
    throw new ActivityServiceError({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'Source activity does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (source.visibility === 'private' && source.owner_id !== userId) {
    throw new ActivityServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'You do not have permission to copy this private activity.',
      code: 'FORBIDDEN',
    });
  }

  const { planTier, activityCount } = await getUserPlanAndActivityCount(userId);
  const forkDecision = can(planTier, 'activity:fork', {
    currentActivityCount: activityCount,
  });
  if (!forkDecision.allowed) {
    throw new ActivityServiceError({
      slug: 'quota-exceeded',
      title: 'Activity quota exceeded',
      status: 403,
      detail:
        'Basic accounts can create up to 3 activities. Upgrade to Standard for unlimited activities.',
      code: forkDecision.reason ?? 'QUOTA_EXCEEDED',
    });
  }

  const forkedTitle = `${source.title} (Copy)`.slice(0, 160);
  const { data: inserted, error: insertError } = await supabase
    .from('activities')
    .insert({
      owner_id: userId,
      forked_from_id: source.id,
      title: forkedTitle,
      slug: slugify(forkedTitle),
      instruction: source.instruction,
      schema_type: source.schema_type,
      content_json: source.content_json,
      default_template_key: source.default_template_key,
      default_visual_style_key: source.default_visual_style_key,
      font_key: source.font_key,
      settings_json: source.settings_json,
      visibility: 'private',
      locale: source.locale,
    })
    .select('*')
    .single();

  if (insertError || !inserted) {
    if (
      insertError &&
      isQuotaTriggerError(insertError.message, insertError.code)
    ) {
      throw new ActivityServiceError({
        slug: 'quota-exceeded',
        title: 'Activity quota exceeded',
        status: 403,
        detail:
          'Basic accounts can create up to 3 activities. Upgrade to Standard for unlimited activities.',
        code: 'QUOTA_EXCEEDED',
      });
    }
    throw new ActivityServiceError({
      slug: 'activity-fork-failed',
      title: 'Failed to fork activity',
      status: 500,
      detail: 'Could not duplicate the activity.',
      code: 'ACTIVITY_FORK_FAILED',
    });
  }

  const { data: sourceTags } = await supabase
    .from('activity_tags')
    .select('tag_id')
    .eq('activity_id', source.id);

  if (sourceTags && sourceTags.length > 0) {
    await supabase.from('activity_tags').insert(
      sourceTags.map((row) => ({
        activity_id: inserted.id,
        tag_id: row.tag_id,
      }))
    );
  }

  const hydrated = await hydrateActivities([inserted]);
  const dto = hydrated[0];
  if (!dto) {
    throw new ActivityServiceError({
      slug: 'activity-fork-failed',
      title: 'Failed to load forked activity',
      status: 500,
      detail: 'Forked activity could not be hydrated.',
      code: 'ACTIVITY_HYDRATE_FAILED',
    });
  }
  return dto;
}

export async function toggleLike(
  userId: string,
  activityId: string
): Promise<{ active: boolean; count: number }> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: activity } = await supabase
    .from('activities')
    .select('id, visibility, owner_id')
    .eq('id', activityId)
    .maybeSingle();

  if (!activity) {
    throw new ActivityServiceError({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'The requested activity does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (activity.visibility === 'private' && activity.owner_id !== userId) {
    throw new ActivityServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Cannot like a private activity owned by another user.',
      code: 'FORBIDDEN',
    });
  }

  const { data: existing } = await supabase
    .from('likes')
    .select('activity_id')
    .eq('activity_id', activityId)
    .eq('user_id', userId)
    .maybeSingle();

  let active = false;
  if (existing) {
    await supabase
      .from('likes')
      .delete()
      .eq('activity_id', activityId)
      .eq('user_id', userId);
    active = false;
  } else {
    await supabase
      .from('likes')
      .insert({ activity_id: activityId, user_id: userId });
    active = true;
  }

  const { data: refreshed } = await supabase
    .from('activities')
    .select('like_count')
    .eq('id', activityId)
    .maybeSingle();

  return {
    active,
    count: refreshed?.like_count ?? 0,
  };
}

export async function toggleBookmark(
  userId: string,
  activityId: string
): Promise<{ active: boolean }> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: activity } = await supabase
    .from('activities')
    .select('id, visibility, owner_id')
    .eq('id', activityId)
    .maybeSingle();

  if (!activity) {
    throw new ActivityServiceError({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'The requested activity does not exist.',
      code: 'NOT_FOUND',
    });
  }
  if (activity.visibility === 'private' && activity.owner_id !== userId) {
    throw new ActivityServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Cannot bookmark a private activity owned by another user.',
      code: 'FORBIDDEN',
    });
  }

  const { data: existing } = await supabase
    .from('bookmarks')
    .select('activity_id')
    .eq('activity_id', activityId)
    .eq('user_id', userId)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('bookmarks')
      .delete()
      .eq('activity_id', activityId)
      .eq('user_id', userId);
    return { active: false };
  }

  await supabase
    .from('bookmarks')
    .insert({ activity_id: activityId, user_id: userId });
  return { active: true };
}

export async function listTags(): Promise<TagDto[]> {
  if (!isSupabaseConfigured()) {
    return SAMPLE_TAGS.map((tag) => ({
      id: tag.id,
      slug: tag.slug,
      category: tag.category,
      labelVi: tag.labelVi,
      labelEn: tag.labelEn,
      sortOrder: tag.sortOrder,
    }));
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data, error } = await supabase
    .from('tags')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) {
    logger.error('Failed to query tags', { errorCode: error.code });
    throw new ActivityServiceError({
      slug: 'tags-fetch-failed',
      title: 'Failed to load tags',
      status: 500,
      detail: 'Could not retrieve tag catalog.',
      code: 'TAGS_FETCH_FAILED',
    });
  }

  return (data ?? []).map(mapTagRow);
}

export async function getTeacherPublicProfile(teacherId: string): Promise<{
  teacher: PublicTeacherDto;
  activities: ActivityDto[];
} | null> {
  if (!isSupabaseConfigured()) {
    const sampleTeacher = getSampleTeacherById(teacherId);
    if (!sampleTeacher) {
      return null;
    }
    const publicSamples = getPublicSampleActivities().filter(
      (a) => a.ownerId === sampleTeacher.id
    );
    return {
      teacher: {
        id: sampleTeacher.id,
        displayName: sampleTeacher.displayName,
        avatarUrl: null,
        isVerifiedCreator: sampleTeacher.isVerifiedCreator,
        createdAt: publicSamples[0]?.createdAt ?? '2026-11-01T08:00:00.000Z',
      },
      activities: publicSamples.map(mapSampleActivityToDto),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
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
    .order('like_count', { ascending: false });

  if (actErr) {
    throw new ActivityServiceError({
      slug: 'teacher-activities-failed',
      title: 'Failed to load teacher activities',
      status: 500,
      detail: 'Could not retrieve public activities for this teacher.',
      code: 'TEACHER_ACTIVITIES_FAILED',
    });
  }

  return {
    teacher: mapPublicProfileRow(profileRow),
    activities: await hydrateActivities(activityRows ?? []),
  };
}
