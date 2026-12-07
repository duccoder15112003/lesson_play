import { Lock, SearchX, ShieldAlert } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AssignmentDetailClient } from '@/features/results/AssignmentDetailClient';
import {
  getAssignmentResultsDetail,
  ResultsServiceError,
} from '@/features/results/service';
import { Link } from '@/i18n/routing';
import { getPublicEnv, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface AssignmentDetailPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function AssignmentDetailPage({
  params,
}: AssignmentDetailPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('results');

  let userId: string | null = null;
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id ?? null;
    }
  }

  if (!userId) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center justify-center px-4 py-12">
        <Card className="w-full" data-testid="myresults-detail-auth-gate">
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
              <Link href={`/account/login?next=${encodeURIComponent(`/myresults/${id}`)}`}>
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
                href={`/account/basicsignup?next=${encodeURIComponent(`/myresults/${id}`)}`}
              >
                {t('authGate.signupCta')}
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  let detail: Awaited<ReturnType<typeof getAssignmentResultsDetail>> | null = null;
  let isForbidden = false;

  try {
    detail = await getAssignmentResultsDetail(userId, id);
  } catch (err) {
    isForbidden = err instanceof ResultsServiceError && err.problem.status === 403;
  }

  if (!detail) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-140px)] max-w-lg items-center justify-center px-4 py-12">
        <Card className="w-full" data-testid="myresults-detail-error">
          <CardHeader>
            <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-[var(--color-feedback-wrong)]">
              {isForbidden ? (
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              ) : (
                <SearchX className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <CardTitle className="text-xl font-extrabold">
              {isForbidden
                ? t('detail.forbiddenTitle')
                : t('detail.notFoundTitle')}
            </CardTitle>
            <CardDescription>
              {isForbidden
                ? t('detail.forbiddenDesc')
                : t('detail.notFoundDesc')}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button asChild size="touch" className="w-full">
              <Link href="/myresults">{t('detail.backToList')}</Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const { appUrl } = getPublicEnv();
  return <AssignmentDetailClient initialDetail={detail} appOrigin={appUrl} />;
}
