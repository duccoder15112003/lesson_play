import 'server-only';

import { z } from 'zod';
import { isTemplateKey, type TemplateKey } from '@/features/templates/registry';
import { ContentJSONSchema, type ContentJSON } from '@/features/templates/schemas';
import {
  ItemResponseInputSchema,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { isSupabaseConfigured } from '@/lib/env';
import { logger } from '@/lib/logger';
import { type CreateProblemDetailsOptions } from '@/lib/problem-details';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  UpdateAssignmentStatusSchema,
  type AssignmentStatus,
  type RegistrationMode,
} from '@/features/assignments/schemas';
import {
  computeAccuracyPct,
  computeAssignmentAnalytics,
  type AssignmentKpis,
  type QuestionAnalyticsRow,
  type ScoreDistributionBucket,
  type SubmissionRowDto,
} from './analytics';

export class ResultsServiceError extends Error {
  public readonly problem: CreateProblemDetailsOptions;

  constructor(problem: CreateProblemDetailsOptions) {
    super(problem.detail);
    this.name = 'ResultsServiceError';
    this.problem = problem;
  }
}

export interface TeacherAssignmentItemDto {
  id: string;
  activityId: string;
  accessCode: string;
  title: string;
  templateKey: TemplateKey;
  registrationMode: RegistrationMode;
  deadlineAt: string | null;
  showAnswers: boolean;
  showLeaderboard: boolean;
  allowRestart: boolean;
  status: AssignmentStatus;
  submissionCount: number;
  createdAt: string;
}

export interface AssignmentResultsDetailDto {
  assignment: Omit<TeacherAssignmentItemDto, 'submissionCount'>;
  kpis: AssignmentKpis;
  scoreDistribution: ScoreDistributionBucket[];
  questionStats: QuestionAnalyticsRow[];
  submissions: SubmissionRowDto[];
}

const ItemResponsesArraySchema = z.array(ItemResponseInputSchema);

function serviceUnavailableError(): ResultsServiceError {
  return new ResultsServiceError({
    slug: 'service-unavailable',
    title: 'Database service unavailable',
    status: 503,
    detail:
      'Supabase is not configured in this environment. Configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
    code: 'SUPABASE_UNCONFIGURED',
  });
}

function parseItemResponses(raw: unknown): ItemResponseRecord[] {
  const parsed = ItemResponsesArraySchema.safeParse(raw);
  return parsed.success ? parsed.data : [];
}

export async function listTeacherAssignments(
  userId: string
): Promise<TeacherAssignmentItemDto[]> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    throw serviceUnavailableError();
  }

  const { data: assignments, error } = await supabase
    .from('assignments')
    .select(
      'id, activity_id, access_code, title, template_key, registration_mode, deadline_at, show_answers, show_leaderboard, allow_restart, status, created_at'
    )
    .eq('teacher_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    logger.error('Failed to list teacher assignments', {
      errorCode: error.code,
    });
    throw new ResultsServiceError({
      slug: 'assignments-fetch-failed',
      title: 'Failed to load assignments',
      status: 500,
      detail: 'Could not load your assignment list.',
      code: 'ASSIGNMENTS_FETCH_FAILED',
    });
  }

  const rows = assignments ?? [];
  if (rows.length === 0) {
    return [];
  }

  const assignmentIds = rows.map((r) => r.id);
  const { data: subRows, error: subErr } = await supabase
    .from('submissions')
    .select('assignment_id')
    .in('assignment_id', assignmentIds);

  if (subErr) {
    logger.warn('Failed to count assignment submissions', {
      errorCode: subErr.code,
    });
  }

  const countsByAssignment = new Map<string, number>();
  for (const sub of subRows ?? []) {
    countsByAssignment.set(
      sub.assignment_id,
      (countsByAssignment.get(sub.assignment_id) ?? 0) + 1
    );
  }

  return rows.map((row) => ({
    id: row.id,
    activityId: row.activity_id,
    accessCode: row.access_code,
    title: row.title,
    templateKey: isTemplateKey(row.template_key) ? row.template_key : 'quiz',
    registrationMode: row.registration_mode,
    deadlineAt: row.deadline_at,
    showAnswers: row.show_answers,
    showLeaderboard: row.show_leaderboard,
    allowRestart: row.allow_restart,
    status: row.status,
    submissionCount: countsByAssignment.get(row.id) ?? 0,
    createdAt: row.created_at,
  }));
}

export async function getAssignmentResultsDetail(
  userId: string,
  assignmentId: string
): Promise<AssignmentResultsDetailDto> {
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
      'id, activity_id, teacher_id, access_code, title, template_key, registration_mode, deadline_at, show_answers, show_leaderboard, allow_restart, status, created_at'
    )
    .eq('id', assignmentId)
    .maybeSingle();

  if (assignErr) {
    logger.error('Failed to fetch assignment for results', {
      assignmentId,
      errorCode: assignErr.code,
    });
    throw new ResultsServiceError({
      slug: 'assignment-fetch-failed',
      title: 'Failed to load assignment',
      status: 500,
      detail: 'Could not load assignment details.',
      code: 'ASSIGNMENT_FETCH_FAILED',
    });
  }

  if (!assignRow) {
    throw new ResultsServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'The requested assignment does not exist.',
      code: 'NOT_FOUND',
    });
  }

  // Strict Anti-IDOR ownership check
  if (assignRow.teacher_id !== userId) {
    throw new ResultsServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the teacher who owns this assignment can access its results.',
      code: 'FORBIDDEN',
    });
  }

  const [submissionsRes, activityRes] = await Promise.all([
    admin
      .from('submissions')
      .select(
        'id, student_name, score, max_score, duration_ms, item_responses_json, submitted_at'
      )
      .eq('assignment_id', assignRow.id)
      .order('submitted_at', { ascending: false }),
    admin
      .from('activities')
      .select('content_json')
      .eq('id', assignRow.activity_id)
      .maybeSingle(),
  ]);

  if (submissionsRes.error) {
    logger.error('Failed to fetch assignment submissions', {
      assignmentId,
      errorCode: submissionsRes.error.code,
    });
    throw new ResultsServiceError({
      slug: 'submissions-fetch-failed',
      title: 'Failed to load submissions',
      status: 500,
      detail: 'Could not retrieve student submissions.',
      code: 'SUBMISSIONS_FETCH_FAILED',
    });
  }

  let parsedContent: ContentJSON | null = null;
  if (activityRes.data?.content_json) {
    const contentCheck = ContentJSONSchema.safeParse(activityRes.data.content_json);
    if (contentCheck.success) {
      parsedContent = contentCheck.data;
    }
  }

  const submissions: SubmissionRowDto[] = (submissionsRes.data ?? []).map(
    (row) => ({
      id: row.id,
      studentName: row.student_name,
      score: row.score,
      maxScore: row.max_score,
      accuracyPct: computeAccuracyPct(row.score, row.max_score),
      durationMs: row.duration_ms,
      itemResponses: parseItemResponses(row.item_responses_json),
      submittedAt: row.submitted_at,
    })
  );

  const resolvedTemplateKey: TemplateKey = isTemplateKey(assignRow.template_key)
    ? assignRow.template_key
    : 'quiz';

  const analytics = computeAssignmentAnalytics(
    submissions,
    parsedContent,
    resolvedTemplateKey
  );

  return {
    assignment: {
      id: assignRow.id,
      activityId: assignRow.activity_id,
      accessCode: assignRow.access_code,
      title: assignRow.title,
      templateKey: resolvedTemplateKey,
      registrationMode: assignRow.registration_mode,
      deadlineAt: assignRow.deadline_at,
      showAnswers: assignRow.show_answers,
      showLeaderboard: assignRow.show_leaderboard,
      allowRestart: assignRow.allow_restart,
      status: assignRow.status,
      createdAt: assignRow.created_at,
    },
    kpis: analytics.kpis,
    scoreDistribution: analytics.scoreDistribution,
    questionStats: analytics.questionStats,
    submissions,
  };
}

export async function updateAssignmentStatus(
  userId: string,
  assignmentId: string,
  rawInput: unknown
): Promise<{ id: string; status: AssignmentStatus }> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const parsed = UpdateAssignmentStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ResultsServiceError({
      slug: 'validation-error',
      title: 'Invalid status update',
      status: 400,
      detail: 'Status must be either "active" or "closed".',
      code: 'VALIDATION_ERROR',
    });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw serviceUnavailableError();
  }

  const { data: existing, error: fetchErr } = await admin
    .from('assignments')
    .select('id, teacher_id')
    .eq('id', assignmentId)
    .maybeSingle();

  if (fetchErr) {
    throw new ResultsServiceError({
      slug: 'assignment-fetch-failed',
      title: 'Failed to load assignment',
      status: 500,
      detail: 'Could not verify assignment ownership.',
      code: 'ASSIGNMENT_FETCH_FAILED',
    });
  }

  if (!existing) {
    throw new ResultsServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'The requested assignment does not exist.',
      code: 'NOT_FOUND',
    });
  }

  if (existing.teacher_id !== userId) {
    throw new ResultsServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the assignment owner can update this assignment.',
      code: 'FORBIDDEN',
    });
  }

  const { data: updated, error: updateErr } = await admin
    .from('assignments')
    .update({ status: parsed.data.status })
    .eq('id', assignmentId)
    .eq('teacher_id', userId)
    .select('id, status')
    .single();

  if (updateErr || !updated) {
    logger.error('Failed to update assignment status', {
      assignmentId,
      errorCode: updateErr?.code ?? 'unknown',
    });
    throw new ResultsServiceError({
      slug: 'assignment-update-failed',
      title: 'Failed to update assignment',
      status: 500,
      detail: 'Could not update assignment status.',
      code: 'ASSIGNMENT_UPDATE_FAILED',
    });
  }

  return {
    id: updated.id,
    status: updated.status,
  };
}

export async function deleteAssignment(
  userId: string,
  assignmentId: string
): Promise<void> {
  if (!isSupabaseConfigured()) {
    throw serviceUnavailableError();
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw serviceUnavailableError();
  }

  const { data: existing, error: fetchErr } = await admin
    .from('assignments')
    .select('id, teacher_id')
    .eq('id', assignmentId)
    .maybeSingle();

  if (fetchErr) {
    throw new ResultsServiceError({
      slug: 'assignment-fetch-failed',
      title: 'Failed to load assignment',
      status: 500,
      detail: 'Could not verify assignment ownership.',
      code: 'ASSIGNMENT_FETCH_FAILED',
    });
  }

  if (!existing) {
    throw new ResultsServiceError({
      slug: 'not-found',
      title: 'Assignment not found',
      status: 404,
      detail: 'The requested assignment does not exist.',
      code: 'NOT_FOUND',
    });
  }

  if (existing.teacher_id !== userId) {
    throw new ResultsServiceError({
      slug: 'forbidden',
      title: 'Forbidden',
      status: 403,
      detail: 'Only the assignment owner can delete this assignment.',
      code: 'FORBIDDEN',
    });
  }

  const { error: deleteErr } = await admin
    .from('assignments')
    .delete()
    .eq('id', assignmentId)
    .eq('teacher_id', userId);

  if (deleteErr) {
    logger.error('Failed to delete assignment', {
      assignmentId,
      errorCode: deleteErr.code,
    });
    throw new ResultsServiceError({
      slug: 'assignment-delete-failed',
      title: 'Failed to delete assignment',
      status: 500,
      detail: 'Could not delete assignment.',
      code: 'ASSIGNMENT_DELETE_FAILED',
    });
  }
}
