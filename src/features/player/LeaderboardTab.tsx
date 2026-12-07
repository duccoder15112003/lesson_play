'use client';

import * as React from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getTemplateByKey, type StandardTemplateKey } from '@/features/templates/registry';
import { formatClockSeconds } from '@/features/templates/settings-engine';

export interface LeaderboardEntryItem {
  studentName: string;
  score: number;
  maxScore: number;
  durationMs: number;
  submittedAt: string;
}

export interface LeaderboardTabProps {
  activityId: string;
  activeTemplateKey: StandardTemplateKey;
  initialEntries?: readonly LeaderboardEntryItem[];
}

export function LeaderboardTab({
  activityId,
  activeTemplateKey,
  initialEntries,
}: LeaderboardTabProps) {
  const t = useTranslations('player.tabs.leaderboard');
  const locale = useLocale();
  const templateMeta = getTemplateByKey(activeTemplateKey);
  const supportsLeaderboard = templateMeta?.supportsLeaderboard ?? true;
  const templateName = templateMeta
    ? locale === 'vi'
      ? templateMeta.nameVi
      : templateMeta.nameEn
    : activeTemplateKey;

  const [entries, setEntries] = React.useState<readonly LeaderboardEntryItem[]>(
    initialEntries ?? []
  );
  const [loading, setLoading] = React.useState(
    initialEntries === undefined && supportsLeaderboard
  );
  const [error, setError] = React.useState<string | null>(null);
  const [reloadToken, setReloadToken] = React.useState(0);

  React.useEffect(() => {
    if (!supportsLeaderboard) {
      return;
    }
    if (initialEntries !== undefined && reloadToken === 0) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch(
          `/api/v1/activities/${encodeURIComponent(activityId)}/leaderboard`
        );
        if (cancelled) return;
        if (!response.ok) {
          setError(t('error'));
          return;
        }
        const data = (await response.json()) as {
          entries?: LeaderboardEntryItem[];
        };
        if (cancelled) return;
        setEntries(Array.isArray(data.entries) ? data.entries : []);
        setError(null);
      } catch {
        if (!cancelled) {
          setError(t('error'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [activityId, initialEntries, reloadToken, supportsLeaderboard, t]);

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    setReloadToken((n) => n + 1);
  };

  if (!supportsLeaderboard) {
    return (
      <div
        data-testid="leaderboard-unsupported"
        className="flex flex-col items-center justify-center gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-6 text-center"
      >
        <Trophy className="h-8 w-8 text-[var(--color-text-secondary)]" aria-hidden="true" />
        <p className="max-w-md text-sm text-[var(--color-text-secondary)]">
          {t('unsupported', { name: templateName })}
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2" aria-label={t('loading')}>
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-[8px] border border-[var(--color-border-subtle)] p-6 text-center">
        <p className="text-sm font-semibold text-[#B91C1C]">{error}</p>
        <Button type="button" variant="outline" size="sm" onClick={handleRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('retry')}</span>
        </Button>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div
        data-testid="leaderboard-empty"
        className="flex flex-col items-center justify-center gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/40 p-6 text-center"
      >
        <Trophy className="h-8 w-8 text-[var(--color-badge-gold)]" aria-hidden="true" />
        <p className="max-w-md text-sm text-[var(--color-text-secondary)]">
          {t('empty')}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-[8px] border border-[var(--color-border-subtle)]">
      <table className="w-full min-w-[400px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-xs uppercase text-[var(--color-text-secondary)]">
            <th className="px-4 py-2.5 font-bold">{t('rank')}</th>
            <th className="px-4 py-2.5 font-bold">{t('studentName')}</th>
            <th className="px-4 py-2.5 font-bold">{t('score')}</th>
            <th className="px-4 py-2.5 font-bold">{t('time')}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-divider)] bg-[var(--color-surface-card)]">
          {entries.map((entry, idx) => (
            <tr key={`${entry.studentName}-${entry.submittedAt}-${idx}`}>
              <td className="px-4 py-2.5 font-extrabold text-[var(--color-text-primary)]">
                #{idx + 1}
              </td>
              <td className="px-4 py-2.5 font-semibold text-[var(--color-text-primary)]">
                {entry.studentName}
              </td>
              <td className="px-4 py-2.5 font-bold text-[#16A34A]">
                {entry.score}/{entry.maxScore}
              </td>
              <td className="px-4 py-2.5 font-mono text-xs text-[var(--color-text-secondary)]">
                {formatClockSeconds(Math.round(entry.durationMs / 1000))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}