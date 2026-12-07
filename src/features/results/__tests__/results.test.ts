import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

interface ResultsMockState {
  userId: string | null;
  assignmentRow: {
    id: string;
    activity_id: string;
    teacher_id: string;
    access_code: string;
    title: string;
    template_key: string;
    registration_mode: 'enter_name' | 'anonymous';
    deadline_at: string | null;
    show_answers: boolean;
    show_leaderboard: boolean;
    allow_restart: boolean;
    status: 'active' | 'closed';
    created_at: string;
  } | null;
  submissions: {
    id: string;
    student_name: string;
    score: number;
    max_score: number;
    duration_ms: number;
    item_responses_json: unknown;
    submitted_at: string;
  }[];
  activityContent: Record<string, unknown>;
}

const resultsMock: ResultsMockState = {
  userId: 'teacher-a',
  assignmentRow: null,
  submissions: [],
  activityContent: {},
};

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: resultsMock.userId ? { id: resultsMock.userId } : null },
      })),
    },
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
                data: resultsMock.assignmentRow,
                error: null,
              })),
            })),
          })),
          update: vi.fn((patch: { status: 'active' | 'closed' }) => ({
            eq: vi.fn(() => ({
              eq: vi.fn(() => ({
                select: vi.fn(() => ({
                  single: vi.fn(async () => ({
                    data: resultsMock.assignmentRow
                      ? { id: resultsMock.assignmentRow.id, status: patch.status }
                      : null,
                    error: null,
                  })),
                })),
              })),
            })),
          })),
          delete: vi.fn(() => ({
            eq: vi.fn(() => ({
              eq: vi.fn(async () => ({ error: null })),
            })),
          })),
        };
      }
      if (table === 'submissions') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              order: vi.fn(async () => ({
                data: resultsMock.submissions,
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
                data: { content_json: resultsMock.activityContent },
                error: null,
              })),
            })),
          })),
        };
      }
      return {};
    }),
  })),
}));

import { GET as exportCsvGet } from '@/app/api/v1/results/[id]/export/route';
import {
  DELETE as deleteResult,
  GET as getResultDetail,
  PATCH as patchResultStatus,
} from '@/app/api/v1/results/[id]/route';
import {
  escapeCsvCell,
  formatSubmissionsCsv,
} from '@/features/results/analytics';

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-key');

  resultsMock.userId = 'teacher-a';
  resultsMock.assignmentRow = {
    id: 'assign-1',
    activity_id: 'act-1',
    teacher_id: 'teacher-a',
    access_code: 'RES12345',
    title: 'Quiz Results Demo',
    template_key: 'quiz',
    registration_mode: 'enter_name',
    deadline_at: null,
    show_answers: true,
    show_leaderboard: true,
    allow_restart: true,
    status: 'active',
    created_at: '2026-12-06T08:00:00.000Z',
  };
  resultsMock.activityContent = {
    schemaType: 'QUESTION_SET',
    items: [
      {
        id: 'q1',
        prompt: { text: 'Capital of Vietnam?' },
        options: [
          { id: 'a', text: 'Hà Nội', isCorrect: true },
          { id: 'b', text: 'Huế', isCorrect: false },
        ],
      },
      {
        id: 'q2',
        prompt: { text: '3 × 4 = ?' },
        options: [
          { id: 'c', text: '12', isCorrect: true },
          { id: 'd', text: '14', isCorrect: false },
        ],
      },
    ],
  };
  resultsMock.submissions = [
    {
      id: 's1',
      student_name: 'Nguyễn Minh Anh',
      score: 2,
      max_score: 2,
      duration_ms: 18500,
      item_responses_json: [
        {
          itemId: 'q1',
          promptText: 'Capital of Vietnam?',
          expectedText: 'Hà Nội',
          actualText: 'Hà Nội',
          isCorrect: true,
          timeMs: 9000,
        },
        {
          itemId: 'q2',
          promptText: '3 × 4 = ?',
          expectedText: '12',
          actualText: '12',
          isCorrect: true,
          timeMs: 9500,
        },
      ],
      submitted_at: '2026-12-06T09:10:00.000Z',
    },
    {
      id: 's2',
      student_name: '=CMD("calc")',
      score: 1,
      max_score: 2,
      duration_ms: 25000,
      item_responses_json: [
        {
          itemId: 'q1',
          promptText: 'Capital of Vietnam?',
          expectedText: 'Hà Nội',
          actualText: 'Hà Nội',
          isCorrect: true,
          timeMs: 11000,
        },
        {
          itemId: 'q2',
          promptText: '3 × 4 = ?',
          expectedText: '12',
          actualText: '14',
          isCorrect: false,
          timeMs: 14000,
        },
      ],
      submitted_at: '2026-12-06T09:15:00.000Z',
    },
  ];
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('results service, anti-IDOR & CSV formula injection protection', () => {
  it('enforces strict teacher ownership (403 IDOR block) across GET, PATCH, DELETE, and export', async () => {
    resultsMock.userId = 'teacher-b';

    const getRes = await getResultDetail(
      new Request('http://localhost/api/v1/results/assign-1'),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(getRes.status).toBe(403);
    expect(getRes.headers.get('Content-Type')).toContain('application/problem+json');

    const patchRes = await patchResultStatus(
      new Request('http://localhost/api/v1/results/assign-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'closed' }),
      }),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(patchRes.status).toBe(403);

    const deleteRes = await deleteResult(
      new Request('http://localhost/api/v1/results/assign-1', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(deleteRes.status).toBe(403);

    const exportRes = await exportCsvGet(
      new Request('http://localhost/api/v1/results/assign-1/export'),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(exportRes.status).toBe(403);
  });

  it('returns computed KPIs, distribution buckets, and question stats to the owning teacher', async () => {
    const res = await getResultDetail(
      new Request('http://localhost/api/v1/results/assign-1'),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      kpis: {
        submissionCount: number;
        avgScore: number;
        avgAccuracyPct: number;
        highestScore: { score: number; studentName: string } | null;
        fastestDurationMs: number | null;
      };
      scoreDistribution: { range: string; count: number }[];
      questionStats: { itemId: string; accuracyPct: number }[];
    };

    expect(body.kpis.submissionCount).toBe(2);
    expect(body.kpis.avgScore).toBe(1.5);
    expect(body.kpis.avgAccuracyPct).toBe(75);
    expect(body.kpis.highestScore?.score).toBe(2);
    expect(body.kpis.highestScore?.studentName).toBe('Nguyễn Minh Anh');
    expect(body.kpis.fastestDurationMs).toBe(18500);

    const bucket41_60 = body.scoreDistribution.find((b) => b.range === '41-60%');
    const bucket81_100 = body.scoreDistribution.find((b) => b.range === '81-100%');
    expect(bucket41_60?.count).toBe(1);
    expect(bucket81_100?.count).toBe(1);

    expect(body.questionStats).toHaveLength(2);
    expect(body.questionStats[0]?.accuracyPct).toBe(100);
    expect(body.questionStats[1]?.accuracyPct).toBe(50);

    const patchRes = await patchResultStatus(
      new Request('http://localhost/api/v1/results/assign-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'closed' }),
      }),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(patchRes.status).toBe(200);

    const deleteRes = await deleteResult(
      new Request('http://localhost/api/v1/results/assign-1', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(deleteRes.status).toBe(204);
  });

  it('neutralizes CSV formula injection payloads and streams UTF-8 BOM CSV from /export', async () => {
    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(escapeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeCsvCell('-1+1')).toBe("'-1+1");
    expect(escapeCsvCell('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(escapeCsvCell(' =1+1')).toBe("' =1+1");
    expect(escapeCsvCell('Trần, Minh')).toBe('"Trần, Minh"');

    const csvText = formatSubmissionsCsv({
      assignmentTitle: '=HYPERLINK("http://evil.example","Click")',
      accessCode: 'RES12345',
      submissions: [
        {
          id: 's-1',
          studentName: '+1+1',
          score: 5,
          maxScore: 5,
          accuracyPct: 100,
          durationMs: 12000,
          itemResponses: [],
          submittedAt: '2026-12-06T10:00:00.000Z',
        },
      ],
    });
    expect(csvText.startsWith('\uFEFF')).toBe(true);
    expect(csvText).toContain(`"'=HYPERLINK(""http://evil.example"",""Click"")"`);
    expect(csvText).toContain("'+1+1");

    const exportRes = await exportCsvGet(
      new Request('http://localhost/api/v1/results/assign-1/export'),
      { params: Promise.resolve({ id: 'assign-1' }) }
    );
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers.get('Content-Type')).toContain('text/csv; charset=utf-8');
    expect(exportRes.headers.get('Content-Disposition')).toContain(
      'attachment; filename="lessonplay-RES12345-results.csv"'
    );
    const rawBytes = new Uint8Array(await exportRes.arrayBuffer());
    expect(rawBytes[0]).toBe(0xef);
    expect(rawBytes[1]).toBe(0xbb);
    expect(rawBytes[2]).toBe(0xbf);
    const bodyText = new TextDecoder('utf-8', { ignoreBOM: true }).decode(rawBytes);
    expect(bodyText).toContain(`"'=CMD(""calc"")"`);
    expect(bodyText).toContain('Nguyễn Minh Anh');
  });
});
