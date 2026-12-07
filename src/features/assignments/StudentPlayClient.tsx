'use client';

import * as React from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Radio,
  RefreshCw,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { BrandLogo } from '@/components/illustrations/BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GameShell } from '@/features/player/GameShell';
import type { GameCompletionResult } from '@/features/player/types';
import { formatClockSeconds } from '@/features/templates/settings-engine';
import type { ItemResponseRecord } from '@/features/templates/scoring';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils';
import type {
  AssignmentLeaderboardEntry,
  PlayableAssignmentDto,
  SubmitAssignmentResultDto,
} from './service';

export interface StudentPlayClientProps {
  assignment: PlayableAssignmentDto;
}

export function StudentPlayClient({ assignment }: StudentPlayClientProps) {
  const t = useTranslations('results.play');
  const locale = useLocale();
  const appLocale = locale === 'en' ? 'en' : 'vi';

  const [nameInput, setNameInput] = React.useState('');
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [confirmedName, setConfirmedName] = React.useState<string | null>(
    assignment.registrationMode === 'anonymous' ? 'Anonymous' : null
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [submittedResult, setSubmittedResult] =
    React.useState<SubmitAssignmentResultDto | null>(null);
  const [lastCompletion, setLastCompletion] =
    React.useState<GameCompletionResult | null>(null);
  const [showAnswersOpen, setShowAnswersOpen] = React.useState(false);

  const [leaderboard, setLeaderboard] = React.useState<
    readonly AssignmentLeaderboardEntry[]
  >([]);
  const [leaderboardVisible, setLeaderboardVisible] = React.useState(false);
  const [liveConnected, setLiveConnected] = React.useState(false);

  const leaderboardSectionRef = React.useRef<HTMLDivElement | null>(null);

  const fetchLeaderboard = React.useCallback(async () => {
    if (!assignment.showLeaderboard) {
      return;
    }
    try {
      const response = await fetch(
        `/api/v1/assignments/${encodeURIComponent(assignment.accessCode)}/leaderboard`
      );
      if (!response.ok) {
        return;
      }
      const data = (await response.json()) as {
        entries?: AssignmentLeaderboardEntry[];
      };
      if (Array.isArray(data.entries)) {
        setLeaderboard(data.entries);
      }
    } catch {
      // Non-fatal network error while refreshing leaderboard
    }
  }, [assignment.accessCode, assignment.showLeaderboard]);

  React.useEffect(() => {
    if (!assignment.showLeaderboard) {
      return;
    }
    let cancelled = false;

    const loadInitial = async () => {
      try {
        const response = await fetch(
          `/api/v1/assignments/${encodeURIComponent(assignment.accessCode)}/leaderboard`
        );
        if (!response.ok || cancelled) {
          return;
        }
        const data = (await response.json()) as {
          entries?: AssignmentLeaderboardEntry[];
        };
        if (!cancelled && Array.isArray(data.entries)) {
          setLeaderboard(data.entries);
        }
      } catch {
        // Non-fatal network error while loading initial leaderboard
      }
    };

    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [assignment.accessCode, assignment.showLeaderboard]);

  // Live Realtime updates for assignment leaderboard when Supabase is configured
  React.useEffect(() => {
    if (!assignment.showLeaderboard) {
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return;
    }

    const channel = supabase
      .channel(`play-leaderboard-${assignment.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'submissions',
          filter: `assignment_id=eq.${assignment.id}`,
        },
        () => {
          void fetchLeaderboard();
        }
      )
      .subscribe((status) => {
        setLiveConnected(status === 'SUBSCRIBED');
      });

    return () => {
      setLiveConnected(false);
      void supabase.removeChannel(channel);
    };
  }, [assignment.id, assignment.showLeaderboard, fetchLeaderboard]);

  const handleStartWithName = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = nameInput.trim();
    if (trimmed.length === 0) {
      setNameError(t('enterNameRequired'));
      return;
    }
    setNameError(null);
    setConfirmedName(trimmed.slice(0, 60));
  };

  const submitResultPayload = React.useCallback(
    async (completion: GameCompletionResult, studentName: string) => {
      setSubmitting(true);
      setSubmitError(null);

      try {
        const response = await fetch(
          `/api/v1/assignments/${encodeURIComponent(assignment.accessCode)}/submissions`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentName,
              durationMs: completion.durationMs,
              itemResponses: completion.itemResponses,
              score: completion.score,
              maxScore: completion.maxScore,
            }),
          }
        );

        const data = (await response.json()) as Partial<SubmitAssignmentResultDto> & {
          detail?: string;
        };

        if (!response.ok || typeof data.submissionId !== 'string') {
          setSubmitError(data.detail ?? t('submitError'));
          return;
        }

        const confirmed: SubmitAssignmentResultDto = {
          submissionId: data.submissionId,
          score: data.score ?? completion.score,
          maxScore: data.maxScore ?? completion.maxScore,
          accuracyPct: data.accuracyPct ?? completion.accuracyPct,
          showAnswers: data.showAnswers ?? assignment.showAnswers,
          showLeaderboard: data.showLeaderboard ?? assignment.showLeaderboard,
          verifiedResponses: Array.isArray(data.verifiedResponses)
            ? data.verifiedResponses
            : [...completion.itemResponses],
          leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
        };

        setSubmittedResult(confirmed);
        if (confirmed.showLeaderboard) {
          setLeaderboard(confirmed.leaderboard);
          setLeaderboardVisible(true);
        }
      } catch {
        setSubmitError(t('submitError'));
      } finally {
        setSubmitting(false);
      }
    },
    [assignment.accessCode, assignment.showAnswers, assignment.showLeaderboard, t]
  );

  const handleGameComplete = React.useCallback(
    (result: GameCompletionResult) => {
      if (result.isPreviewMode) {
        return;
      }
      setLastCompletion(result);
      const studentName = confirmedName ?? 'Anonymous';
      void submitResultPayload(result, studentName);
    },
    [confirmedName, submitResultPayload]
  );

  const handleViewLeaderboard = React.useCallback(() => {
    setLeaderboardVisible(true);
    void fetchLeaderboard();
    window.setTimeout(() => {
      leaderboardSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, [fetchLeaderboard]);

  const reviewItems: readonly ItemResponseRecord[] =
    submittedResult?.verifiedResponses ?? lastCompletion?.itemResponses ?? [];

  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)] px-3 py-4 sm:px-6 sm:py-6">
      <div className="mx-auto flex max-w-5xl flex-col gap-4">
        {/* Minimal Distraction-Free Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <div className="h-5 w-px bg-[var(--color-divider)] hidden sm:block" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--color-brand-link)]">
                {t('assignmentLabel')} · {assignment.accessCode}
              </p>
              <h1 className="truncate text-base font-extrabold text-[var(--color-text-primary)] sm:text-lg">
                {assignment.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {assignment.deadlineAt && (
              <Badge variant="outline" className="gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t('deadlineBadge', {
                    date: formatDate(assignment.deadlineAt, appLocale),
                  })}
                </span>
              </Badge>
            )}
            {confirmedName && (
              <Badge variant="secondary" className="gap-1.5">
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('playingAs', { name: confirmedName })}</span>
              </Badge>
            )}
          </div>
        </header>

        {/* Name Entry Card OR Game Stage */}
        {confirmedName === null ? (
          <div className="mx-auto my-8 w-full max-w-md">
            <Card data-testid="student-name-card">
              <CardHeader>
                <CardTitle className="text-xl font-extrabold">
                  {t('enterNameTitle')}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleStartWithName} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="student-name-input">
                      {t('enterNameLabel')}
                    </Label>
                    <Input
                      id="student-name-input"
                      data-testid="student-name-input"
                      value={nameInput}
                      onChange={(e) => {
                        setNameInput(e.target.value);
                        if (nameError) setNameError(null);
                      }}
                      placeholder={t('enterNamePlaceholder')}
                      maxLength={60}
                      autoComplete="name"
                      className="min-h-[44px]"
                      autoFocus
                    />
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {t('enterNameHint')}
                    </p>
                  </div>

                  {nameError && (
                    <p
                      role="alert"
                      className="rounded-[6px] border border-[var(--color-feedback-wrong)]/40 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
                    >
                      {nameError}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="touch"
                    className="w-full"
                    data-testid="student-start-btn"
                  >
                    {t('startActivity')}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            {assignment.registrationMode === 'anonymous' && !lastCompletion && (
              <p className="text-center text-xs font-medium text-[var(--color-text-secondary)]">
                {t('anonymousNotice')}
              </p>
            )}

            <div className="flex w-full justify-center">
              <GameShell
                activityId={assignment.activityId}
                title={assignment.title}
                instruction={assignment.instruction}
                content={assignment.content}
                templateKey={assignment.templateKey}
                visualStyle={assignment.visualStyleKey}
                fontKey={assignment.fontKey}
                settings={assignment.lockedSettings}
                allowRestart={assignment.allowRestart}
                showAnswersAtEndOverride={assignment.showAnswers}
                onComplete={handleGameComplete}
                onViewLeaderboard={
                  assignment.showLeaderboard ? handleViewLeaderboard : undefined
                }
              />
            </div>

            {!assignment.allowRestart && submittedResult && (
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                {t('restartDisabled')}
              </p>
            )}

            {/* Submission Confirmation / Error Banner */}
            {(submitting || submittedResult || submitError) && (
              <Card
                className="w-full max-w-[958px]"
                data-testid="student-submission-status"
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  {submitting ? (
                    <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--color-text-primary)]">
                      <RefreshCw
                        className="h-4 w-4 animate-spin text-[var(--color-brand-primary)]"
                        aria-hidden="true"
                      />
                      <span>{t('submitting')}</span>
                    </div>
                  ) : submitError ? (
                    <>
                      <div
                        role="alert"
                        className="flex items-center gap-2 text-sm font-semibold text-[#B91C1C]"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{submitError}</span>
                      </div>
                      {lastCompletion && (
                        <Button
                          type="button"
                          variant="outline"
                          size="touch"
                          onClick={() =>
                            void submitResultPayload(
                              lastCompletion,
                              confirmedName ?? 'Anonymous'
                            )
                          }
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                          <span>{t('retrySubmit')}</span>
                        </Button>
                      )}
                    </>
                  ) : submittedResult ? (
                    <>
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-plan-pro-accent)]"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-extrabold text-[var(--color-text-primary)]">
                            {t('submittedTitle')}
                          </p>
                          <p className="text-xs text-[var(--color-text-secondary)]">
                            {t('submittedDesc', {
                              score: submittedResult.score,
                              maxScore: submittedResult.maxScore,
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {submittedResult.showAnswers && reviewItems.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="touch"
                            data-testid="student-show-answers-btn"
                            onClick={() => setShowAnswersOpen((prev) => !prev)}
                          >
                            {showAnswersOpen ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span>
                              {showAnswersOpen ? t('hideAnswers') : t('showAnswers')}
                            </span>
                          </Button>
                        )}
                        {submittedResult.showLeaderboard && (
                          <Button
                            type="button"
                            variant="secondary"
                            size="touch"
                            data-testid="student-leaderboard-btn"
                            onClick={handleViewLeaderboard}
                          >
                            <Trophy
                              className="h-4 w-4 text-[var(--color-badge-gold)]"
                              aria-hidden="true"
                            />
                            <span>{t('leaderboardTitle')}</span>
                          </Button>
                        )}
                      </div>
                    </>
                  ) : null}
                </CardContent>

                {showAnswersOpen && reviewItems.length > 0 && (
                  <div
                    data-testid="student-answers-review"
                    className="divide-y divide-[var(--color-divider)] border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/40"
                  >
                    {reviewItems.map((item, idx) => (
                      <div
                        key={`${item.itemId}-${idx}`}
                        className="flex items-start justify-between gap-3 px-4 py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="font-bold text-[var(--color-text-primary)]">
                            {item.promptText || `#${idx + 1}`}
                          </p>
                          <p className="text-[var(--color-text-secondary)]">
                            {t('yourAnswer')}:{' '}
                            <span className="font-semibold text-[var(--color-text-primary)]">
                              {item.actualText || t('noAnswer')}
                            </span>
                            {!item.isCorrect && item.expectedText ? (
                              <>
                                {' · '}
                                {t('expectedAnswer')}:{' '}
                                <span className="font-semibold text-[#15803D]">
                                  {item.expectedText}
                                </span>
                              </>
                            ) : null}
                          </p>
                        </div>
                        {item.isCorrect ? (
                          <Check
                            className="h-4 w-4 shrink-0 text-[var(--color-plan-pro-accent)]"
                            aria-hidden="true"
                          />
                        ) : (
                          <X
                            className="h-4 w-4 shrink-0 text-[var(--color-feedback-wrong)]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}

            {/* Assignment Leaderboard */}
            {assignment.showLeaderboard && leaderboardVisible && (
              <Card
                ref={leaderboardSectionRef}
                className="w-full max-w-[958px]"
                data-testid="student-leaderboard-card"
              >
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-2 text-base font-extrabold">
                    <Trophy
                      className="h-5 w-5 text-[var(--color-badge-gold)]"
                      aria-hidden="true"
                    />
                    <span>{t('leaderboardTitle')}</span>
                  </CardTitle>
                  {liveConnected && (
                    <Badge variant="success" className="gap-1.5">
                      <Radio className="h-3 w-3 animate-pulse" aria-hidden="true" />
                      <span>{t('leaderboardLive')}</span>
                    </Badge>
                  )}
                </CardHeader>
                <CardContent>
                  {leaderboard.length === 0 ? (
                    <p className="py-4 text-center text-sm text-[var(--color-text-secondary)]">
                      {t('leaderboardEmpty')}
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-[8px] border border-[var(--color-border-subtle)]">
                      <table className="w-full min-w-[340px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-xs uppercase text-[var(--color-text-secondary)]">
                            <th className="px-4 py-2.5 font-bold">
                              {t('leaderboardRank')}
                            </th>
                            <th className="px-4 py-2.5 font-bold">
                              {t('leaderboardStudent')}
                            </th>
                            <th className="px-4 py-2.5 font-bold">
                              {t('leaderboardScore')}
                            </th>
                            <th className="px-4 py-2.5 font-bold">
                              {t('leaderboardTime')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-divider)] bg-[var(--color-surface-card)]">
                          {leaderboard.map((entry, idx) => (
                            <tr
                              key={`${entry.studentName}-${entry.submittedAt}-${idx}`}
                            >
                              <td className="px-4 py-2.5 font-extrabold">
                                #{idx + 1}
                              </td>
                              <td className="px-4 py-2.5 font-semibold">
                                {entry.studentName}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-[#16A34A]">
                                {entry.score}/{entry.maxScore}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs text-[var(--color-text-secondary)]">
                                {formatClockSeconds(
                                  Math.round(entry.durationMs / 1000)
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
