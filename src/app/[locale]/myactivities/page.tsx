import { Lock } from 'lucide-react';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { BRAND } from '@/config/brand';
import { listFolders } from '@/features/activities/folder-service';
import { MyActivitiesClient } from '@/features/activities/MyActivitiesClient';
import { listTags, listUserActivities } from '@/features/activities/service';
import type { EmbedAssignmentOption } from '@/features/player/EmbedModal';
import { Link } from '@/i18n/routing';
import type { PlanTier } from '@/lib/entitlements';
import { getPublicEnv, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('activities');
  return {
    title: `${t('title')} | ${BRAND.name}`,
    description: t('subtitle'),
  };
}

export default async function MyActivitiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('activities');

  let userId: string | null = null;
  let planTier: PlanTier = 'guest';

  const supabase = isSupabaseConfigured()
    ? await createSupabaseServerClient()
    : null;

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      userId = user.id;
    }
  }

  if (!supabase || !userId) {
    const nextTarget = '/myactivities';
    return (
      <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center justify-center px-4 py-12">
        <Card className="w-full" data-testid="myactivities-auth-gate">
          <CardHeader>
            <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-primary)]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-xl font-extrabold">
              {t('authGate.title')}
            </CardTitle>
            <CardDescription>{t('authGate.description')}</CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-2 sm:flex-row">
            <Button asChild size="touch" className="w-full sm:flex-1">
              <Link href={`/account/login?next=${encodeURIComponent(nextTarget)}`}>
                {t('authGate.loginCta')}
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="touch"
              className="w-full sm:flex-1"
            >
              <Link
                href={`/account/basicsignup?next=${encodeURIComponent(nextTarget)}`}
              >
                {t('authGate.signupCta')}
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const [
    profileRes,
    ownedActivities,
    savedActivities,
    folders,
    tags,
    assignmentsRes,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('plan_tier')
      .eq('id', userId)
      .maybeSingle(),
    listUserActivities(userId, { visibility: 'all' }),
    listUserActivities(userId, { visibility: 'saved' }),
    listFolders(userId),
    listTags(),
    supabase
      .from('assignments')
      .select('id, activity_id, title, access_code')
      .eq('teacher_id', userId)
      .order('created_at', { ascending: false }),
  ]);

  planTier = profileRes.data?.plan_tier ?? 'basic';

  const assignmentsByActivity: Record<string, EmbedAssignmentOption[]> = {};
  for (const row of assignmentsRes.data ?? []) {
    const existing = assignmentsByActivity[row.activity_id] ?? [];
    existing.push({
      id: row.id,
      title: row.title,
      accessCode: row.access_code,
    });
    assignmentsByActivity[row.activity_id] = existing;
  }

  const { appUrl } = getPublicEnv();

  return (
    <MyActivitiesClient
      initialOwnedActivities={ownedActivities}
      initialSavedActivities={savedActivities}
      initialFolders={folders}
      tags={tags}
      planTier={planTier}
      viewerUserId={userId}
      appOrigin={appUrl}
      initialAssignmentsByActivity={assignmentsByActivity}
    />
  );
}
