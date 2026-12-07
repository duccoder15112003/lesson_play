'use client';

import * as React from 'react';
import { ChevronDown, ChevronUp, Tag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import type { CommunityTagDto } from './schemas';

export interface CommunityTagBrowserProps {
  tags: readonly CommunityTagDto[];
  activeTag: string;
  onSelectTag: (slug: string) => void;
}

const COMPACT_TAG_LIMIT = 5;

export function CommunityTagBrowser({
  tags,
  activeTag,
  onSelectTag,
}: CommunityTagBrowserProps) {
  const t = useTranslations('community');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';
  const [showAll, setShowAll] = React.useState(false);

  const ageTags = React.useMemo(
    () => tags.filter((tag) => tag.category === 'age'),
    [tags]
  );
  const subjectTags = React.useMemo(
    () => tags.filter((tag) => tag.category === 'subject'),
    [tags]
  );
  const topicTags = React.useMemo(
    () => tags.filter((tag) => tag.category === 'topic'),
    [tags]
  );

  const hasHiddenTags =
    ageTags.length > COMPACT_TAG_LIMIT ||
    subjectTags.length > COMPACT_TAG_LIMIT ||
    topicTags.length > 0;

  const groups: {
    key: 'age' | 'subject' | 'topic';
    label: string;
    items: readonly CommunityTagDto[];
  }[] = [
    {
      key: 'age',
      label: t('ageGroups'),
      items: showAll ? ageTags : ageTags.slice(0, COMPACT_TAG_LIMIT),
    },
    {
      key: 'subject',
      label: t('subjects'),
      items: showAll ? subjectTags : subjectTags.slice(0, COMPACT_TAG_LIMIT),
    },
    ...(showAll && topicTags.length > 0
      ? [
          {
            key: 'topic' as const,
            label: t('topics'),
            items: topicTags,
          },
        ]
      : []),
  ];

  return (
    <section
      aria-label={t('browseByTag')}
      className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--color-text-primary)]">
          <Tag
            className="h-4 w-4 text-[var(--color-brand-primary)]"
            aria-hidden="true"
          />
          <h2>{t('browseByTag')}</h2>
        </div>

        {hasHiddenTags && (
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            data-testid="community-show-all-tags"
            aria-expanded={showAll}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-[4px] px-2 text-xs font-semibold text-[var(--color-brand-link)] hover:bg-[var(--color-surface-muted)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer"
          >
            <span>{showAll ? t('showLess') : t('showAll')}</span>
            {showAll ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <div className="space-y-3">
        {groups.map((group) => {
          if (group.items.length === 0) {
            return null;
          }
          return (
            <div key={group.key} className="space-y-1.5">
              <p className="text-xs font-semibold text-[var(--color-text-secondary)]">
                {group.label}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((tag) => {
                  const isActive = activeTag === tag.slug;
                  const label = appLocale === 'vi' ? tag.labelVi : tag.labelEn;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => onSelectTag(isActive ? '' : tag.slug)}
                      aria-pressed={isActive}
                      data-testid={`community-tag-${tag.slug}`}
                      className={cn(
                        'inline-flex min-h-[34px] items-center rounded-[4px] border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                        isActive
                          ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]'
                          : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-plan-standard-bg)]'
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
