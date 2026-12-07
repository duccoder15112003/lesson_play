'use client';

import * as React from 'react';
import { Award, Heart } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { TemplateThumbnail } from '@/components/illustrations/TemplateThumbnails';
import { getTemplateByKey } from '@/features/templates/registry';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import type { CommunityActivityItem } from './schemas';

export interface CommunityCardProps {
  activity: CommunityActivityItem;
  className?: string;
}

export function CommunityCard({ activity, className }: CommunityCardProps) {
  const t = useTranslations('community');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const templateMeta = getTemplateByKey(activity.defaultTemplateKey);
  const templateLabel = templateMeta
    ? appLocale === 'vi'
      ? templateMeta.nameVi
      : templateMeta.nameEn
    : activity.defaultTemplateKey;

  const resourceHref = `/resource/${activity.id}/${activity.slug}`;

  return (
    <article
      data-testid={`community-card-${activity.id}`}
      className={cn(
        'group flex min-h-[197px] flex-col rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-2.5 transition-colors hover:border-[var(--color-brand-primary)]',
        className
      )}
    >
      <Link
        href={resourceHref}
        className="block rounded-[4px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-1"
      >
        <TemplateThumbnail templateKey={activity.defaultTemplateKey} />
      </Link>

      <div className="mt-2 flex flex-1 flex-col">
        <h3 className="text-[14px] font-bold leading-snug">
          <Link
            href={resourceHref}
            className="line-clamp-2 text-[var(--color-brand-link)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:rounded-xs"
          >
            {activity.title}
          </Link>
        </h3>

        {activity.author && (
          <div className="mt-1 flex items-center gap-1 text-[12px] text-[var(--color-text-secondary)]">
            <Link
              href={`/teacher/${activity.author.id}`}
              className="inline-flex min-w-0 items-center gap-1 truncate hover:text-[var(--color-brand-link)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:rounded-xs"
            >
              <span className="truncate">
                {t('byAuthor', { author: activity.author.displayName })}
              </span>
              {activity.author.isVerifiedCreator && (
                <Award
                  className="h-3.5 w-3.5 shrink-0 text-[var(--color-badge-gold)]"
                  aria-label={t('verifiedCreator')}
                />
              )}
            </Link>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-[12px] text-[var(--color-text-secondary)]">
          <span className="truncate font-medium">{templateLabel}</span>
          <span
            className="inline-flex shrink-0 items-center gap-1 font-semibold tabular-nums"
            aria-label={t('likes', { count: activity.likeCount })}
          >
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{activity.likeCount}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
