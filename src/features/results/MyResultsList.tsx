'use client';

import * as React from 'react';
import {
  BarChart3,
  CalendarClock,
  Check,
  Copy,
  ExternalLink,
  Lock,
  LockOpen,
  Trash2,
  Users,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { EmptyStateIllustration } from '@/components/illustrations/StepIllustrations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { isAssignmentExpired } from '@/features/assignments/schemas';
import { getTemplateByKey } from '@/features/templates/registry';
import { Link } from '@/i18n/routing';
import { formatDate } from '@/lib/utils';
import type { TeacherAssignmentItemDto } from './service';

export interface MyResultsListProps {
  initialAssignments: readonly TeacherAssignmentItemDto[];
  appOrigin: string;
}

export function MyResultsList({
  initialAssignments,
  appOrigin,
}: MyResultsListProps) {
  const t = useTranslations('results');
  const tList = useTranslations('results.list');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';
  const localePrefix = locale === 'en' ? '/en' : '';

  const [assignments, setAssignments] =
    React.useState<readonly TeacherAssignmentItemDto[]>(initialAssignments);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    React.useState<TeacherAssignmentItemDto | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleCopyPlayLink = async (item: TeacherAssignmentItemDto) => {
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : appOrigin;
    const url = `${origin}${localePrefix}/play/${item.accessCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const handleToggleStatus = async (item: TeacherAssignmentItemDto) => {
    const nextStatus = item.status === 'active' ? 'closed' : 'active';
    setBusyId(item.id);
    setErrorMessage(null);
    try {
      const response = await fetch(
        `/api/v1/results/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      if (!response.ok) {
        setErrorMessage(tList('errorAction'));
        return;
      }
      setAssignments((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, status: nextStatus } : row
        )
      );
    } catch {
      setErrorMessage(tList('errorAction'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setBusyId(targetId);
    setErrorMessage(null);
    try {
      const response = await fetch(
        `/api/v1/results/${encodeURIComponent(targetId)}`,
        { method: 'DELETE' }
      );
      if (!response.ok) {
        setErrorMessage(tList('errorAction'));
        return;
      }
      setAssignments((prev) => prev.filter((row) => row.id !== targetId));
      setDeleteTarget(null);
    } catch {
      setErrorMessage(tList('errorAction'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--color-text-primary)] sm:text-3xl">
            {t('title')}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            {t('subtitle')}
          </p>
        </div>
        <Button asChild variant="outline" size="touch">
          <Link href="/myactivities">{t('browseActivities')}</Link>
        </Button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 rounded-[8px] border border-[var(--color-feedback-wrong)]/40 bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#B91C1C]"
        >
          {errorMessage}
        </div>
      )}

      {assignments.length === 0 ? (
        <Card data-testid="myresults-empty-state">
          <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
            <EmptyStateIllustration className="h-28 w-40" />
            <div className="max-w-md space-y-1.5">
              <h2 className="text-lg font-extrabold text-[var(--color-text-primary)]">
                {t('empty')}
              </h2>
              <p className="text-sm text-[var(--color-text-secondary)]">
                {t('emptyHint')}
              </p>
            </div>
            <Button asChild size="touch">
              <Link href="/myactivities">{t('browseActivities')}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3" data-testid="myresults-list">
          {assignments.map((item) => {
            const templateMeta = getTemplateByKey(item.templateKey);
            const templateLabel = templateMeta
              ? appLocale === 'vi'
                ? templateMeta.nameVi
                : templateMeta.nameEn
              : item.templateKey;
            const expired = isAssignmentExpired(item.deadlineAt);
            const isBusy = busyId === item.id;

            return (
              <Card key={item.id} data-testid={`result-assignment-${item.id}`}>
                <CardContent className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/myresults/${item.id}`}
                        className="text-base font-extrabold text-[var(--color-brand-link)] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
                      >
                        {item.title}
                      </Link>
                      {item.status === 'closed' ? (
                        <Badge variant="secondary">{tList('statusClosed')}</Badge>
                      ) : expired ? (
                        <Badge variant="gold">{tList('statusExpired')}</Badge>
                      ) : (
                        <Badge variant="success">{tList('statusActive')}</Badge>
                      )}
                      <Badge variant="outline">{templateLabel}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                      <span>
                        {tList('accessCode')}:{' '}
                        <strong className="font-mono text-[var(--color-text-primary)]">
                          {item.accessCode}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-text-primary)]">
                        <Users className="h-3.5 w-3.5 text-[var(--color-brand-primary)]" aria-hidden="true" />
                        <span>
                          {tList('submissionsCount', {
                            count: item.submissionCount,
                          })}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {tList('deadline')}:{' '}
                          {item.deadlineAt
                            ? formatDate(item.deadlineAt, appLocale)
                            : tList('noDeadline')}
                        </span>
                      </span>
                      <span>
                        {tList('createdAt')}: {formatDate(item.createdAt, appLocale)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[40px]"
                      onClick={() => void handleCopyPlayLink(item)}
                      data-testid={`copy-link-${item.accessCode}`}
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[var(--color-plan-pro-accent)]" aria-hidden="true" />
                          <span>{tList('copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tList('copyLink')}</span>
                        </>
                      )}
                    </Button>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="min-h-[40px]"
                    >
                      <Link href={`/play/${item.accessCode}`} target="_blank">
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tList('openPlayLink')}</span>
                      </Link>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[40px]"
                      disabled={isBusy}
                      onClick={() => void handleToggleStatus(item)}
                      data-testid={`toggle-status-${item.id}`}
                    >
                      {item.status === 'active' ? (
                        <>
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tList('closeAssignment')}</span>
                        </>
                      ) : (
                        <>
                          <LockOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tList('reopenAssignment')}</span>
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[40px] text-[#B91C1C] hover:bg-red-50 hover:text-[#991B1B]"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`${tList('deleteAssignment')} ${item.title}`}
                      data-testid={`delete-assignment-${item.id}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>

                    <Button asChild size="sm" className="min-h-[40px]">
                      <Link href={`/myresults/${item.id}`}>
                        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tList('viewResults')}</span>
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md" data-testid="delete-assignment-dialog">
          <DialogHeader>
            <DialogTitle>{tList('deleteConfirmTitle')}</DialogTitle>
            <DialogDescription>
              {deleteTarget
                ? tList('deleteConfirmDesc', { title: deleteTarget.title })
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              {tList('cancel')}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busyId !== null}
              onClick={() => void handleConfirmDelete()}
              data-testid="confirm-delete-assignment-btn"
            >
              {busyId !== null ? tList('updating') : tList('confirmDelete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
