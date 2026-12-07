import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

interface MockQueryState {
  userId: string | null;
  activityRow: {
    id: string;
    owner_id: string;
    visibility: 'private' | 'unlisted' | 'public';
    default_template_key: string;
    default_visual_style_key: string;
    font_key: 'default' | 'primary';
    settings_json: Record<string, unknown>;
    content_json: Record<string, unknown>;
    play_count: number;
    instruction: string;
    locale: 'vi' | 'en';
  } | null;
  profileTier: 'basic' | 'standard' | 'pro' | 'school';
  assignmentRow: {
    id: string;
    activity_id: string;
    teacher_id: string;
    access_code: string;
    title: string;
    template_key: string;
    visual_style_key: string;
    font_key: 'default' | 'primary';
    locked_settings_json: Record<string, unknown>;
    registration_mode: 'enter_name' | 'anonymous';
    deadline_at: string | null;
    show_answers: boolean;
    show_leaderboard: boolean;
    allow_restart: boolean;
    status: 'active' | 'closed';
    created_at: string;
  } | null;
  insertedAssignments: Record<string, unknown>[];
  insertedSubmissions: Record<string, unknown>[];
  leaderboardRows: {
    student_name: string;
    score: number;
    max_score: number;
    duration_ms: number;
    submitted_at: string;
  }[];
}

const mockState: MockQueryState = {
  userId: 'teacher-a',
  activityRow: null,
  profileTier: 'standard',
  assignmentRow: null,
  insertedAssignments: [],
  insertedSubmissions: [],
  leaderboardRows: [],
};

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: mockState.userId ? { id: mockState.userId } : null },
      })),
    },
    from: vi.fn((table: string) => {
      if (table === 'activities') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(async () => ({
                data: mockState.activityRow,
                error: null,
              })),
            })),
          })),
        };
      }
      if (table === 'profiles') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(async () => ({
                data: { plan_tier: mockState.profileTier },
                error: null,
              })),
            })),
          })),
        };
      }
      if (table === 'assignments') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => ({
                order: vi.fn(async () => ({
                  data: mockState.assignmentRow ? [mockState.assignmentRow] : [],
                  error: null,
                })),
              })),
            })),
          })),
          insert: vi.fn((payload: Record<string, unknown>) => {
            mockState.insertedAssignments.push(payload);
            return {
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: {
                    id: 'assign-new-1',
                    access_code: payload.access_code,
                    title: payload.title,
                    template_key: payload.template_key,
                    visual_style_key: payload.visual_style_key,
                    font_key: payload.font_key,
                    registration_mode: payload.registration_mode,
                    deadline_at: payload.deadline_at,
                    show_answers: payload.show_answers,
                    show_leaderboard: payload.show_leaderboard,
                    allow_restart: payload.allow_restart,
                    status: payload.status,
                    created_at: '2026-12-07T00:00:00.000Z',
                  },
                  error: null,
                })),
              })),
            };
          }),
        };
      }
      return {};
    }),
  })),
}));

vi.mock('@/lib/supabase/admin', () => ({
  createSupabaseAdminClient: vi.fn(() => ({
    from: vi.fn((table: string) => {
      if (table === 'assignments') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(async () => ({
                data: mockState.assignmentRow,
                error: null,
              })),
            })),
          })),
        };
      }
      if (table === 'activities') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              maybeSingle: vi.fn(async () => ({
                data: mockState.activityRow,
                error: null,
              })),
            })),
          })),
          update: vi.fn(() => ({
            eq: vi.fn(async () => ({ data: null, error: null })),
          })),
        };
      }
      if (table === 'submissions') {
        return {
          insert: vi.fn((payload: Record<string, unknown>) => {
            mockState.insertedSubmissions.push(payload);
            return {
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: { id: 'sub-1' },
                  error: null,
                })),
              })),
            };
          }),
        };
      }
      return {};
    }),
    rpc: vi.fn(async (fnName: string) => {
      if (fnName === 'check_and_increment_rate_limit') {
        return { data: null, error: { message: 'use in-memory in tests' } };
      }
      if (fnName === 'get_assignment_leaderboard') {
        return { data: mockState.leaderboardRows, error: null };
      }
      return { data: null, error: null };
    }),
  })),
}));

import {
  GET as getActivityAssignments,
  POST as postActivityAssignment,
} from '@/app/api/v1/activities/[id]/assignments/route';
import { GET as getAssignmentLeaderboard } from '@/app/api/v1/assignments/[code]/leaderboard/route';
import { POST as postAssignmentSubmission } from '@/app/api/v1/assignments/[code]/submissions/route';
import { getPlayableAssignmentByCode } from '@/features/assignments/service';
import { DEFAULT_ACTIVITY_SETTINGS } from '@/features/templates/schemas';
import { resetInMemoryRateLimits } from '@/lib/rate-limit';

const SAMPLE_QUIZ_CONTENT = {
  schemaType: 'QUESTION_SET',
  items: [
    {
      id: 'q1',
      prompt: { text: '2 + 2 = ?' },
      options: [
        { id: 'o1', text: '4', isCorrect: true },
        { id: 'o2', text: '5', isCorrect: false },
      ],
    },
    {
      id: 'q2',
      prompt: { text: '3 + 5 = ?' },
      options: [
        { id: 'o3', text: '8', isCorrect: true },
        { id: 'o4', text: '9', isCorrect: false },
      ],
    },
  ],
} as const;

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-key');
  resetInMemoryRateLimits();

  mockState.userId = 'teacher-a';
  mockState.profileTier = 'standard';
  mockState.insertedAssignments = [];
  mockState.insertedSubmissions = [];
  mockState.leaderboardRows = [];
  mockState.activityRow = {
    id: 'act-1',
    owner_id: 'teacher-a',
    visibility: 'private',
    default_template_key: 'quiz',
    default_visual_style_key: 'clouds',
    font_key: 'default',
    settings_json: { ...DEFAULT_ACTIVITY_SETTINGS },
    content_json: SAMPLE_QUIZ_CONTENT as unknown as Record<string, unknown>,
    play_count: 10,
    instruction: 'Answer carefully',
    locale: 'en',
  };
  mockState.assignmentRow = {
    id: 'assign-1',
    activity_id: 'act-1',
    teacher_id: 'teacher-a',
    access_code: 'ABCD2345',
    title: 'Math Practice',
    template_key: 'quiz',
    visual_style_key: 'clouds',
    font_key: 'default',
    locked_settings_json: { ...DEFAULT_ACTIVITY_SETTINGS },
    registration_mode: 'enter_name',
    deadline_at: null,
    show_answers: true,
    show_leaderboard: true,
    allow_restart: true,
    status: 'active',
    created_at: '2026-12-06T08:00:00.000Z',
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('assignments service & API routes', () => {
  it('creates an assignment with 8-char [A-Z2-9] code and rejects unsupported templates with 422', async () => {
    const validReq = new Request('http://localhost/api/v1/activities/act-1/assignments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Grade 3 Quiz',
        registrationMode: 'enter_name',
        showAnswers: true,
        showLeaderboard: true,
        allowRestart: false,
      }),
    });

    const validRes = await postActivityAssignment(validReq, {
      params: Promise.resolve({ id: 'act-1' }),
    });
    expect(validRes.status).toBe(201);
    const createdBody = (await validRes.json()) as {
      assignment: { accessCode: string; allowRestart: boolean };
    };
    expect(createdBody.assignment.accessCode).toMatch(/^[A-Z2-9]{8}$/);
    expect(createdBody.assignment.allowRestart).toBe(false);

    const unsupportedReq = new Request(
      'http://localhost/api/v1/activities/act-1/assignments',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Wheel Test',
          templateKey: 'spin-the-wheel',
        }),
      }
    );
    const unsupportedRes = await postActivityAssignment(unsupportedReq, {
      params: Promise.resolve({ id: 'act-1' }),
    });
    expect(unsupportedRes.status).toBe(422);
    expect(unsupportedRes.headers.get('Content-Type')).toContain(
      'application/problem+json'
    );
  });

  it('rejects unauthenticated assignment creation and unauthorized private activity assignment', async () => {
    mockState.userId = null;
    const unauthRes = await getActivityAssignments(
      new Request('http://localhost/api/v1/activities/act-1/assignments'),
      { params: Promise.resolve({ id: 'act-1' }) }
    );
    expect(unauthRes.status).toBe(401);

    mockState.userId = 'teacher-b';
    mockState.activityRow!.visibility = 'private';
    const forbiddenReq = new Request(
      'http://localhost/api/v1/activities/act-1/assignments',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Steal Private' }),
      }
    );
    const forbiddenRes = await postActivityAssignment(forbiddenReq, {
      params: Promise.resolve({ id: 'act-1' }),
    });
    expect(forbiddenRes.status).toBe(403);
  });

  it('returns 410 for closed or expired assignments on submission', async () => {
    mockState.assignmentRow!.status = 'closed';
    const closedReq = new Request(
      'http://localhost/api/v1/assignments/ABCD2345/submissions',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: 'Minh',
          durationMs: 12000,
          itemResponses: [],
        }),
      }
    );
    const closedRes = await postAssignmentSubmission(closedReq, {
      params: Promise.resolve({ code: 'ABCD2345' }),
    });
    expect(closedRes.status).toBe(410);
    const closedBody = (await closedRes.json()) as { code: string };
    expect(closedBody.code).toBe('ASSIGNMENT_CLOSED');

    mockState.assignmentRow!.status = 'active';
    mockState.assignmentRow!.deadline_at = '2020-01-01T00:00:00.000Z';
    const expiredReq = new Request(
      'http://localhost/api/v1/assignments/ABCD2345/submissions',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: 'Minh',
          durationMs: 12000,
          itemResponses: [],
        }),
      }
    );
    const expiredRes = await postAssignmentSubmission(expiredReq, {
      params: Promise.resolve({ code: 'ABCD2345' }),
    });
    expect(expiredRes.status).toBe(410);
    const expiredBody = (await expiredRes.json()) as { code: string };
    expect(expiredBody.code).toBe('ASSIGNMENT_EXPIRED');
  });

  it('recomputes score server-side to block spoofed scores and persists zero PII', async () => {
    const spoofedReq = new Request(
      'http://localhost/api/v1/assignments/ABCD2345/submissions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.9',
        },
        body: JSON.stringify({
          studentName: 'An Nguyen',
          durationMs: 14500,
          score: 9999,
          maxScore: 9999,
          itemResponses: [
            {
              itemId: 'q1',
              promptText: '2 + 2 = ?',
              expectedText: '4',
              actualText: '4',
              isCorrect: true,
              timeMs: 7000,
            },
            {
              itemId: 'q2',
              promptText: '3 + 5 = ?',
              expectedText: '8',
              actualText: '9',
              isCorrect: true, // Spoofed flag ignored server-side!
              timeMs: 7500,
            },
          ],
        }),
      }
    );

    const res = await postAssignmentSubmission(spoofedReq, {
      params: Promise.resolve({ code: 'ABCD2345' }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      submissionId: string;
      score: number;
      maxScore: number;
      accuracyPct: number;
    };

    expect(body.submissionId).toBe('sub-1');
    expect(body.score).toBe(1);
    expect(body.maxScore).toBe(2);
    expect(body.accuracyPct).toBe(50);

    expect(mockState.insertedSubmissions).toHaveLength(1);
    const persisted = mockState.insertedSubmissions[0]!;
    expect(persisted.score).toBe(1);
    expect(persisted.max_score).toBe(2);
    expect(persisted.student_name).toBe('An Nguyen');
    expect(persisted).not.toHaveProperty('email');
    expect(persisted).not.toHaveProperty('ip_address');
    expect(persisted).not.toHaveProperty('user_id');
  });

  it('rate-limits student submissions at 20 requests per minute with 429', async () => {
    for (let i = 0; i < 20; i += 1) {
      const req = new Request(
        'http://localhost/api/v1/assignments/ABCD2345/submissions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-forwarded-for': '198.51.100.42',
          },
          body: JSON.stringify({
            studentName: `Student ${i}`,
            durationMs: 10000,
            itemResponses: [],
          }),
        }
      );
      const okRes = await postAssignmentSubmission(req, {
        params: Promise.resolve({ code: 'ABCD2345' }),
      });
      expect(okRes.status).toBe(201);
    }

    const blockedReq = new Request(
      'http://localhost/api/v1/assignments/ABCD2345/submissions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '198.51.100.42',
        },
        body: JSON.stringify({
          studentName: 'Student 21',
          durationMs: 10000,
          itemResponses: [],
        }),
      }
    );
    const blockedRes = await postAssignmentSubmission(blockedReq, {
      params: Promise.resolve({ code: 'ABCD2345' }),
    });
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers.get('Retry-After')).toBe('60');
  });

  it('resolves offline sample assignments cleanly without teacher PII and serves leaderboard', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const found = await getPlayableAssignmentByCode('demo1001');
    expect(found.status).toBe('ok');
    if (found.status === 'ok') {
      expect(found.assignment.accessCode).toBe('DEMO1001');
      expect(found.assignment.registrationMode).toBe('enter_name');
      expect(found.assignment).not.toHaveProperty('teacherId');
      expect(found.assignment).not.toHaveProperty('email');
    }

    const missing = await getPlayableAssignmentByCode('NOPE9999');
    expect(missing.status).toBe('not_found');

    const lbRes = await getAssignmentLeaderboard(
      new Request('http://localhost/api/v1/assignments/DEMO1001/leaderboard'),
      { params: Promise.resolve({ code: 'DEMO1001' }) }
    );
    expect(lbRes.status).toBe(200);
    const lbBody = (await lbRes.json()) as {
      showLeaderboard: boolean;
      entries: { studentName: string; score: number }[];
    };
    expect(lbBody.showLeaderboard).toBe(true);
    expect(lbBody.entries.length).toBeGreaterThanOrEqual(5);
    expect(lbBody.entries[0]).not.toHaveProperty('itemResponses');
  });
});
