import { CalendarOff, Lock, SearchX } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { BrandLogo } from '@/components/illustrations/BrandLogo';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getPlayableAssignmentByCode } from '@/features/assignments/service';
import { StudentPlayClient } from '@/features/assignments/StudentPlayClient';
import { Link } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

interface PlayAssignmentPageProps {
  params: Promise<{ locale: string; code: string }>;
}

export default async function PlayAssignmentPage({
  params,
}: PlayAssignmentPageProps) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('results.play');

  const lookup = await getPlayableAssignmentByCode(code);

  if (lookup.status !== 'ok') {
    const isClosed = lookup.status === 'closed';
    const isExpired = lookup.status === 'expired';

    const title = isClosed
      ? t('closedTitle')
      : isExpired
        ? t('expiredTitle')
        : t('notFoundTitle');

    const description = isClosed
      ? t('closedDesc', { title: lookup.title })
      : isExpired
        ? t('expiredDesc', { title: lookup.title })
        : t('notFoundDesc', { code: lookup.accessCode || code });

    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-bg-canvas)] px-4 py-10">
        <div className="mb-6">
          <BrandLogo size="md" />
        </div>
        <Card className="w-full max-w-md" data-testid="assignment-unavailable-card">
          <CardHeader>
            <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]">
              {isClosed ? (
                <Lock className="h-5 w-5" aria-hidden="true" />
              ) : isExpired ? (
                <CalendarOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <SearchX className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <CardTitle className="text-xl font-extrabold">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent />
          <CardFooter>
            <Button asChild size="touch" className="w-full">
              <Link href="/">{t('backHome')}</Link>
            </Button>
          </CardFooter>
        </Card>
      </main>
    );
  }

  return <StudentPlayClient assignment={lookup.assignment} />;
}
