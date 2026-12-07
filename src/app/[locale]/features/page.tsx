import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Check } from 'lucide-react';
import { FeatureIllustration } from '@/components/illustrations/StepIllustrations';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';

interface FeatureFaqItem {
  q: string;
  a: string;
}

interface FeatureSectionData {
  id: string;
  navLabel: string;
  title: string;
  description: string;
  highlights: string[];
  faqs: FeatureFaqItem[];
}

export default async function FeaturesPage({
  params,
}: Readonly<{
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('common.features');

  const rawSections = t.raw('sections') as FeatureSectionData[];
  const sections = Array.isArray(rawSections) ? rawSections : [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-6 sm:p-8 lg:p-10">
        {/* Page Header */}
        <header className="space-y-3 text-center">
          <Badge variant="default">{t('badge')}</Badge>
          <h1 className="text-[28px] sm:text-[36px] font-extrabold leading-tight text-[var(--color-text-primary)]">
            {t('title')}
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base text-[var(--color-text-secondary)]">
            {t('subtitle')}
          </p>
        </header>

        {/* 8 Anchor Sub-navigation Links */}
        <nav
          aria-label={t('quickNavLabel')}
          className="mt-6 flex flex-wrap items-center justify-center gap-2 border-y border-[var(--color-divider)] py-4"
        >
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="inline-flex min-h-[36px] items-center rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-plan-standard-bg)] hover:text-[var(--color-brand-link)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
            >
              {section.navLabel}
            </a>
          ))}
        </nav>

        {/* 8 Alternating 2-Column Feature Sections */}
        <div className="divide-y divide-[var(--color-divider)]">
          {sections.map((section, idx) => {
            const reverseOnDesktop = idx % 2 === 1;

            return (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-20 py-8 sm:py-10"
              >
                <div className="grid items-center gap-8 md:grid-cols-12">
                  <div
                    className={cn(
                      'space-y-4 md:col-span-7',
                      reverseOnDesktop && 'md:order-2'
                    )}
                  >
                    <h2 className="text-[22px] sm:text-[26px] font-extrabold text-[var(--color-text-primary)]">
                      {section.title}
                    </h2>
                    <p className="text-sm sm:text-base leading-relaxed text-[var(--color-text-secondary)]">
                      {section.description}
                    </p>

                    <ul className="space-y-2">
                      {section.highlights.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-sm text-[var(--color-text-primary)]"
                        >
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-feedback-correct)]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    {section.faqs.length > 0 && (
                      <Accordion type="single" collapsible className="space-y-2 pt-2">
                        {section.faqs.map((faq, fIdx) => (
                          <AccordionItem
                            key={faq.q}
                            value={`${section.id}-faq-${fIdx}`}
                          >
                            <AccordionTrigger>{faq.q}</AccordionTrigger>
                            <AccordionContent>{faq.a}</AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    )}
                  </div>

                  <div
                    className={cn(
                      'flex justify-center md:col-span-5',
                      reverseOnDesktop && 'md:order-1'
                    )}
                  >
                    <FeatureIllustration sectionId={section.id} />
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <div className="mt-4 rounded-[8px] border border-sky-200 bg-[var(--color-plan-standard-bg)] p-6 text-center sm:p-8">
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)]">
            {t('ctaBannerTitle')}
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-secondary)]">
            {t('ctaBannerDesc')}
          </p>
          <div className="mt-4">
            <Button asChild size="lg" className="font-bold">
              <Link href="/account/basicsignup">{t('ctaBannerButton')}</Link>
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
