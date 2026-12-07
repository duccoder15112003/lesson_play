import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import {
  SAMPLE_ACTIVITIES,
  SAMPLE_ASSIGNMENTS,
  SAMPLE_SUBMISSIONS,
  SAMPLE_TAGS,
  SAMPLE_TEACHERS,
} from '../src/features/templates/sample-activities';
import type { Database, Json } from '../src/lib/supabase/types';

const DEMO_PASSWORDS: Readonly<Record<string, string>> = {
  'basic@demo.local': 'DemoBasic123!',
  'standard@demo.local': 'DemoStandard123!',
  'pro@demo.local': 'DemoPro123!',
};

function loadEnvFileIfPresent(filename: string): void {
  const fullPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(fullPath)) {
    return;
  }
  const raw = fs.readFileSync(fullPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith('#')) {
      continue;
    }
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined || process.env[key] === '') {
      process.env[key] = value;
    }
  }
}

const SeedEnvSchema = z.object({
  supabaseUrl: z.string().url(),
  serviceRoleKey: z.string().min(1),
});

async function runSeed(): Promise<void> {
  loadEnvFileIfPresent('.env.local');
  loadEnvFileIfPresent('.env');

  const envParsed = SeedEnvSchema.safeParse({
    supabaseUrl:
      process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!envParsed.success) {
    console.error(
      'Missing SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. ' +
        'Configure .env.local before running `pnpm seed`.'
    );
    process.exit(1);
  }

  const supabase = createClient<Database>(
    envParsed.data.supabaseUrl,
    envParsed.data.serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  // 1. Ensure 3 demo users exist with confirmed emails & matching profiles
  const { data: existingUsersData, error: listUsersError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listUsersError) {
    throw new Error(`Failed to list auth users: ${listUsersError.message}`);
  }

  const userIdMap = new Map<string, string>();
  const existingByEmail = new Map(
    existingUsersData.users
      .filter((u) => typeof u.email === 'string')
      .map((u) => [u.email!.toLowerCase(), u])
  );

  for (const teacher of SAMPLE_TEACHERS) {
    const password = DEMO_PASSWORDS[teacher.email];
    if (!password) {
      throw new Error(`Missing demo password mapping for ${teacher.email}`);
    }

    const existingUser = existingByEmail.get(teacher.email.toLowerCase());
    let actualUserId = existingUser?.id;

    if (!existingUser) {
      const { data: created, error: createError } =
        await supabase.auth.admin.createUser({
          id: teacher.id,
          email: teacher.email,
          password,
          email_confirm: true,
          user_metadata: {
            display_name: teacher.displayName,
            country_code: teacher.countryCode,
            locale: teacher.locale,
          },
        });
      if (createError || !created.user) {
        throw new Error(
          `Failed to create demo user ${teacher.email}: ${createError?.message ?? 'unknown'}`
        );
      }
      actualUserId = created.user.id;
    } else {
      const { error: updateAuthError } =
        await supabase.auth.admin.updateUserById(existingUser.id, {
          password,
          email_confirm: true,
          user_metadata: {
            display_name: teacher.displayName,
            country_code: teacher.countryCode,
            locale: teacher.locale,
          },
        });
      if (updateAuthError) {
        throw new Error(
          `Failed to update demo user ${teacher.email}: ${updateAuthError.message}`
        );
      }
    }

    if (!actualUserId) {
      throw new Error(`Resolved empty user id for ${teacher.email}`);
    }
    userIdMap.set(teacher.id, actualUserId);

    const { error: profileError } = await supabase.from('profiles').upsert(
      {
        id: actualUserId,
        email: teacher.email,
        display_name: teacher.displayName,
        country_code: teacher.countryCode,
        locale: teacher.locale,
        plan_tier: teacher.planTier,
        is_verified_creator: teacher.isVerifiedCreator,
        accepted_terms_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (profileError) {
      throw new Error(
        `Failed to upsert profile for ${teacher.email}: ${profileError.message}`
      );
    }
  }

  // 2. Upsert localized tags
  const { data: upsertedTags, error: tagsError } = await supabase
    .from('tags')
    .upsert(
      SAMPLE_TAGS.map((tag) => ({
        id: tag.id,
        slug: tag.slug,
        category: tag.category,
        label_vi: tag.labelVi,
        label_en: tag.labelEn,
        sort_order: tag.sortOrder,
      })),
      { onConflict: 'slug' }
    )
    .select('id, slug');

  if (tagsError || !upsertedTags) {
    throw new Error(`Failed to upsert tags: ${tagsError?.message ?? 'unknown'}`);
  }

  const tagIdBySlug = new Map(upsertedTags.map((t) => [t.slug, t.id]));

  // 3. Upsert 42 bilingual activities safely (update if exists so Basic quota trigger won't block re-seeding)
  const { data: existingActivities, error: existingActError } = await supabase
    .from('activities')
    .select('id')
    .in(
      'id',
      SAMPLE_ACTIVITIES.map((a) => a.id)
    );

  if (existingActError) {
    throw new Error(
      `Failed to query existing activities: ${existingActError.message}`
    );
  }

  const existingActivityIds = new Set(
    (existingActivities ?? []).map((row) => row.id)
  );

  for (const activity of SAMPLE_ACTIVITIES) {
    const resolvedOwnerId = userIdMap.get(activity.ownerId) ?? activity.ownerId;
    const payload = {
      owner_id: resolvedOwnerId,
      title: activity.title,
      slug: activity.slug,
      instruction: activity.instruction,
      schema_type: activity.schemaType,
      content_json: activity.content as unknown as Json,
      default_template_key: activity.defaultTemplateKey,
      default_visual_style_key: activity.defaultVisualStyleKey,
      font_key: activity.fontKey,
      settings_json: activity.settings as unknown as Json,
      visibility: activity.visibility,
      locale: activity.locale,
      like_count: activity.likeCount,
      play_count: activity.playCount,
      created_at: activity.createdAt,
    };

    if (existingActivityIds.has(activity.id)) {
      const { error: updateErr } = await supabase
        .from('activities')
        .update(payload)
        .eq('id', activity.id);
      if (updateErr) {
        throw new Error(
          `Failed to update activity ${activity.id}: ${updateErr.message}`
        );
      }
    } else {
      const { error: insertErr } = await supabase
        .from('activities')
        .insert({ id: activity.id, ...payload });
      if (insertErr) {
        throw new Error(
          `Failed to insert activity ${activity.id}: ${insertErr.message}`
        );
      }
    }

    const desiredTagRows = activity.tagSlugs
      .map((slug) => tagIdBySlug.get(slug))
      .filter((id): id is string => typeof id === 'string')
      .map((tagId) => ({
        activity_id: activity.id,
        tag_id: tagId,
      }));

    if (desiredTagRows.length > 0) {
      const { error: actTagErr } = await supabase
        .from('activity_tags')
        .upsert(desiredTagRows, { onConflict: 'activity_id,tag_id' });
      if (actTagErr) {
        throw new Error(
          `Failed to upsert activity_tags for ${activity.id}: ${actTagErr.message}`
        );
      }
    }
  }

  // 4. Upsert sample assignments
  for (const assignment of SAMPLE_ASSIGNMENTS) {
    const resolvedTeacherId =
      userIdMap.get(assignment.teacherId) ?? assignment.teacherId;

    const { error: assignErr } = await supabase.from('assignments').upsert(
      {
        id: assignment.id,
        activity_id: assignment.activityId,
        teacher_id: resolvedTeacherId,
        access_code: assignment.accessCode,
        title: assignment.title,
        template_key: assignment.templateKey,
        visual_style_key: assignment.visualStyleKey,
        font_key: assignment.fontKey,
        locked_settings_json: assignment.lockedSettings as unknown as Json,
        registration_mode: assignment.registrationMode,
        deadline_at: assignment.deadlineAt,
        show_answers: assignment.showAnswers,
        show_leaderboard: assignment.showLeaderboard,
        allow_restart: assignment.allowRestart,
        status: assignment.status,
        created_at: assignment.createdAt,
      },
      { onConflict: 'id' }
    );
    if (assignErr) {
      throw new Error(
        `Failed to upsert assignment ${assignment.accessCode}: ${assignErr.message}`
      );
    }
  }

  // 5. Upsert sample submissions
  const { error: subErr } = await supabase.from('submissions').upsert(
    SAMPLE_SUBMISSIONS.map((submission) => ({
      id: submission.id,
      assignment_id: submission.assignmentId,
      student_name: submission.studentName,
      score: submission.score,
      max_score: submission.maxScore,
      duration_ms: submission.durationMs,
      item_responses_json: submission.itemResponses as unknown as Json,
      submitted_at: submission.submittedAt,
    })),
    { onConflict: 'id' }
  );

  if (subErr) {
    throw new Error(`Failed to upsert submissions: ${subErr.message}`);
  }

  console.log(
    JSON.stringify({
      status: 'ok',
      users: SAMPLE_TEACHERS.length,
      tags: SAMPLE_TAGS.length,
      activities: SAMPLE_ACTIVITIES.length,
      assignments: SAMPLE_ASSIGNMENTS.length,
      submissions: SAMPLE_SUBMISSIONS.length,
    })
  );
}

runSeed().catch((err: unknown) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
