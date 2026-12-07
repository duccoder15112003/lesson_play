'use client';

import * as React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { EmptyStateIllustration } from '@/components/illustrations/StepIllustrations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { getStandardTemplates } from '@/features/templates/registry';
import type { PlanTier } from '@/lib/entitlements';
import { cn } from '@/lib/utils';
import { CommunityCard } from './CommunityCard';
import { CommunityTagBrowser } from './CommunityTagBrowser';
import type {
  CommunityActivityItem,
  CommunitySearchResult,
  CommunityTagDto,
} from './schemas';

export interface CommunityClientProps {
  initialData: CommunitySearchResult;
  tags: readonly CommunityTagDto[];
  planTier: PlanTier;
  initialFilters: {
    q: string;
    tag: string;
    template: string;
    locale: 'all' | 'vi' | 'en';
    page: number;
  };
  initialSearchLocked?: boolean;
}

const SKELETON_CARD_COUNT = 8;

export function CommunityClient({
  initialData,
  tags,
  initialFilters,
}: CommunityClientProps) {
  const t = useTranslations('community');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const standardTemplates = React.useMemo(() => getStandardTemplates(), []);

  const [items, setItems] = React.useState<CommunityActivityItem[]>(
    initialData.items
  );
  const [total, setTotal] = React.useState(initialData.total);
  const [page, setPage] = React.useState(initialData.page);
  const [totalPages, setTotalPages] = React.useState(initialData.totalPages);

  const [searchInput, setSearchInput] = React.useState(initialFilters.q);
  const [activeQuery, setActiveQuery] = React.useState(initialFilters.q);
  const [activeTag, setActiveTag] = React.useState(initialFilters.tag);
  const [activeTemplate, setActiveTemplate] = React.useState(
    initialFilters.template
  );

  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const syncUrlParams = React.useCallback(
    (next: { q: string; tag: string; template: string; page: number }) => {
      if (typeof window === 'undefined') return;
      const url = new URL(window.location.href);
      if (next.q) url.searchParams.set('q', next.q);
      else url.searchParams.delete('q');

      if (next.tag) url.searchParams.set('tag', next.tag);
      else url.searchParams.delete('tag');

      if (next.template) url.searchParams.set('template', next.template);
      else url.searchParams.delete('template');

      if (next.page > 1) url.searchParams.set('page', String(next.page));
      else url.searchParams.delete('page');

      window.history.replaceState({}, '', url.toString());
    },
    []
  );

  const fetchCommunity = React.useCallback(
    async (next: {
      q: string;
      tag: string;
      template: string;
      page: number;
    }) => {
      setIsLoading(true);
      setErrorMsg(null);
      syncUrlParams(next);

      try {
        const params = new URLSearchParams();
        if (next.q) params.set('q', next.q);
        if (next.tag) params.set('tag', next.tag);
        if (next.template) params.set('template', next.template);
        if (initialFilters.locale !== 'all') {
          params.set('locale', initialFilters.locale);
        }
        params.set('page', String(next.page));

        const res = await fetch(`/api/v1/community?${params.toString()}`);
        if (!res.ok) {
          setErrorMsg(t('errorTitle'));
          return;
        }

        const data = (await res.json()) as CommunitySearchResult;
        setItems(data.items);
        setTotal(data.total);
        setPage(data.page);
        setTotalPages(data.totalPages);
      } catch {
        setErrorMsg(t('errorTitle'));
      } finally {
        setIsLoading(false);
      }
    },
    [initialFilters.locale, syncUrlParams, t]
  );

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchInput.trim();
    setActiveQuery(trimmed);
    void fetchCommunity({
      q: trimmed,
      tag: activeTag,
      template: activeTemplate,
      page: 1,
    });
  };

  const handleSelectTag = (nextTag: string) => {
    setActiveTag(nextTag);
    void fetchCommunity({
      q: activeQuery,
      tag: nextTag,
      template: activeTemplate,
      page: 1,
    });
  };

  const handleSelectTemplate = (nextTemplate: string) => {
    setActiveTemplate(nextTemplate);
    void fetchCommunity({
      q: activeQuery,
      tag: activeTag,
      template: nextTemplate,
      page: 1,
    });
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setActiveQuery('');
    setActiveTag('');
    setActiveTemplate('');
    void fetchCommunity({
      q: '',
      tag: '',
      template: '',
      page: 1,
    });
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > totalPages || isLoading) return;
    void fetchCommunity({
      q: activeQuery,
      tag: activeTag,
      template: activeTemplate,
      page: nextPage,
    });
  };

  const hasActiveFilters = Boolean(activeQuery || activeTag || activeTemplate);

  return (
    <main className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:py-8">
      <div className="space-y-5">
        {/* Main Column */}
        <div className="min-w-0 space-y-5">
          {/* Header + Search */}
          <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-[26px] font-bold leading-tight text-[var(--color-text-primary)] sm:text-[32px]">
                  {t('title')}
                </h1>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  {t('subtitle')}
                </p>
              </div>
            </div>

            <form
              role="search"
              onSubmit={handleSearchSubmit}
              className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  aria-label={t('searchPlaceholder')}
                  data-testid="community-search-input"
                  className="h-11 pl-9"
                />
              </div>

              <Button
                type="submit"
                size="touch"
                data-testid="community-search-btn"
                className="shrink-0 font-bold"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>{t('searchButton')}</span>
              </Button>
            </form>
          </section>

          {/* Locale-aware Browse by Tag */}
          <CommunityTagBrowser
            tags={tags}
            activeTag={activeTag}
            onSelectTag={handleSelectTag}
          />

          {/* Template Filter Chips + Result Count */}
          <section className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                {t('templateFilter')}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {t('resultsCount', { count: items.length, total })}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    data-testid="community-clear-filters"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-brand-link)] hover:underline cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t('clearFilters')}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectTemplate('')}
                aria-pressed={activeTemplate === ''}
                data-testid="community-template-all"
                className={cn(
                  'inline-flex min-h-[34px] items-center rounded-[4px] border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                  activeTemplate === ''
                    ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)]'
                )}
              >
                {t('allTemplates')}
              </button>

              {standardTemplates.map((tpl) => {
                const isSelected = activeTemplate === tpl.key;
                const label = appLocale === 'vi' ? tpl.nameVi : tpl.nameEn;
                return (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() =>
                      handleSelectTemplate(isSelected ? '' : tpl.key)
                    }
                    aria-pressed={isSelected}
                    data-testid={`community-template-${tpl.key}`}
                    className={cn(
                      'inline-flex min-h-[34px] items-center rounded-[4px] border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                      isSelected
                        ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)]'
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4-column Activity Grid + Loading / Error / Empty states */}
          <section aria-live="polite">
            {isLoading ? (
              <div
                data-testid="community-loading-skeleton"
                aria-label={t('loadingLabel')}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {Array.from({ length: SKELETON_CARD_COUNT }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex min-h-[197px] flex-col rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-2.5"
                  >
                    <Skeleton className="aspect-[4/3] w-full" />
                    <Skeleton className="mt-2.5 h-4 w-4/5" />
                    <Skeleton className="mt-1.5 h-3 w-1/2" />
                    <div className="mt-auto flex justify-between pt-2">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-3 w-10" />
                    </div>
                  </div>
                ))}
              </div>
            ) : errorMsg ? (
              <div
                data-testid="community-error-state"
                className="flex flex-col items-center justify-center rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-6 py-10 text-center"
              >
                <p className="text-base font-bold text-[var(--color-text-primary)]">
                  {errorMsg}
                </p>
                <Button
                  type="button"
                  size="touch"
                  className="mt-4"
                  data-testid="community-retry-btn"
                  onClick={() =>
                    void fetchCommunity({
                      q: activeQuery,
                      tag: activeTag,
                      template: activeTemplate,
                      page,
                    })
                  }
                >
                  {t('retry')}
                </Button>
              </div>
            ) : items.length === 0 ? (
              <div
                data-testid="community-empty-state"
                className="flex flex-col items-center justify-center rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-6 py-10 text-center"
              >
                <EmptyStateIllustration />
                <p className="mt-3 text-base font-bold text-[var(--color-text-primary)]">
                  {t('emptyState')}
                </p>
                <p className="mt-1 max-w-md text-sm text-[var(--color-text-secondary)]">
                  {t('emptyStateHint')}
                </p>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    size="touch"
                    className="mt-4"
                    onClick={handleClearFilters}
                  >
                    {t('clearFilters')}
                  </Button>
                )}
              </div>
            ) : (
              <div
                data-testid="community-grid"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {items.map((activity) => (
                  <CommunityCard key={activity.id} activity={activity} />
                ))}
              </div>
            )}

            {/* Pagination */}
            {!isLoading && !errorMsg && totalPages > 1 && (
              <nav
                aria-label={t('pagination.ariaLabel')}
                className="mt-6 flex items-center justify-center gap-3"
              >
                <Button
                  type="button"
                  variant="outline"
                  size="touch"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  data-testid="community-prev-page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{t('pagination.previous')}</span>
                </Button>

                <span className="text-sm font-semibold text-[var(--color-text-secondary)]">
                  {t('pagination.pageOf', { page, totalPages })}
                </span>

                <Button
                  type="button"
                  variant="outline"
                  size="touch"
                  disabled={page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                  data-testid="community-next-page"
                >
                  <span>{t('pagination.next')}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </nav>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
