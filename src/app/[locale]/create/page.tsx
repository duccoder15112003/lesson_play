import { Lock, ShieldAlert } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getActivityById } from '@/features/activities/service';
import { CreateStudioClient } from '@/features/editor/CreateStudioClient';
import {
  getTemplateByKey,
  isTemplateKey,
  type TemplateKey,
} from '@/features/templates/registry';
import { Link } from '@/i18n/routing';
import { can, type PlanTier } from '@/lib/entitlements';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

interface CreatePageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ edit?: string; template?: string }>;
}

export default async function CreatePage({
  params,
  searchParams,
}: CreatePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const t = await getTranslations('editor');

  let userId: string | null = null;
  let planTier: PlanTier = 'guest';
  let currentActivityCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        userId = user.id;
        const [profileRes, countRes] = await Promise.all([
          supabase
            .from('profiles')
            .select('plan_tier')
            .eq('id', user.id)
            .maybeSingle(),
          supabase
            .from('activities')
            .select('id', { count: 'exact', head: true })
            .eq('owner_id', user.id),
        ]);
        planTier = profileRes.data?.plan_tier ?? 'basic';
        currentActivityCount = countRes.count ?? 0;
      }
    }
  }

  if (!userId) {
    const nextTarget = query.edit
      ? `/create?edit=${encodeURIComponent(query.edit)}`
      : '/create';
    return (
      <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center justify-center px-4 py-12">
        <Card className="w-full">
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

  if (query.edit) {
    const existing = await getActivityById(query.edit, userId);
    if (!existing) {
      return (
        <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center justify-center px-4 py-12">
          <Card className="w-full">
            <CardHeader>
              <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-[var(--color-feedback-wrong)]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{t('editErrors.notFoundTitle')}</CardTitle>
              <CardDescription>{t('editErrors.notFoundDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild size="touch">
                <Link href="/myactivities">{t('editErrors.myActivities')}</Link>
              </Button>
              <Button asChild variant="outline" size="touch">
                <Link href="/">{t('editErrors.backHome')}</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
      );
    }

    if (existing.ownerId !== userId) {
      return (
        <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center justify-center px-4 py-12">
          <Card className="w-full">
            <CardHeader>
              <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-[var(--color-feedback-wrong)]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <CardTitle>{t('editErrors.forbiddenTitle')}</CardTitle>
              <CardDescription>{t('editErrors.forbiddenDescription')}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button asChild size="touch">
                <Link href={`/resource/${existing.id}/${existing.slug}`}>
                  {t('editErrors.backHome')}
                </Link>
              </Button>
              <Button asChild variant="outline" size="touch">
                <Link href="/myactivities">{t('editErrors.myActivities')}</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
      );
    }

    return (
      <CreateStudioClient
        planTier={planTier}
        currentActivityCount={currentActivityCount}
        initialActivity={existing}
      />
    );
  }

  let initialTemplateKey: TemplateKey | undefined;
  if (query.template && isTemplateKey(query.template)) {
    const meta = getTemplateByKey(query.template);
    if (
      meta &&
      can(planTier, 'activity:use_template', { templateTier: meta.tier }).allowed
    ) {
      initialTemplateKey = meta.key;
    }
  }

  return (
    <CreateStudioClient
      planTier={planTier}
      currentActivityCount={currentActivityCount}
      initialTemplateKey={initialTemplateKey}
    />
  );
}
