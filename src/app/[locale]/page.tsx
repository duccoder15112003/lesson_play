import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Check } from 'lucide-react';
import { HeroTabletPreview } from '@/components/illustrations/HeroTabletPreview';
import {
  BenefitIcon,
  Step1Illustration,
  Step2Illustration,
  Step3Illustration,
  type BenefitKey,
} from '@/components/illustrations/StepIllustrations';
import { TemplateThumbnail } from '@/components/illustrations/TemplateThumbnails';
import { Button } from '@/components/ui/button';
import { getStandardTemplates } from '@/features/templates/registry';
import { Link } from '@/i18n/routing';

interface StepMessage {
  number: string;
  title: string;
  description: string;
}

interface BenefitMessage {
  key: BenefitKey;
  title: string;
  description: string;
}

export default async function HomePage({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const tCommon = await getTranslations('common');
  const tHome = await getTranslations('common.home');

  const rawBullets = tHome.raw('heroBullets') as string[];
  const heroBullets = Array.isArray(rawBullets) ? rawBullets : [];

  const rawSteps = tHome.raw('steps') as StepMessage[];
  const steps = Array.isArray(rawSteps) ? rawSteps : [];

  const rawBenefits = tHome.raw('benefits') as BenefitMessage[];
  const benefits = Array.isArray(rawBenefits) ? rawBenefits : [];

  const standardTemplates = getStandardTemplates();

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* 1. Hero Card (2 columns) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8 lg:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <h1 className="text-[28px] sm:text-[38px] lg:text-[42px] font-extrabold leading-[1.15] tracking-tight text-[var(--color-text-primary)]">
              {tCommon('brand.heroHeadline')}
            </h1>

            <ul className="space-y-3">
              {heroBullets.map((bullet) => (
                <li key={bullet} className="flex items-start gap-2.5 text-[15px] sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100 text-[var(--color-feedback-correct)]">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2">
              <Button
                asChild
                size="lg"
                className="h-[49px] sm:h-[56px] w-full sm:w-auto px-7 text-base sm:text-[17px] font-bold"
              >
                <Link href="/account/basicsignup">
                  {tCommon('hero.cta')}
                </Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroTabletPreview />
          </div>
        </div>
      </section>

      {/* 2. Easy as 1-2-3 Card */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <div className="mb-6 text-center">
          <h2 className="text-[22px] sm:text-[28px] font-extrabold text-[var(--color-text-primary)]">
            {tHome('stepsTitle')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-2xl text-sm sm:text-[15px] text-[var(--color-text-secondary)]">
            {tHome('stepsSubtitle')}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className="flex flex-col items-center rounded-[8px] border border-[var(--color-border-subtle)] bg-[#FAFCFF] p-5 text-center"
            >
              <div className="mb-4 flex w-full justify-center">
                {index === 0 && <Step1Illustration />}
                {index === 1 && <Step2Illustration />}
                {index >= 2 && <Step3Illustration />}
              </div>
              <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-sm font-extrabold text-white">
                {step.number}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-primary)]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Built to save you time (3x2 benefits + 2 CTAs) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <div className="mb-7 text-center">
          <h2 className="text-[22px] sm:text-[28px] font-extrabold text-[var(--color-text-primary)]">
            {tHome('benefitsTitle')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-2xl text-sm sm:text-[15px] text-[var(--color-text-secondary)]">
            {tHome('benefitsSubtitle')}
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map((benefit) => (
            <div key={benefit.key} className="flex items-start gap-3.5">
              <BenefitIcon benefitKey={benefit.key} />
              <div>
                <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                  {benefit.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                  {benefit.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto font-bold">
            <Link href="/account/basicsignup">{tCommon('hero.cta')}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="w-full sm:w-auto font-bold"
          >
            <Link href="/community">{tCommon('nav.community')}</Link>
          </Button>
        </div>
      </section>

      {/* 4. Find out about our templates (2-col 12 Standard templates grid) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <div className="mb-7 text-center">
          <h2 className="text-[22px] sm:text-[28px] font-extrabold text-[var(--color-text-primary)]">
            {tHome('templatesTitle')}
          </h2>
          <p className="mx-auto mt-1.5 max-w-2xl text-sm sm:text-[15px] text-[var(--color-text-secondary)]">
            {tHome('templatesSubtitle')}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {standardTemplates.map((template) => {
            const name = appLocale === 'vi' ? template.nameVi : template.nameEn;
            const desc =
              appLocale === 'vi'
                ? template.shortDescVi
                : template.shortDescEn;

            return (
              <Link
                key={template.key}
                href={`/about/template/${template.slug}`}
                className="group flex overflow-hidden rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] transition-colors hover:border-[var(--color-brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
              >
                <div className="flex w-[34%] shrink-0 items-center justify-center bg-[var(--color-plan-standard-bg)] p-2.5">
                  <TemplateThumbnail
                    templateKey={template.key}
                    className="border-sky-100 bg-white"
                  />
                </div>
                <div className="flex w-[66%] flex-col justify-center p-3.5 sm:p-4">
                  <h3 className="text-base font-bold text-[var(--color-brand-link)] group-hover:underline">
                    {name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs sm:text-sm leading-relaxed text-[var(--color-text-secondary)]">
                    {desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center">
          <Button asChild size="lg" className="w-full sm:w-auto font-bold">
            <Link href="/account/basicsignup">{tCommon('hero.cta')}</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
