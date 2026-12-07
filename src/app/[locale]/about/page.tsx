import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Layers, ShieldCheck } from 'lucide-react';
import {
  CoppaBadgeSvg,
  FerpaBadgeSvg,
} from '@/components/illustrations/StepIllustrations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/routing';

interface AboutMetric {
  value: string;
  label: string;
}

export default async function AboutPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('common.about');
  const tFooter = await getTranslations('common.footer');

  const rawMetrics = t.raw('metrics') as AboutMetric[];
  const metrics = Array.isArray(rawMetrics) ? rawMetrics : [];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8 lg:p-10">
        <div className="space-y-3 text-center">
          <Badge variant="default">{t('badge')}</Badge>
          <h1 className="text-[28px] sm:text-[36px] font-extrabold leading-tight text-[var(--color-text-primary)]">
            {t('title')}
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
            {t('subtitle')}
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="mt-8">
          <h2 className="mb-4 text-center text-sm font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
            {t('metricsTitle')}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <div
                key={metric.label}
                className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-plan-standard-bg)] p-4 text-center"
              >
                <p className="text-3xl font-extrabold text-[var(--color-plan-standard-cta)]">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs sm:text-sm font-medium text-[var(--color-text-primary)]">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Philosophy & Compliance */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="rounded-[8px] border border-[var(--color-border-subtle)] p-5 space-y-2.5">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-primary)]">
              <Layers className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-extrabold text-[var(--color-text-primary)]">
              {t('philosophyTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {t('philosophyBody')}
            </p>
          </div>

          <div
            id="compliance"
            className="scroll-mt-20 rounded-[8px] border border-[var(--color-border-subtle)] p-5 space-y-3"
          >
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--color-plan-pro-bg)] text-[var(--color-plan-pro-accent)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-extrabold text-[var(--color-text-primary)]">
              {t('complianceTitle')}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {t('complianceBody')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <CoppaBadgeSvg label={tFooter('coppaLabel')} />
              <FerpaBadgeSvg label={tFooter('ferpaLabel')} />
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-8 rounded-[8px] border border-[var(--color-border-subtle)] bg-[#FAFCFF] p-6 text-center">
          <h2 className="text-xl font-extrabold text-[var(--color-text-primary)]">
            {t('ctaTitle')}
          </h2>
          <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto font-bold">
              <Link href="/account/basicsignup">{t('ctaPrimary')}</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto font-bold"
            >
              <Link href="/community">{t('ctaSecondary')}</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  );
}
