import 'server-only';

import crypto from 'node:crypto';
import { getTemplateByKey, isTemplateKey, type TemplateKey } from '@/features/templates/registry';
import {
  getSampleActivityById,
  getSampleAssignmentByCode,
  SAMPLE_SUBMISSIONS,
} from '@/features/templates/sample-activities';
import {
  ActivitySettingsSchema,
  ContentJSONSchema,
  DEFAULT_ACTIVITY_SETTINGS,
  VisualStyleKeySchema,
  type ActivitySettings,
  type ContentJSON,
  type FontKey,
  type VisualStyleKey,
} from '@/features/templates/schemas';
import {
  GAMESHOW_BASE_POINTS,
  verifyAndScoreSubmission,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { can, type PlanTier } from '@/lib/entitlements';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import { type CreateProblemDetailsOptions } from '@/lib/problem-details';
import { checkRateLimit } from '@/lib/rate-limit';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Json } from '@/lib/supabase/types';
import {
  ACCESS_CODE_ALPHABET,
  ACCESS_CODE_LENGTH,
  CreateAssignmentInputSchema,
  CreateSubmissionInputSchema,
  isAssignmentExpired,
  normalizeAccessCode,
  SUBMISSION_RATE_LIMIT,
  type AssignmentStatus,
  type RegistrationMode,
} from './schemas';

export class AssignmentServiceError extends Error {
  public readonly problem: CreateProblemDetailsOptions;
  public readonly headers?: Record<string, string>;

  constructor(
    problem: CreateProblemDetailsOptions,
    headers?: Record<string, string>
  ) {
    super(problem.detail);
    this.name = 'AssignmentServiceError';
    this.problem = problem;
    this.headers = headers;
  }
}

export interface AssignmentSummaryDto {
  id: string;
  accessCode: string;
  title: string;
  templateKey: TemplateKey;
  visualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  registrationMode: RegistrationMode;
  deadlineAt: string | null;
  showAnswers: boolean;
  showLeaderboard: boolean;
  allowRestart: boolean;
  status: AssignmentStatus;
  createdAt: string;
}

export interface PlayableAssignmentDto {
  id: string;
  activityId: string;
  accessCode: string;
  title: string;
  instruction: string;
  templateKey: TemplateKey;
  visualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  lockedSettings: ActivitySettings;
  registrationMode: RegistrationMode;
  deadlineAt: string | null;
  showAnswers: boolean;
  showLeaderboard: boolean;
  allowRestart: boolean;
  content: ContentJSON;
  locale: 'vi' | 'en';
}

export type PlayableAssignmentLookupResult =
  | { status: 'ok'; assignment: PlayableAssignmentDto }
  | { status: 'not_found'; accessCode: string }
  | { status: 'closed'; accessCode: string; title: string }
  | { status: 'expired'; accessCode: string; title: string };

export interface AssignmentLeaderboardEntry {
  studentName: string;
  score: number;
  maxScore: number;
  durationMs: number;
  submittedAt: string;
}

export interface SubmitAssignmentResultDto {
  submissionId: string;
  score: number;
  maxScore: number;
  accuracyPct: number;
  showAnswers: boolean;
  showLeaderboard: boolean;
  verifiedResponses: ItemResponseRecord[];
  leaderboard: AssignmentLeaderboardEntry[];
}

function serviceUnavailableError(): AssignmentServiceError {
  return new AssignmentServiceError({
    slug: 'service-unavailable',
    title: 'Database service unavailable',
    status: 503,
    detail:
      'Supabase is not configured in this environment. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    code: 'SUPABASE_UNCONFIGURED',
  });
}

function generateAccessCode(): string {
  let code = '';
  for (let i = 0; i < ACCESS_CODE_LENGTH; i += 1) {
    const idx = crypto.randomInt(0, ACCESS_CODE_ALPHABET.length);
    code += ACCESS_CODE_ALPHABET.charAt(idx);
  }
  return code;
}

function countContentItems(content: ContentJSON): number {
  if (content.schemaType === 'GROUP_SET') {
    return content.groups.reduce((sum, g) => sum + g.items.length, 0);
  }
  return content.items.length;
}

export async function listActivityAssignmentsForTeacher(
  userId: string,
  activityId: string
): Promise<AssignmentSummaryDto[]> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data, error } = await supabase
    .from('assignments')
    .select(
      'id, access_code, title, template_key, visual_style_key, font_key, registration_mode, deadline_at, show_answers, show_leaderboard, allow_restart, status, created_at'
    )
    .eq('activity_id', activityId)
    .eq('teacher_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('Failed to list activity assignments', {
      activityId,
      errorCode: error.code,
    });
    throw new AssignmentServiceError({
      slug: 'assignments-fetch-failed',
      title: 'Failed to load assignments',
      status: 500,
      detail: 'Could not query assignments for this activity.',
      code: 'ASSIGNMENTS_FETCH_FAILED',
    });
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    accessCode: row.access_code,
    title: row.title,
    templateKey: isTemplateKey(row.template_key) ? row.template_key : 'quiz',
    visualStyleKey: VisualStyleKeySchema.safeParse(row.visual_style_key).success
      ? (row.visual_style_key as VisualStyleKey)
      : 'classic',
    fontKey: row.font_key,
    registrationMode: row.registration_mode,
    deadlineAt: row.deadline_at,
    showAnswers: row.show_answers,
    showLeaderboard: row.show_leaderboard,
    allowRestart: row.allow_restart,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function createAssignment(
  userId: string,
  activityId: string,
  rawInput: unknown
): Promise<AssignmentSummaryDto> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const parsed = CreateAssignmentInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AssignmentServiceError({
      slug: 'validation-error',
      title: 'Invalid assignment payload',
      status: 400,
      detail: 'Assignment configuration did not pass validation.',
      code: 'VALIDATION_ERROR',
    });
  }
  const input = parsed.data;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const [activityRes, profileRes] = await Promise.all([
    supabase
      .from('activities')
      .select(
        'id, owner_id, visibility, default_template_key, default_visual_style_key, font_key, settings_json'
      )
      .eq('id', activityId)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('plan_tier')
      .eq('id', userId)
      .maybeSingle(),
  ]);

  if (activityRes.error) {
    throw new AssignmentServiceError({
      slug: 'activity-fetch-failed',
      title: 'Failed to load activity',
      status: 500,
      detail: 'Could not verify target activity.',
      code: 'ACTIVITY_FETCH_FAILED',
    });
  }

  const activity = activityRes.data;
  if (!activity) {
    throw new AssignmentServiceError({
      slug: 'not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'The target activity does not exist or is not accessible.',
      code: 'NOT_FOUND',
    });
  }

  if (activity.owner_id !== userId && activity.visibility !== 'public') {
    throw new AssignmentServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'You can only assign your own activities or public community activities.',
      code: 'FORBIDDEN',
    });
  }

  const planTier: PlanTier = profileRes.data?.plan_tier ?? 'basic';
  const assignDecision = can(planTier, 'activity:assign');
  if (!assignDecision.allowed) {
    throw new AssignmentServiceError({
      slug: 'forbidden',
      title: 'Assignment not permitted',
      status: 403,
      detail: 'Your account cannot create student assignments.',
      code: assignDecision.reason ?? 'FORBIDDEN',
    });
  }

  const resolvedTemplateKey = input.templateKey ?? activity.default_template_key;
  const templateMeta = getTemplateByKey(resolvedTemplateKey);
  if (!templateMeta) {
    throw new AssignmentServiceError({
      slug: 'invalid-template',
      title: 'Unsupported template',
      status: 400,
      detail: 'Selected template does not exist.',
      code: 'INVALID_TEMPLATE',
    });
  }

  if (!templateMeta.supportsAssignment) {
    throw new AssignmentServiceError({
      slug: 'assignment-unsupported',
      title: 'Template does not support student assignments',
      status: 422,
      detail: `${templateMeta.nameEn} is a classroom presentation tool and does not support scored student assignments.`,
      code: 'ASSIGNMENT_UNSUPPORTED',
    });
  }

  const templateDecision = can(planTier, 'activity:use_template', {
    templateTier: templateMeta.tier,
  });
  if (!templateDecision.allowed) {
    throw new AssignmentServiceError({
      slug: 'pro-required',
      title: 'Pro template required',
      status: 403,
      detail: 'This template requires a Pro subscription.',
      code: templateDecision.reason ?? 'PRO_REQUIRED',
    });
  }

  const parsedDefaultStyle = VisualStyleKeySchema.safeParse(
    activity.default_visual_style_key
  );
  const resolvedStyle: VisualStyleKey =
    input.visualStyleKey ??
    (parsedDefaultStyle.success ? parsedDefaultStyle.data : 'classic');
  const resolvedFont: FontKey = input.fontKey ?? activity.font_key;

  const parsedActivitySettings = ActivitySettingsSchema.safeParse(
    activity.settings_json
  );
  const resolvedSettings: ActivitySettings =
    input.lockedSettings ??
    (parsedActivitySettings.success
      ? parsedActivitySettings.data
      : { ...DEFAULT_ACTIVITY_SETTINGS });

  const normalizedDeadline =
    input.deadlineAt && input.deadlineAt.length > 0
      ? new Date(input.deadlineAt).toISOString()
      : null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const accessCode = generateAccessCode();
    const { data: inserted, error: insertError } = await supabase
      .from('assignments')
      .insert({
        activity_id: activity.id,
        teacher_id: userId,
        access_code: accessCode,
        title: input.title,
        template_key: templateMeta.key,
        visual_style_key: resolvedStyle,
        font_key: resolvedFont,
        locked_settings_json: resolvedSettings as unknown as Json,
        registration_mode: input.registrationMode,
        deadline_at: normalizedDeadline,
        show_answers: input.showAnswers,
        show_leaderboard: templateMeta.supportsLeaderboard
          ? input.showLeaderboard
          : false,
        allow_restart: input.allowRestart,
        status: 'active',
      })
      .select(
        'id, access_code, title, template_key, visual_style_key, font_key, registration_mode, deadline_at, show_answers, show_leaderboard, allow_restart, status, created_at'
      )
      .single();

    if (!insertError && inserted) {
      return {
        id: inserted.id,
        accessCode: inserted.access_code,
        title: inserted.title,
        templateKey: templateMeta.key,
        visualStyleKey: resolvedStyle,
        fontKey: inserted.font_key,
        registrationMode: inserted.registration_mode,
        deadlineAt: inserted.deadline_at,
        showAnswers: inserted.show_answers,
        showLeaderboard: inserted.show_leaderboard,
        allowRestart: inserted.allow_restart,
        status: inserted.status,
        createdAt: inserted.created_at,
      };
    }

    if (insertError?.code === '23505') {
      continue;
    }

    logger.error('Failed to create assignment', {
      activityId,
      errorCode: insertError?.code ?? 'unknown',
    });
    throw new AssignmentServiceError({
      slug: 'assignment-create-failed',
      title: 'Failed to create assignment',
      status: 500,
      detail: 'Could not save the new assignment.',
      code: 'ASSIGNMENT_CREATE_FAILED',
    });
  }

  throw new AssignmentServiceError({
    slug: 'access-code-collision',
    title: 'Could not generate unique access code',
    status: 500,
    detail: 'Please try creating the assignment again.',
    code: 'ACCESS_CODE_COLLISION',
  });
}

export async function getPlayableAssignmentByCode(
  rawCode: string
): Promise<PlayableAssignmentLookupResult> {
  const code = normalizeAccessCode(rawCode);
  if (!code) {
    return { status: 'not_found', accessCode: '' };
  }

  if (!isSupabaseConfigured()) {
    const sample = getSampleAssignmentByCode(code);
    if (!sample) {
      return { status: 'not_found', accessCode: code };
    }
    if (sample.status !== 'active') {
      return { status: 'closed', accessCode: sample.accessCode, title: sample.title };
    }
    if (isAssignmentExpired(sample.deadlineAt)) {
      return { status: 'expired', accessCode: sample.accessCode, title: sample.title };
    }
    const activity = getSampleActivityById(sample.activityId);
    if (!activity) {
      return { status: 'not_found', accessCode: code };
    }

    return {
      status: 'ok',
      assignment: {
        id: sample.id,
        activityId: activity.id,
        accessCode: sample.accessCode,
        title: sample.title,
        instruction: activity.instruction,
        templateKey: sample.templateKey,
        visualStyleKey: sample.visualStyleKey,
        fontKey: sample.fontKey,
        lockedSettings: sample.lockedSettings,
        registrationMode: sample.registrationMode,
        deadlineAt: sample.deadlineAt,
        showAnswers: sample.showAnswers,
        showLeaderboard: sample.showLeaderboard,
        allowRestart: sample.allowRestart,
        content: activity.content,
        locale: activity.locale,
      },
    };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return { status: 'not_found', accessCode: code };
  }

  const { data: assignRow, error: assignErr } = await admin
    .from('assignments')
    .select(
      'id, activity_id, access_code, title, template_key, visual_style_key, font_key, locked_settings_json, registration_mode, deadline_at, show_answers, show_leaderboard, allow_restart, status'
    )
    .eq('access_code', code)
    .maybeSingle();

  if (assignErr || !assignRow) {
    return { status: 'not_found', accessCode: code };
  }

  if (assignRow.status !== 'active') {
    return {
      status: 'closed',
      accessCode: assignRow.access_code,
      title: assignRow.title,
    };
  }

  if (isAssignmentExpired(assignRow.deadline_at)) {
    return {
      status: 'expired',
      accessCode: assignRow.access_code,
      title: assignRow.title,
    };
  }

  const { data: activityRow, error: actErr } = await admin
    .from('activities')
    .select('id, instruction, content_json, locale')
    .eq('id', assignRow.activity_id)
    .maybeSingle();

  if (actErr || !activityRow) {
    return { status: 'not_found', accessCode: code };
  }

  const parsedContent = ContentJSONSchema.safeParse(activityRow.content_json);
  if (!parsedContent.success) {
    return { status: 'not_found', accessCode: code };
  }

  const parsedSettings = ActivitySettingsSchema.safeParse(
    assignRow.locked_settings_json
  );
  const parsedStyle = VisualStyleKeySchema.safeParse(assignRow.visual_style_key);

  return {
    status: 'ok',
    assignment: {
      id: assignRow.id,
      activityId: activityRow.id,
      accessCode: assignRow.access_code,
      title: assignRow.title,
      instruction: activityRow.instruction,
      templateKey: isTemplateKey(assignRow.template_key)
        ? assignRow.template_key
        : 'quiz',
      visualStyleKey: parsedStyle.success ? parsedStyle.data : 'classic',
      fontKey: assignRow.font_key,
      lockedSettings: parsedSettings.success
        ? parsedSettings.data
        : { ...DEFAULT_ACTIVITY_SETTINGS },
      registrationMode: assignRow.registration_mode,
      deadlineAt: assignRow.deadline_at,
      showAnswers: assignRow.show_answers,
      showLeaderboard: assignRow.show_leaderboard,
      allowRestart: assignRow.allow_restart,
      content: parsedContent.data,
      locale: activityRow.locale,
    },
  };
}

export async function submitStudentAssignment(
  rawCode: string,
  rawInput: unknown,
  clientIpKey: string
): Promise<SubmitAssignmentResultDto> {
  const code = normalizeAccessCode(rawCode);
  if (!code) {
    throw new AssignmentServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'Invalid assignment access code.',
      code: 'ASSIGNMENT_NOT_FOUND',
    });
  }

  const rateLimit = await checkRateLimit({
    key: `submission:${clientIpKey}:${code}`,
    limit: SUBMISSION_RATE_LIMIT.limit,
    windowSeconds: SUBMISSION_RATE_LIMIT.windowSeconds,
  });

  if (!rateLimit.allowed) {
    throw new AssignmentServiceError(
      {
        slug: 'rate-limit-exceeded',
        title: 'Too many submissions',
        status: 429,
        detail: 'Please wait a moment before submitting again.',
        code: 'RATE_LIMIT_EXCEEDED',
      },
      { 'Retry-After': '60' }
    );
  }

  const parsedBody = CreateSubmissionInputSchema.safeParse(rawInput);
  if (!parsedBody.success) {
    throw new AssignmentServiceError({
      slug: 'validation-error',
      title: 'Invalid submission payload',
      status: 400,
      detail: 'Submission data did not pass validation.',
      code: 'VALIDATION_ERROR',
    });
  }
  const input = parsedBody.data;

  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw serviceUnavailableError();
  }

  const { data: assignRow, error: assignErr } = await admin
    .from('assignments')
    .select(
      'id, activity_id, access_code, template_key, registration_mode, deadline_at, show_answers, show_leaderboard, status'
    )
    .eq('access_code', code)
    .maybeSingle();

  if (assignErr) {
    logger.error('Failed to look up assignment for submission', {
      code,
      errorCode: assignErr.code,
    });
    throw new AssignmentServiceError({
      slug: 'assignment-lookup-failed',
      title: 'Failed to verify assignment',
      status: 500,
      detail: 'Unable to look up assignment.',
      code: 'ASSIGNMENT_LOOKUP_FAILED',
    });
  }

  if (!assignRow) {
    throw new AssignmentServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'The assignment code does not exist.',
      code: 'ASSIGNMENT_NOT_FOUND',
    });
  }

  if (assignRow.status !== 'active') {
    throw new AssignmentServiceError({
      slug: 'assignment-closed',
      title: 'Assignment closed',
      status: 410,
      detail: 'This assignment has been closed by the teacher.',
      code: 'ASSIGNMENT_CLOSED',
    });
  }

  if (isAssignmentExpired(assignRow.deadline_at)) {
    throw new AssignmentServiceError({
      slug: 'assignment-expired',
      title: 'Assignment expired',
      status: 410,
      detail: 'The submission deadline for this assignment has passed.',
      code: 'ASSIGNMENT_EXPIRED',
    });
  }

  let studentName = 'Anonymous';
  if (assignRow.registration_mode === 'enter_name') {
    const trimmedName = (input.studentName ?? '').trim();
    if (trimmedName.length === 0) {
      throw new AssignmentServiceError({
        slug: 'student-name-required',
        title: 'Student name required',
        status: 400,
        detail: 'Please enter your name before submitting this assignment.',
        code: 'STUDENT_NAME_REQUIRED',
      });
    }
    studentName = trimmedName.slice(0, 60);
  }

  const { data: activityRow, error: actErr } = await admin
    .from('activities')
    .select('id, content_json, play_count')
    .eq('id', assignRow.activity_id)
    .maybeSingle();

  if (actErr || !activityRow) {
    throw new AssignmentServiceError({
      slug: 'activity-not-found',
      title: 'Activity not found',
      status: 404,
      detail: 'The underlying activity for this assignment is unavailable.',
      code: 'NOT_FOUND',
    });
  }

  const parsedContent = ContentJSONSchema.safeParse(activityRow.content_json);
  if (!parsedContent.success) {
    throw new AssignmentServiceError({
      slug: 'invalid-activity-content',
      title: 'Invalid activity content',
      status: 500,
      detail: 'Activity content failed schema validation.',
      code: 'INVALID_CONTENT_JSON',
    });
  }

  const verified = verifyAndScoreSubmission(
    parsedContent.data,
    assignRow.template_key,
    input.itemResponses
  );

  let finalScore: number;
  let finalMaxScore: number;
  let finalAccuracyPct: number;
  let finalResponses: ItemResponseRecord[];

  if (verified.scorable) {
    finalScore = verified.score;
    finalMaxScore = verified.maxScore;
    finalAccuracyPct = verified.accuracyPct;
    finalResponses = verified.verifiedResponses;
  } else {
    const itemCap = Math.max(1, countContentItems(parsedContent.data));
    const maxBound = itemCap * GAMESHOW_BASE_POINTS;
    const requestedMax = Math.min(
      Math.max(0, input.maxScore ?? itemCap),
      maxBound
    );
    finalMaxScore = requestedMax;
    finalScore = Math.min(Math.max(0, input.score ?? 0), finalMaxScore);
    finalAccuracyPct =
      finalMaxScore > 0 ? Math.round((finalScore / finalMaxScore) * 100) : 0;
    finalResponses = input.itemResponses;
  }

  const { data: inserted, error: insertErr } = await admin
    .from('submissions')
    .insert({
      assignment_id: assignRow.id,
      student_name: studentName,
      score: finalScore,
      max_score: finalMaxScore,
      duration_ms: input.durationMs,
      item_responses_json: finalResponses as unknown as Json,
    })
    .select('id')
    .single();

  if (insertErr || !inserted) {
    logger.error('Failed to insert student submission', {
      assignmentId: assignRow.id,
      errorCode: insertErr?.code ?? 'unknown',
    });
    throw new AssignmentServiceError({
      slug: 'submission-failed',
      title: 'Failed to save submission',
      status: 500,
      detail: 'Could not record your submission.',
      code: 'SUBMISSION_FAILED',
    });
  }

  // Best-effort play count increment without failing submission on error
  const nextPlayCount = Math.max(0, activityRow.play_count) + 1;
  const { error: playErr } = await admin
    .from('activities')
    .update({ play_count: nextPlayCount })
    .eq('id', activityRow.id);
  if (playErr) {
    logger.warn('Non-fatal play_count increment failure', {
      activityId: activityRow.id,
      errorCode: playErr.code,
    });
  }

  let leaderboard: AssignmentLeaderboardEntry[] = [];
  if (assignRow.show_leaderboard) {
    const { data: lbRows, error: lbErr } = await admin.rpc(
      'get_assignment_leaderboard',
      { p_access_code: code }
    );
    if (!lbErr && Array.isArray(lbRows)) {
      leaderboard = lbRows.map((row) => ({
        studentName: row.student_name,
        score: row.score,
        maxScore: row.max_score,
        durationMs: row.duration_ms,
        submittedAt: row.submitted_at,
      }));
    }
  }

  return {
    submissionId: inserted.id,
    score: finalScore,
    maxScore: finalMaxScore,
    accuracyPct: finalAccuracyPct,
    showAnswers: assignRow.show_answers,
    showLeaderboard: assignRow.show_leaderboard,
    verifiedResponses: finalResponses,
    leaderboard,
  };
}

export async function getAssignmentLeaderboardByCode(
  rawCode: string
): Promise<{
  accessCode: string;
  showLeaderboard: boolean;
  entries: AssignmentLeaderboardEntry[];
}> {
  const code = normalizeAccessCode(rawCode);
  if (!code) {
    throw new AssignmentServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'Invalid assignment access code.',
      code: 'ASSIGNMENT_NOT_FOUND',
    });
  }

  if (!isSupabaseConfigured()) {
    const sample = getSampleAssignmentByCode(code);
    if (!sample) {
      throw new AssignmentServiceError({
        slug: 'not-found',
        title: 'Assignment not found',
        status: 404,
        detail: 'The requested assignment could not be found.',
        code: 'ASSIGNMENT_NOT_FOUND',
      });
    }

    if (!sample.showLeaderboard) {
      return {
        accessCode: sample.accessCode,
        showLeaderboard: false,
        entries: [],
      };
    }

    const entries = SAMPLE_SUBMISSIONS.filter(
      (s) => s.assignmentId === sample.id
    )
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.durationMs - b.durationMs;
      })
      .slice(0, 50)
      .map((s) => ({
        studentName: s.studentName,
        score: s.score,
        maxScore: s.maxScore,
        durationMs: s.durationMs,
        submittedAt: s.submittedAt,
      }));

    return {
      accessCode: sample.accessCode,
      showLeaderboard: true,
      entries,
    };
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw serviceUnavailableError();
  }

  const { data: assignRow, error: assignErr } = await admin
    .from('assignments')
    .select('access_code, show_leaderboard')
    .eq('access_code', code)
    .maybeSingle();

  if (assignErr || !assignRow) {
    throw new AssignmentServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'The requested assignment could not be found.',
      code: 'ASSIGNMENT_NOT_FOUND',
    });
  }

  if (!assignRow.show_leaderboard) {
    return {
      accessCode: assignRow.access_code,
      showLeaderboard: false,
      entries: [],
    };
  }

  const { data: lbRows, error: lbErr } = await admin.rpc(
    'get_assignment_leaderboard',
    { p_access_code: assignRow.access_code }
  );

  if (lbErr) {
    logger.error('Failed to fetch assignment leaderboard', {
      code: assignRow.access_code,
      errorCode: lbErr.code,
    });
    throw new AssignmentServiceError({
      slug: 'leaderboard-fetch-failed',
      title: 'Failed to load leaderboard',
      status: 500,
      detail: 'Could not retrieve assignment leaderboard.',
      code: 'LEADERBOARD_FETCH_FAILED',
    });
  }

  return {
    accessCode: assignRow.access_code,
    showLeaderboard: true,
    entries: (lbRows ?? []).map((row) => ({
      studentName: row.student_name,
      score: row.score,
      maxScore: row.max_score,
      durationMs: row.duration_ms,
      submittedAt: row.submitted_at,
    })),
  };
}
