import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Award, Check, Heart, Printer, ClipboardCheck } from 'lucide-react';
import { TemplateThumbnail } from '@/components/illustrations/TemplateThumbnails';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  getStandardTemplates,
  getTemplateBySlug,
  STANDARD_TEMPLATE_KEYS,
  type StandardTemplateKey,
} from '@/features/templates/registry';
import {
  getPublicSampleActivities,
  type SampleActivity,
} from '@/features/templates/sample-activities';
import { Link } from '@/i18n/routing';

interface TemplateStepItem {
  title: string;
  description: string;
}

interface UseCaseItem {
  title: string;
  description: string;
}

interface ComparisonRow {
  feature: string;
  lessonplay: string;
  alternative: string;
}

interface FaqItem {
  q: string;
  a: string;
}

interface PerTemplateSeoData {
  heroSummary: string;
  useCases: UseCaseItem[];
  faqs: FaqItem[];
}

export function generateStaticParams() {
  return STANDARD_TEMPLATE_KEYS.map((slug) => ({ slug }));
}

function getExamplesForTemplate(
  slug: StandardTemplateKey
): readonly SampleActivity[] {
  const publicSamples = getPublicSampleActivities();
  const directMatches = publicSamples.filter(
    (act) => act.defaultTemplateKey === slug
  );
  if (directMatches.length >= 4) {
    return directMatches.slice(0, 4);
  }
  const remainder = publicSamples
    .filter((act) => act.defaultTemplateKey !== slug)
    .slice(0, 4 - directMatches.length);
  return [...directMatches, ...remainder];
}

export default async function TemplateDetailPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string; slug: string }>;
}>) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const template = getTemplateBySlug(slug);
  if (!template || template.tier !== 'basic') {
    notFound();
  }

  const standardKey = template.key as StandardTemplateKey;
  const templateName = appLocale === 'vi' ? template.nameVi : template.nameEn;
  const templateDesc =
    appLocale === 'vi' ? template.shortDescVi : template.shortDescEn;

  const t = await getTranslations('common.templateSeo');

  const perTemplateMap = t.raw('templates') as Record<
    string,
    PerTemplateSeoData | undefined
  >;
  const detailData = perTemplateMap[standardKey];
  if (!detailData) {
    notFound();
  }

  const rawSteps = t.raw('howItWorksSteps') as TemplateStepItem[];
  const howItWorksSteps = Array.isArray(rawSteps) ? rawSteps : [];

  const rawRows = t.raw('comparisonRows') as ComparisonRow[];
  const comparisonRows = Array.isArray(rawRows) ? rawRows : [];

  const examples = getExamplesForTemplate(standardKey);
  const relatedTemplates = getStandardTemplates()
    .filter((item) => item.key !== template.key)
    .slice(0, 6);

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* 1. Hero Section */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="md:col-span-4">
            <TemplateThumbnail
              templateKey={template.key}
              className="shadow-xs"
            />
          </div>

          <div className="space-y-3 md:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">{t('badge')}</Badge>
              <Badge variant="secondary" className="gap-1">
                <Printer className="h-3 w-3" />
                {template.supportsPrintable
                  ? t('supportsPrintable')
                  : t('noPrintable')}
              </Badge>
              <Badge variant="secondary" className="gap-1">
                <ClipboardCheck className="h-3 w-3" />
                {template.supportsAssignment
                  ? t('supportsAssignment')
                  : t('noAssignment')}
              </Badge>
            </div>

            <h1 className="text-[28px] sm:text-[34px] font-extrabold leading-tight text-[var(--color-text-primary)]">
              {templateName}
            </h1>

            <p className="text-sm sm:text-base font-medium text-[var(--color-text-primary)]">
              {templateDesc}
            </p>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {detailData.heroSummary}
            </p>

            <div className="pt-1">
              <Button asChild size="lg" className="font-bold">
                <Link href={`/create?template=${template.slug}`}>
                  {t('createCta', { name: templateName })}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Examples from other teachers (4-col Community grid) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
              {t('examplesTitle')}
            </h2>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {t('examplesSubtitle', { name: templateName })}
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href={`/community?template=${template.slug}`}>
              {t('showAllExamples')}
            </Link>
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {examples.map((example) => {
            const tplMeta = getTemplateBySlug(example.defaultTemplateKey);
            const tplLabel = tplMeta
              ? appLocale === 'vi'
                ? tplMeta.nameVi
                : tplMeta.nameEn
              : example.defaultTemplateKey;

            return (
              <Link
                key={example.id}
                href={`/resource/${example.id}/${example.slug}`}
                className="group flex flex-col overflow-hidden rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3 transition-colors hover:border-[var(--color-brand-primary)]"
              >
                <TemplateThumbnail templateKey={example.defaultTemplateKey} />
                <h3 className="mt-2.5 line-clamp-2 text-sm font-bold text-[var(--color-brand-link)] group-hover:underline">
                  {example.title}
                </h3>
                <p className="mt-1 flex items-center gap-1 text-xs text-[var(--color-text-secondary)]">
                  <span>{example.authorName}</span>
                  {example.authorVerified && (
                    <Award
                      className="h-3.5 w-3.5 text-[var(--color-badge-gold)]"
                      aria-hidden="true"
                    />
                  )}
                </p>
                <div className="mt-auto flex items-center justify-between pt-2 text-xs text-[var(--color-text-secondary)]">
                  <span className="font-medium">{tplLabel}</span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3" />
                    {example.likeCount}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. How it works (5 steps) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <h2 className="mb-5 text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
          {t('howItWorksTitle')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {howItWorksSteps.map((step, index) => (
            <div
              key={step.title}
              className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[#FAFCFF] p-4"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-xs font-extrabold text-white">
                {index + 1}
              </span>
              <h3 className="mt-2.5 text-sm font-bold text-[var(--color-text-primary)]">
                {step.title.replace(/\{name\}/g, templateName)}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                {step.description.replace(/\{name\}/g, templateName)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. When should teachers use this? (5 pedagogical use-cases) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <h2 className="mb-5 text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
          {t('useCasesTitle', { name: templateName })}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {detailData.useCases.map((useCase, idx) => (
            <div
              key={useCase.title}
              className="rounded-[8px] border border-[var(--color-border-subtle)] p-4"
            >
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-brand-link)]">
                0{idx + 1}
              </span>
              <h3 className="mt-1 text-base font-bold text-[var(--color-text-primary)]">
                {useCase.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {useCase.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Benefits comparison table (9 rows) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <h2 className="mb-5 text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
          {t('comparisonTitle')}
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]">
                <th className="px-4 py-3 font-bold text-[var(--color-text-primary)]">
                  {t('comparisonHeaders.feature')}
                </th>
                <th className="px-4 py-3 font-bold text-[var(--color-brand-link)]">
                  {t('comparisonHeaders.lessonplay')}
                </th>
                <th className="px-4 py-3 font-bold text-[var(--color-text-secondary)]">
                  {t('comparisonHeaders.alternative')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-divider)]">
              {comparisonRows.map((row) => (
                <tr key={row.feature}>
                  <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                    {row.feature}
                  </td>
                  <td className="px-4 py-3 bg-[var(--color-plan-standard-bg)]/50 font-semibold text-[var(--color-text-primary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-4 w-4 shrink-0 text-[var(--color-feedback-correct)]" />
                      {row.lessonplay}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {row.alternative}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex justify-center">
          <Button asChild size="lg" className="font-bold">
            <Link href={`/create?template=${template.slug}`}>
              {t('createCta', { name: templateName })}
            </Link>
          </Button>
        </div>
      </section>

      {/* 6. Frequently asked questions (10-item accordion) */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <h2 className="mb-5 text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
          {t('faqTitle')}
        </h2>
        <Accordion type="single" collapsible className="space-y-2.5">
          {detailData.faqs.map((faq, idx) => (
            <AccordionItem key={faq.q} value={`tpl-faq-${idx}`}>
              <AccordionTrigger>{faq.q}</AccordionTrigger>
              <AccordionContent>{faq.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* 7. Related templates */}
      <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8">
        <h2 className="mb-5 text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
          {t('relatedTitle')}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {relatedTemplates.map((rel) => {
            const relName = appLocale === 'vi' ? rel.nameVi : rel.nameEn;
            const relDesc =
              appLocale === 'vi' ? rel.shortDescVi : rel.shortDescEn;
            return (
              <Link
                key={rel.key}
                href={`/about/template/${rel.slug}`}
                className="flex items-center gap-3 rounded-[8px] border border-[var(--color-border-subtle)] p-3 transition-colors hover:border-[var(--color-brand-primary)]"
              >
                <div className="w-20 shrink-0">
                  <TemplateThumbnail templateKey={rel.key} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--color-brand-link)]">
                    {relName}
                  </p>
                  <p className="line-clamp-2 text-xs text-[var(--color-text-secondary)]">
                    {relDesc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}
