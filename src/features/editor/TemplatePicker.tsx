'use client';

import * as React from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { TemplateThumbnail } from '@/components/illustrations/TemplateThumbnails';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  getStandardTemplates,
  type TemplateKey,
  type TemplateMetadata,
} from '@/features/templates/registry';
import type { PlanTier } from '@/lib/entitlements';

export interface TemplatePickerProps {
  planTier: PlanTier;
  onSelectTemplate: (templateKey: TemplateKey) => void;
  onOpenAiModal: () => void;
  onRequireUpgrade: (featureName: string) => void;
}

export function TemplatePicker({
  onSelectTemplate,
  onOpenAiModal,
}: TemplatePickerProps) {
  const t = useTranslations('editor');
  const locale = useLocale();
  const [query, setQuery] = React.useState('');

  const standardTemplates = React.useMemo(() => getStandardTemplates(), []);

  const normalizedQuery = query.trim().toLowerCase();
  const filterList = React.useCallback(
    (list: readonly TemplateMetadata[]) => {
      if (!normalizedQuery) {
        return list;
      }
      return list.filter((tpl) => {
        const haystack = [
          tpl.nameEn,
          tpl.nameVi,
          tpl.shortDescEn,
          tpl.shortDescVi,
          tpl.key,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      });
    },
    [normalizedQuery]
  );

  const filteredStandard = React.useMemo(
    () => filterList(standardTemplates),
    [filterList, standardTemplates]
  );

  const handleCardClick = (tpl: TemplateMetadata) => {
    onSelectTemplate(tpl.key);
  };

  return (
    <div className="space-y-6">
      {/* Header + AI Quick CTA */}
      <div className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[var(--color-text-primary)]">
              {t('pickTemplate')}
            </h1>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {t('picker.subtitle')}
            </p>
          </div>
          <Button
            type="button"
            variant="promo"
            size="touch"
            onClick={onOpenAiModal}
            data-testid="picker-ai-cta"
            className="shrink-0 bg-[var(--color-promo-bg)] font-bold"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>{t('generateAi')}</span>
          </Button>
        </div>

        {/* Search bar */}
        <div className="mt-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('picker.searchPlaceholder')}
              aria-label={t('picker.searchPlaceholder')}
              className="h-11 pl-9 pr-10"
              data-testid="template-search-input"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('picker.clearSearch')}
                className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredStandard.length === 0 && (
        <div className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            {t('picker.noResults', { query: query.trim() })}
          </p>
          <Button
            type="button"
            variant="outline"
            size="touch"
            className="mt-3"
            onClick={() => setQuery('')}
          >
            {t('picker.clearSearch')}
          </Button>
        </div>
      )}

      {/* Standard (12) Section */}
      {filteredStandard.length > 0 && (
        <section
          aria-labelledby="standard-templates-heading"
          className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2
              id="standard-templates-heading"
              className="text-lg font-extrabold text-[var(--color-text-primary)]"
            >
              {t('picker.standardSection', { count: filteredStandard.length })}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredStandard.map((tpl) => (
              <TemplateCard
                key={tpl.key}
                template={tpl}
                locale={locale}
                onSelect={() => handleCardClick(tpl)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

interface TemplateCardProps {
  template: TemplateMetadata;
  locale: string;
  onSelect: () => void;
}

function TemplateCard({
  template,
  locale,
  onSelect,
}: TemplateCardProps) {
  const name = locale === 'vi' ? template.nameVi : template.nameEn;
  const description = locale === 'vi' ? template.shortDescVi : template.shortDescEn;

  return (
    <button
      type="button"
      onClick={onSelect}
      data-testid={`template-card-${template.key}`}
      className="group flex min-h-[44px] flex-col rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3 text-left transition hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-plan-standard-bg)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer"
    >
      <TemplateThumbnail templateKey={template.key} />
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-link)]">
          {name}
        </span>
      </div>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
        {description}
      </p>
    </button>
  );
}
