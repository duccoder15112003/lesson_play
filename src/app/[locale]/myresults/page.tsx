import { Lock } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { MyResultsList } from '@/features/results/MyResultsList';
import { listTeacherAssignments } from '@/features/results/service';
import { Link } from '@/i18n/routing';
import { getPublicEnv, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface MyResultsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function MyResultsPage({ params }: MyResultsPageProps) {
  const { locale } = await params;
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
        <Card className="w-full" data-testid="myresults-auth-gate">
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
              <Link href="/account/login?next=/myresults">
                {t('authGate.loginCta')}
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="touch"
              className="w-full sm:flex-1"
            >
              <Link href="/account/basicsignup?next=/myresults">
                {t('authGate.signupCta')}
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  const assignments = await listTeacherAssignments(userId);
  const { appUrl } = getPublicEnv();

  return (
    <MyResultsList
      initialAssignments={assignments}
      appOrigin={appUrl}
    />
  );
}
