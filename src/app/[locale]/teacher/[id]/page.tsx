import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, Award, BookOpen, Heart, Play } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { EmptyStateIllustration } from '@/components/illustrations/StepIllustrations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BRAND } from '@/config/brand';
import { CommunityCard } from '@/features/community/CommunityCard';
import { getTeacherProfileWithActivities } from '@/features/community/service';
import { Link } from '@/i18n/routing';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const profile = await getTeacherProfileWithActivities(id);
  const t = await getTranslations({ locale, namespace: 'community' });

  if (!profile) {
    return { title: `${t('teacherProfileBadge')} | ${BRAND.name}` };
  }
  return {
    title: `${profile.teacher.displayName} | ${BRAND.name}`,
    description: t('publicActivities', { count: profile.activities.length }),
  };
}

function getInitials(displayName: string): string {
  const trimmed = displayName.trim();
  if (!trimmed) return 'T';
  const parts = trimmed.split(/\s+/);
  const first = parts[0]?.charAt(0) ?? '';
  const second = parts.length > 1 ? (parts[parts.length - 1]?.charAt(0) ?? '') : '';
  return (first + second).toUpperCase() || 'T';
}

export default async function TeacherProfilePage({
  params,
}: Readonly<{
  params: Promise<{ locale: string; id: string }>;
}>) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const [t, profile] = await Promise.all([
    getTranslations('community'),
    getTeacherProfileWithActivities(id),
  ]);

  if (!profile) {
    notFound();
  }

  const { teacher, activities, totalLikes, totalPlays } = profile;

  return (
    <main className="mx-auto w-full max-w-[1072px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/community">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('backToCommunity')}</span>
          </Link>
        </Button>
      </div>

      {/* Teacher Profile Header Card */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-xl font-extrabold text-[var(--color-brand-link)]"
              aria-hidden="true"
            >
              {getInitials(teacher.displayName)}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{t('teacherProfileBadge')}</Badge>
                {teacher.isVerifiedCreator && (
                  <Badge variant="gold" className="gap-1">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('verifiedCreator')}</span>
                  </Badge>
                )}
              </div>

              <h1 className="truncate text-2xl font-extrabold text-[var(--color-text-primary)] sm:text-[28px]">
                {teacher.displayName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-3.5 py-2 text-sm font-semibold text-[var(--color-text-primary)]">
              <BookOpen
                className="h-4 w-4 text-[var(--color-brand-primary)]"
                aria-hidden="true"
              />
              <span>{t('publicActivities', { count: activities.length })}</span>
            </div>

            <div className="flex items-center gap-2 rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-3.5 py-2 text-sm font-semibold text-[var(--color-text-primary)]">
              <Heart
                className="h-4 w-4 text-[var(--color-feedback-wrong)]"
                aria-hidden="true"
              />
              <span>{t('totalLikes', { count: totalLikes })}</span>
            </div>

            <div className="flex items-center gap-2 rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-3.5 py-2 text-sm font-semibold text-[var(--color-text-primary)]">
              <Play
                className="h-4 w-4 text-[var(--color-feedback-correct)]"
                aria-hidden="true"
              />
              <span>{t('totalPlays', { count: totalPlays })}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Teacher's Public Activities 4-column grid */}
      <section>
        {activities.length === 0 ? (
          <div
            data-testid="teacher-empty-activities"
            className="flex flex-col items-center justify-center rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-6 py-12 text-center"
          >
            <EmptyStateIllustration />
            <p className="mt-3 text-base font-bold text-[var(--color-text-primary)]">
              {t('noPublicActivities')}
            </p>
            <Button asChild variant="outline" size="touch" className="mt-4">
              <Link href="/community">{t('backToCommunity')}</Link>
            </Button>
          </div>
        ) : (
          <div
            data-testid="teacher-activities-grid"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            {activities.map((activity) => (
              <CommunityCard key={activity.id} activity={activity} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
