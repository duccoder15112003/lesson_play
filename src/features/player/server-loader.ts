import 'server-only';

import {
  getActivityById,
  getPublicActivityById,
  type ActivityDto,
} from '@/features/activities/service';
import type { LeaderboardEntryItem } from '@/features/player/LeaderboardTab';
import type { CreatedAssignmentSummary } from '@/features/player/SetAssignmentModal';
import { getTemplateByKey, isTemplateKey, type TemplateKey } from '@/features/templates/registry';
import {
  getSampleAssignmentByCode,
  getSampleLeaderboardForActivity,
  SAMPLE_ASSIGNMENTS,
} from '@/features/templates/sample-activities';
import {
  ActivitySettingsSchema,
  DEFAULT_ACTIVITY_SETTINGS,
  VisualStyleKeySchema,
  type ActivitySettings,
  type FontKey,
  type VisualStyleKey,
} from '@/features/templates/schemas';
import type { PlanTier } from '@/lib/entitlements';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface ViewerContext {
  userId: string | null;
  planTier: PlanTier;
}

export async function resolveViewerContext(): Promise<ViewerContext> {
  if (!isSupabaseConfigured()) {
    return { userId: null, planTier: 'guest' };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { userId: null, planTier: 'guest' };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { userId: null, planTier: 'guest' };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('plan_tier')
    .eq('id', user.id)
    .maybeSingle();

  return {
    userId: user.id,
    planTier: profile?.plan_tier ?? 'basic',
  };
}

export async function loadPlayerWorkspaceData(activityId: string): Promise<{
  activity: ActivityDto | null;
  viewer: ViewerContext;
  liked: boolean;
  bookmarked: boolean;
  assignments: CreatedAssignmentSummary[];
  leaderboard: LeaderboardEntryItem[];
}> {
  const viewer = await resolveViewerContext();
  const activity = await getActivityById(activityId, viewer.userId ?? undefined);

  if (!activity) {
    return {
      activity: null,
      viewer,
      liked: false,
      bookmarked: false,
      assignments: [],
      leaderboard: [],
    };
  }

  const templateMeta = getTemplateByKey(activity.defaultTemplateKey);
  const supportsLeaderboard = templateMeta?.supportsLeaderboard ?? false;

  if (!isSupabaseConfigured()) {
    const sampleLeaderboard = supportsLeaderboard
      ? getSampleLeaderboardForActivity(activity.id).map((row) => ({
          studentName: row.studentName,
          score: row.score,
          maxScore: row.maxScore,
          durationMs: row.durationMs,
          submittedAt: row.submittedAt,
        }))
      : [];

    const sampleAssignments = SAMPLE_ASSIGNMENTS.filter(
      (a) => a.activityId === activity.id
    ).map((a) => ({
        id: a.id,
        accessCode: a.accessCode,
        title: a.title,
        registrationMode: a.registrationMode,
        deadlineAt: a.deadlineAt,
        showAnswers: a.showAnswers,
        showLeaderboard: a.showLeaderboard,
        allowRestart: a.allowRestart,
        status: a.status,
        createdAt: a.createdAt,
      })
    );

    return {
      activity,
      viewer,
      liked: false,
      bookmarked: false,
      assignments: viewer.userId === activity.ownerId ? sampleAssignments : [],
      leaderboard: sampleLeaderboard,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      activity,
      viewer,
      liked: false,
      bookmarked: false,
      assignments: [],
      leaderboard: [],
    };
  }

  const isOwner = viewer.userId === activity.ownerId;

  const [likeRes, bookmarkRes, assignmentsRes, leaderboardRes] =
    await Promise.all([
      viewer.userId
        ? supabase
            .from('likes')
            .select('activity_id')
            .eq('activity_id', activity.id)
            .eq('user_id', viewer.userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      viewer.userId
        ? supabase
            .from('bookmarks')
            .select('activity_id')
            .eq('activity_id', activity.id)
            .eq('user_id', viewer.userId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      isOwner && viewer.userId
        ? supabase
            .from('assignments')
            .select('*')
            .eq('activity_id', activity.id)
            .eq('teacher_id', viewer.userId)
            .order('created_at', { ascending: false })
        : Promise.resolve({ data: [] }),
      supportsLeaderboard
        ? supabase.rpc('get_activity_leaderboard', {
            p_activity_id: activity.id,
          })
        : Promise.resolve({ data: [] }),
    ]);

  const assignments: CreatedAssignmentSummary[] = (
    assignmentsRes.data ?? []
  ).map((row) => ({
    id: row.id,
    accessCode: row.access_code,
    title: row.title,
    registrationMode: row.registration_mode,
    deadlineAt: row.deadline_at,
    showAnswers: row.show_answers,
    showLeaderboard: row.show_leaderboard,
    allowRestart: row.allow_restart,
    status: row.status,
    createdAt: row.created_at,
  }));

  const leaderboard: LeaderboardEntryItem[] = (leaderboardRes.data ?? []).map(
    (row) => ({
      studentName: row.student_name,
      score: row.score,
      maxScore: row.max_score,
      durationMs: row.duration_ms,
      submittedAt: row.submitted_at,
    })
  );

  return {
    activity,
    viewer,
    liked: Boolean(likeRes.data),
    bookmarked: Boolean(bookmarkRes.data),
    assignments,
    leaderboard,
  };
}

export async function loadEmbedConfig(
  activityId: string,
  requestedTemplate?: string,
  assignmentCode?: string
): Promise<{
  activity: ActivityDto;
  templateKey: TemplateKey;
  visualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  settings: ActivitySettings;
  showAnswersOverride?: boolean;
  allowRestart: boolean;
} | null> {
  const activity = await getPublicActivityById(activityId);
  if (!activity) {
    return null;
  }

  let templateKey: TemplateKey = activity.defaultTemplateKey;
  let visualStyleKey: VisualStyleKey = activity.defaultVisualStyleKey;
  let fontKey: FontKey = activity.fontKey;
  let settings: ActivitySettings = activity.settings;
  let showAnswersOverride: boolean | undefined;
  let allowRestart = true;

  if (requestedTemplate && isTemplateKey(requestedTemplate)) {
    const requestedMeta = getTemplateByKey(requestedTemplate);
    if (requestedMeta && requestedMeta.tier === 'basic') {
      templateKey = requestedMeta.key;
    }
  }

  if (assignmentCode && assignmentCode.trim().length > 0) {
    const normalizedCode = assignmentCode.trim().toUpperCase();
    if (!isSupabaseConfigured()) {
      const sampleAssign = getSampleAssignmentByCode(normalizedCode);
      if (
        sampleAssign &&
        sampleAssign.activityId === activity.id &&
        sampleAssign.status === 'active'
      ) {
        templateKey = sampleAssign.templateKey;
        visualStyleKey = sampleAssign.visualStyleKey;
        fontKey = sampleAssign.fontKey;
        settings = sampleAssign.lockedSettings;
        showAnswersOverride = sampleAssign.showAnswers;
        allowRestart = sampleAssign.allowRestart;
      }
    } else {
      const admin = createSupabaseAdminClient();
      if (admin) {
        const { data: assignRow } = await admin
          .from('assignments')
          .select(
            'activity_id, template_key, visual_style_key, font_key, locked_settings_json, show_answers, allow_restart, status'
          )
          .eq('access_code', normalizedCode)
          .eq('activity_id', activity.id)
          .maybeSingle();

        if (assignRow && assignRow.status === 'active') {
          if (isTemplateKey(assignRow.template_key)) {
            templateKey = assignRow.template_key;
          }
          const parsedStyle = VisualStyleKeySchema.safeParse(
            assignRow.visual_style_key
          );
          if (parsedStyle.success) {
            visualStyleKey = parsedStyle.data;
          }
          fontKey = assignRow.font_key;
          const parsedSettings = ActivitySettingsSchema.safeParse(
            assignRow.locked_settings_json
          );
          settings = parsedSettings.success
            ? parsedSettings.data
            : { ...DEFAULT_ACTIVITY_SETTINGS };
          showAnswersOverride = assignRow.show_answers;
          allowRestart = assignRow.allow_restart;
        }
      }
    }
  }

  return {
    activity,
    templateKey,
    visualStyleKey,
    fontKey,
    settings,
    showAnswersOverride,
    allowRestart,
  };
}