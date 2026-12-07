'use client';

import * as React from 'react';
import { Check, ClipboardList, Copy, ExternalLink } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { EmptyStateIllustration } from '@/components/illustrations/StepIllustrations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/routing';
import { formatDate } from '@/lib/utils';
import type { CreatedAssignmentSummary } from './SetAssignmentModal';

export interface AssignmentsTabProps {
  assignments: readonly CreatedAssignmentSummary[];
  onOpenSetAssignment: () => void;
}

export function AssignmentsTab({
  assignments,
  onOpenSetAssignment,
}: AssignmentsTabProps) {
  const t = useTranslations('player.tabs.assignments');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopy = async (assignment: CreatedAssignmentSummary) => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://lessonplay.app';
    const prefix = locale === 'en' ? '/en' : '';
    const link = `${origin}${prefix}/play/${assignment.accessCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(assignment.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  if (assignments.length === 0) {
    return (
      <div
        data-testid="assignments-empty-state"
        className="flex flex-col items-center justify-center gap-3 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/40 p-6 text-center"
      >
        <EmptyStateIllustration className="h-24 w-36" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-[var(--color-text-primary)]">
            {t('emptyTitle')}
          </p>
          <p className="text-xs text-[var(--color-text-secondary)]">
            {t('emptyDesc')}
          </p>
        </div>
        <Button type="button" onClick={onOpenSetAssignment} size="sm">
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
          <span>{t('emptyCta')}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3" data-testid="assignments-list">
      {assignments.map((item) => (
        <div
          key={item.id}
          className="flex flex-col gap-3 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-[var(--color-text-primary)]">
                {item.title}
              </span>
              <Badge variant={item.status === 'active' ? 'success' : 'secondary'}>
                {item.status === 'active' ? t('statusActive') : t('statusClosed')}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-secondary)]">
              <span>
                {t('codeLabel')}:{' '}
                <strong className="font-mono text-[var(--color-text-primary)]">
                  {item.accessCode}
                </strong>
              </span>
              <span>
                {t('deadlineLabel')}:{' '}
                {item.deadlineAt
                  ? formatDate(item.deadlineAt, appLocale)
                  : t('noDeadline')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => handleCopy(item)}
            >
              {copiedId === item.id ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('copyLink')}</span>
                </>
              )}
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href={`/myresults/${item.id}`}>
                <span>{t('openResults')}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}