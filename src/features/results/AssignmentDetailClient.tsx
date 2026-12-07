'use client';

import * as React from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Clock,
  Copy,
  Download,
  Eye,
  Lock,
  LockOpen,
  Radio,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
import { formatClockSeconds } from '@/features/templates/settings-engine';
import { Link } from '@/i18n/routing';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { cn, formatDate } from '@/lib/utils';
import type { SubmissionRowDto } from './analytics';
import type { AssignmentResultsDetailDto } from './service';

export interface AssignmentDetailClientProps {
  initialDetail: AssignmentResultsDetailDto;
  appOrigin: string;
}

export function AssignmentDetailClient({
  initialDetail,
  appOrigin,
}: AssignmentDetailClientProps) {
  const t = useTranslations('results');
  const tList = useTranslations('results.list');
  const tDetail = useTranslations('results.detail');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';
  const localePrefix = locale === 'en' ? '/en' : '';

  const [detail, setDetail] =
    React.useState<AssignmentResultsDetailDto>(initialDetail);
  const [liveConnected, setLiveConnected] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [togglingStatus, setTogglingStatus] = React.useState(false);
  const [selectedStudent, setSelectedStudent] =
    React.useState<SubmissionRowDto | null>(null);

  const assignmentId = detail.assignment.id;

  const refreshDetail = React.useCallback(async () => {
    try {
      const response = await fetch(
        `/api/v1/results/${encodeURIComponent(assignmentId)}`
      );
      if (!response.ok) {
        return;
      }
      const next = (await response.json()) as AssignmentResultsDetailDto;
      if (next && next.assignment) {
        setDetail(next);
      }
    } catch {
      // Ignore transient network errors during live polling/realtime refresh
    }
  }, [assignmentId]);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel(`results-${assignmentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'submissions',
          filter: `assignment_id=eq.${assignmentId}`,
        },
        () => {
          void refreshDetail();
        }
      )
      .subscribe((status) => {
        setLiveConnected(status === 'SUBSCRIBED');
      });

    return () => {
      setLiveConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [assignmentId, refreshDetail]);

  const handleCopyPlayLink = async () => {
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : appOrigin;
    const url = `${origin}${localePrefix}/play/${detail.assignment.accessCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleToggleStatus = async () => {
    const nextStatus =
      detail.assignment.status === 'active' ? 'closed' : 'active';
    setTogglingStatus(true);
    try {
      const response = await fetch(
        `/api/v1/results/${encodeURIComponent(assignmentId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      if (response.ok) {
        setDetail((prev) => ({
          ...prev,
          assignment: { ...prev.assignment, status: nextStatus },
        }));
      }
    } finally {
      setTogglingStatus(false);
    }
  };

  const templateMeta = getTemplateByKey(detail.assignment.templateKey);
  const templateLabel = templateMeta
    ? appLocale === 'vi'
      ? templateMeta.nameVi
      : templateMeta.nameEn
    : detail.assignment.templateKey;
  const expired = isAssignmentExpired(detail.assignment.deadlineAt);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      {/* Top Breadcrumb & Header Controls */}
      <div className="flex flex-col gap-4 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/myresults"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-brand-link)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{tDetail('backToList')}</span>
          </Link>

          <Badge
            variant={liveConnected ? 'success' : 'secondary'}
            data-testid="results-live-indicator"
            className="gap-1.5"
          >
            <Radio
              className={cn('h-3 w-3', liveConnected && 'animate-pulse')}
              aria-hidden="true"
            />
            <span>
              {liveConnected
                ? tDetail('liveConnected')
                : tDetail('liveOffline')}
            </span>
          </Badge>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-[var(--color-text-primary)] sm:text-2xl">
                {detail.assignment.title}
              </h1>
              {detail.assignment.status === 'closed' ? (
                <Badge variant="secondary">{tList('statusClosed')}</Badge>
              ) : expired ? (
                <Badge variant="gold">{tList('statusExpired')}</Badge>
              ) : (
                <Badge variant="success">{tList('statusActive')}</Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--color-text-secondary)]">
              <span className="font-mono font-bold text-[var(--color-text-primary)]">
                {tDetail('accessCode', { code: detail.assignment.accessCode })}
              </span>
              <span>{templateLabel}</span>
              <span>
                {detail.assignment.registrationMode === 'enter_name'
                  ? tDetail('registrationEnterName')
                  : tDetail('registrationAnonymous')}
              </span>
              <span>
                {tDetail('deadline')}:{' '}
                {detail.assignment.deadlineAt
                  ? formatDate(detail.assignment.deadlineAt, appLocale)
                  : tDetail('noDeadline')}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px]"
              onClick={() => void handleCopyPlayLink()}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[var(--color-plan-pro-accent)]" aria-hidden="true" />
                  <span>{tDetail('copied')}</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>{tDetail('copyPlayLink')}</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-[40px]"
              disabled={togglingStatus}
              onClick={() => void handleToggleStatus()}
            >
              {detail.assignment.status === 'active' ? (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>{tList('closeAssignment')}</span>
                </>
              ) : (
                <>
                  <LockOpen className="h-4 w-4" aria-hidden="true" />
                  <span>{tList('reopenAssignment')}</span>
                </>
              )}
            </Button>

            <Button asChild size="sm" className="min-h-[40px]">
              <a
                href={`/api/v1/results/${encodeURIComponent(assignmentId)}/export`}
                download
                data-testid="export-csv-btn"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>{t('exportCsv')}</span>
              </a>
            </Button>
          </div>
        </div>
      </div>

      {/* Section 1: Summary KPIs */}
      <section
        aria-label="Summary KPIs"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        data-testid="results-kpis"
      >
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
              <span>{tDetail('kpis.submissions')}</span>
              <Users className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[var(--color-text-primary)]">
              {detail.kpis.submissionCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
              <span>{tDetail('kpis.avgScore')}</span>
              <TrendingUp className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[var(--color-text-primary)]">
              {detail.kpis.submissionCount > 0
                ? `${detail.kpis.avgScore}/${detail.kpis.avgMaxScore}`
                : '—'}
            </p>
            {detail.kpis.submissionCount > 0 && (
              <p className="text-xs font-semibold text-[var(--color-plan-pro-accent)]">
                {detail.kpis.avgAccuracyPct}%
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
              <span>{tDetail('kpis.highestScore')}</span>
              <Award className="h-4 w-4 text-[var(--color-badge-gold)]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-extrabold text-[var(--color-text-primary)]">
              {detail.kpis.highestScore
                ? `${detail.kpis.highestScore.score}/${detail.kpis.highestScore.maxScore}`
                : '—'}
            </p>
            {detail.kpis.highestScore && (
              <p className="truncate text-xs text-[var(--color-text-secondary)]">
                {detail.kpis.highestScore.studentName}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--color-text-secondary)]">
              <span>{tDetail('kpis.fastestTime')}</span>
              <Clock className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[var(--color-text-primary)]">
              {detail.kpis.fastestDurationMs !== null
                ? formatClockSeconds(
                    Math.round(detail.kpis.fastestDurationMs / 1000)
                  )
                : '—'}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Section 2: Score Distribution Chart */}
      <Card data-testid="results-distribution-chart">
        <CardHeader>
          <CardTitle className="text-lg font-extrabold">
            {tDetail('distribution.title')}
          </CardTitle>
          <CardDescription>{tDetail('distribution.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          {detail.kpis.submissionCount === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
              {tDetail('distribution.empty')}
            </p>
          ) : (
            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={detail.scoreDistribution}
                  margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="range"
                    tick={{ fontSize: 12, fill: '#5A6577' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#5A6577' }}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${String(value ?? 0)}`,
                      tDetail('distribution.studentsLabel'),
                    ]}
                  />
                  <Bar
                    dataKey="count"
                    fill="#03ABF2"
                    radius={[4, 4, 0, 0]}
                    name={tDetail('distribution.studentsLabel')}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 3: Results by Question */}
      <Card data-testid="results-by-question">
        <CardHeader>
          <CardTitle className="text-lg font-extrabold">
            {tDetail('byQuestion.title')}
          </CardTitle>
          <CardDescription>{tDetail('byQuestion.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          {detail.questionStats.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-secondary)]">
              {tDetail('byQuestion.empty')}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-[8px] border border-[var(--color-border-subtle)]">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-xs uppercase text-[var(--color-text-secondary)]">
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byQuestion.question')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byQuestion.correct')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byQuestion.incorrect')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byQuestion.accuracy')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byQuestion.avgTime')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-divider)] bg-[var(--color-surface-card)]">
                  {detail.questionStats.map((q, idx) => (
                    <tr key={`${q.itemId}-${idx}`}>
                      <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                        <span className="mr-2 font-mono text-xs text-[var(--color-text-secondary)]">
                          #{idx + 1}
                        </span>
                        <span>{q.promptText || q.itemId}</span>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#15803D]">
                        {q.correctCount}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#B91C1C]">
                        {q.incorrectCount}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                            <div
                              className="h-full rounded-full bg-[var(--color-brand-primary)]"
                              style={{ width: `${q.accuracyPct}%` }}
                            />
                          </div>
                          <span className="font-bold text-xs text-[var(--color-text-primary)]">
                            {q.accuracyPct}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--color-text-secondary)]">
                        {(q.avgTimeMs / 1000).toFixed(1)}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section 4: Results by Student */}
      <Card data-testid="results-by-student">
        <CardHeader>
          <CardTitle className="text-lg font-extrabold">
            {tDetail('byStudent.title')}
          </CardTitle>
          <CardDescription>{tDetail('byStudent.subtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          {detail.submissions.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-secondary)]">
              {tDetail('byStudent.empty')}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-[8px] border border-[var(--color-border-subtle)]">
              <table className="w-full min-w-[580px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-xs uppercase text-[var(--color-text-secondary)]">
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byStudent.student')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byStudent.submittedAt')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byStudent.score')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byStudent.accuracy')}
                    </th>
                    <th className="px-4 py-2.5 font-bold">
                      {tDetail('byStudent.duration')}
                    </th>
                    <th className="px-4 py-2.5 font-bold text-right">
                      {tDetail('byStudent.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-divider)] bg-[var(--color-surface-card)]">
                  {detail.submissions.map((sub) => (
                    <tr
                      key={sub.id}
                      className="cursor-pointer transition-colors hover:bg-[var(--color-surface-muted)]/60"
                      onClick={() => setSelectedStudent(sub)}
                      data-testid={`student-row-${sub.id}`}
                    >
                      <td className="px-4 py-3 font-bold text-[var(--color-text-primary)]">
                        {sub.studentName}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                        {formatDate(sub.submittedAt, appLocale)}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-[#15803D]">
                        {sub.score}/{sub.maxScore}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {sub.accuracyPct}%
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--color-text-secondary)]">
                        {formatClockSeconds(Math.round(sub.durationMs / 1000))}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedStudent(sub);
                          }}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tDetail('byStudent.inspect')}</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Drill-down Student Response Modal */}
      <Dialog
        open={selectedStudent !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedStudent(null);
        }}
      >
        <DialogContent
          className="max-w-2xl"
          data-testid="student-detail-modal"
        >
          <DialogHeader>
            <DialogTitle>
              {selectedStudent
                ? tDetail('modal.title', { name: selectedStudent.studentName })
                : ''}
            </DialogTitle>
            <DialogDescription>
              {selectedStudent
                ? tDetail('modal.summary', {
                    score: selectedStudent.score,
                    maxScore: selectedStudent.maxScore,
                    accuracy: selectedStudent.accuracyPct,
                    duration: formatClockSeconds(
                      Math.round(selectedStudent.durationMs / 1000)
                    ),
                  })
                : ''}
            </DialogDescription>
          </DialogHeader>

          {selectedStudent && selectedStudent.itemResponses.length === 0 ? (
            <p className="py-4 text-sm text-[var(--color-text-secondary)]">
              {tDetail('modal.noItemDetails')}
            </p>
          ) : selectedStudent ? (
            <div className="max-h-[55vh] overflow-y-auto rounded-[8px] border border-[var(--color-border-subtle)]">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-xs uppercase text-[var(--color-text-secondary)]">
                    <th className="px-3 py-2 font-bold">
                      {tDetail('modal.itemPrompt')}
                    </th>
                    <th className="px-3 py-2 font-bold">
                      {tDetail('modal.studentAnswer')}
                    </th>
                    <th className="px-3 py-2 font-bold">
                      {tDetail('modal.expectedAnswer')}
                    </th>
                    <th className="px-3 py-2 font-bold text-center">
                      {tDetail('modal.result')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-divider)] bg-[var(--color-surface-card)]">
                  {selectedStudent.itemResponses.map((resp, idx) => (
                    <tr key={`${resp.itemId}-${idx}`}>
                      <td className="px-3 py-2.5 font-medium">
                        {resp.promptText || `#${idx + 1}`}
                      </td>
                      <td className="px-3 py-2.5">
                        {resp.actualText || tDetail('modal.noAnswer')}
                      </td>
                      <td className="px-3 py-2.5 text-[#15803D]">
                        {resp.expectedText || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        {resp.isCorrect ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[#15803D]">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>{tDetail('modal.correct')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-bold text-[#B91C1C]">
                            <X className="h-4 w-4" aria-hidden="true" />
                            <span>{tDetail('modal.incorrect')}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" onClick={() => setSelectedStudent(null)}>
              {tDetail('modal.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
