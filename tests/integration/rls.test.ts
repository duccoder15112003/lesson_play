import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database, Json } from '../../src/lib/supabase/types';

const supabaseUrl =
  process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

async function isSupabaseReachable(): Promise<boolean> {
  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return false;
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/`, {
      method: 'HEAD',
      headers: { apikey: supabaseAnonKey },
      signal: controller.signal,
    });
    return res.status < 500;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

const reachable = await isSupabaseReachable();

if (!reachable) {
  console.warn(
    '[rls.test] Skipping live Postgres RLS integration tests: ' +
      'Supabase instance is unreachable or SUPABASE_URL / ANON_KEY / SERVICE_ROLE_KEY are unset.'
  );
}

describe.skipIf(!reachable)('Supabase RLS, Quota Trigger & Safe RPC Integration', () => {
  let admin: SupabaseClient<Database>;
  let anonClient: SupabaseClient<Database>;
  let clientA: SupabaseClient<Database>;
  let clientB: SupabaseClient<Database>;

  let userAId = '';
  let userBId = '';
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const emailA = `rls-a-${suffix}@test.local`;
  const emailB = `rls-b-${suffix}@test.local`;
  const password = 'TestPassword123!';

  let privateActivityAId = '';
  let folderAId = '';
  let assignmentAId = '';
  const assignmentACode = `RLS${Math.floor(10000 + Math.random() * 89999)}`;

  beforeAll(async () => {
    admin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    anonClient = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const userARes = await admin.auth.admin.createUser({
      email: emailA,
      password,
      email_confirm: true,
      user_metadata: { display_name: 'Teacher A', country_code: 'VN', locale: 'vi' },
    });
    if (userARes.error || !userARes.data.user) {
      throw new Error(`Failed creating User A: ${userARes.error?.message}`);
    }
    userAId = userARes.data.user.id;

    const userBRes = await admin.auth.admin.createUser({
      email: emailB,
      password,
      email_confirm: true,
      user_metadata: { display_name: 'Teacher B', country_code: 'VN', locale: 'en' },
    });
    if (userBRes.error || !userBRes.data.user) {
      throw new Error(`Failed creating User B: ${userBRes.error?.message}`);
    }
    userBId = userBRes.data.user.id;

    clientA = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await clientA.auth.signInWithPassword({ email: emailA, password });

    clientB = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await clientB.auth.signInWithPassword({ email: emailB, password });

    const { data: folderData } = await clientA
      .from('folders')
      .insert({ owner_id: userAId, name: 'Private Folder A' })
      .select('id')
      .single();
    folderAId = folderData?.id ?? '';

    const sampleContent: Json = {
      schemaType: 'QUESTION_SET',
      items: [
        {
          id: 'q1',
          prompt: { text: '1 + 1 = ?' },
          options: [
            { id: 'o1', text: '2', isCorrect: true },
            { id: 'o2', text: '3', isCorrect: false },
          ],
        },
      ],
    };

    const { data: actData } = await clientA
      .from('activities')
      .insert({
        owner_id: userAId,
        folder_id: folderAId,
        title: 'User A Private Quiz',
        slug: 'user-a-private-quiz',
        schema_type: 'QUESTION_SET',
        content_json: sampleContent,
        default_template_key: 'quiz',
        visibility: 'private',
      })
      .select('id')
      .single();
    privateActivityAId = actData?.id ?? '';

    const { data: assignData } = await clientA
      .from('assignments')
      .insert({
        activity_id: privateActivityAId,
        teacher_id: userAId,
        access_code: assignmentACode,
        title: 'Assignment A',
        template_key: 'quiz',
        visual_style_key: 'classic',
        show_leaderboard: true,
      })
      .select('id')
      .single();
    assignmentAId = assignData?.id ?? '';

    await admin.from('submissions').insert({
      assignment_id: assignmentAId,
      student_name: 'Student One',
      score: 1,
      max_score: 1,
      duration_ms: 4200,
      item_responses_json: [{ itemId: 'q1', isCorrect: true }],
    });
  });

  afterAll(async () => {
    if (userAId) await admin.auth.admin.deleteUser(userAId);
    if (userBId) await admin.auth.admin.deleteUser(userBId);
  });

  it('prevents User B from reading User A private activities, folders, assignments, or submissions', async () => {
    const actRes = await clientB
      .from('activities')
      .select('id')
      .eq('id', privateActivityAId);
    expect(actRes.data).toEqual([]);

    const folderRes = await clientB
      .from('folders')
      .select('id')
      .eq('id', folderAId);
    expect(folderRes.data).toEqual([]);

    const assignRes = await clientB
      .from('assignments')
      .select('id')
      .eq('id', assignmentAId);
    expect(assignRes.data).toEqual([]);

    const subRes = await clientB
      .from('submissions')
      .select('id')
      .eq('assignment_id', assignmentAId);
    expect(subRes.data).toEqual([]);
  });

  it('prevents direct anonymous or authenticated inserts/reads on submissions', async () => {
    const readRes = await anonClient
      .from('submissions')
      .select('id')
      .eq('assignment_id', assignmentAId);
    expect(readRes.data).toEqual([]);

    const insertRes = await anonClient.from('submissions').insert({
      assignment_id: assignmentAId,
      student_name: 'Spoof',
      score: 100,
      max_score: 100,
      duration_ms: 10,
    });
    expect(insertRes.error).not.toBeNull();
  });

  it('enforces Basic 3-activity quota trigger on the 4th activity insert', async () => {
    const sampleContent: Json = {
      schemaType: 'ITEM_LIST',
      items: [
        { id: 'i1', prompt: { text: 'One' } },
        { id: 'i2', prompt: { text: 'Two' } },
      ],
    };

    // User A already has 1 activity; create 2nd and 3rd
    const ins2 = await clientA.from('activities').insert({
      owner_id: userAId,
      title: 'Quiz 2',
      slug: 'quiz-2',
      schema_type: 'ITEM_LIST',
      content_json: sampleContent,
      default_template_key: 'spin-the-wheel',
    });
    expect(ins2.error).toBeNull();

    const ins3 = await clientA.from('activities').insert({
      owner_id: userAId,
      title: 'Quiz 3',
      slug: 'quiz-3',
      schema_type: 'ITEM_LIST',
      content_json: sampleContent,
      default_template_key: 'spin-the-wheel',
    });
    expect(ins3.error).toBeNull();

    // 4th insert must fail with BASIC_QUOTA_EXCEEDED (42501)
    const ins4 = await clientA.from('activities').insert({
      owner_id: userAId,
      title: 'Quiz 4 Over Quota',
      slug: 'quiz-4-over-quota',
      schema_type: 'ITEM_LIST',
      content_json: sampleContent,
      default_template_key: 'spin-the-wheel',
    });
    expect(ins4.error).not.toBeNull();
    expect(ins4.error?.message).toContain('BASIC_QUOTA_EXCEEDED');
  });

  it('blocks privilege escalation on profiles and omits email from public_profiles', async () => {
    const escalationRes = await clientA
      .from('profiles')
      .update({ plan_tier: 'pro' })
      .eq('id', userAId);
    expect(escalationRes.error).not.toBeNull();

    const crossProfileRead = await clientB
      .from('profiles')
      .select('id, email')
      .eq('id', userAId);
    expect(crossProfileRead.data).toEqual([]);

    const publicView = await anonClient
      .from('public_profiles')
      .select('*')
      .eq('id', userAId)
      .single();
    expect(publicView.data?.display_name).toBe('Teacher A');
    expect(Object.keys(publicView.data ?? {})).not.toContain('email');
  });

  it('exposes only safe leaderboard fields via SECURITY DEFINER RPC without PII', async () => {
    const { data, error } = await anonClient.rpc('get_assignment_leaderboard', {
      p_access_code: assignmentACode,
    });
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
    expect(Object.keys(data?.[0] ?? {}).sort()).toEqual([
      'duration_ms',
      'max_score',
      'score',
      'student_name',
      'submitted_at',
    ]);
  });
});
