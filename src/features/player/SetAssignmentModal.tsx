'use client';

import * as React from 'react';
import { AlertCircle, Check, Copy } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { getTemplateByKey, type TemplateKey } from '@/features/templates/registry';
import type {
  ActivitySettings,
  FontKey,
  VisualStyleKey,
} from '@/features/templates/schemas';
import { QrCodeSvg } from './QrCodeSvg';

export interface CreatedAssignmentSummary {
  id: string;
  accessCode: string;
  title: string;
  registrationMode: 'enter_name' | 'anonymous';
  deadlineAt: string | null;
  showAnswers: boolean;
  showLeaderboard: boolean;
  allowRestart: boolean;
  status: 'active' | 'closed';
  createdAt: string;
}

export interface SetAssignmentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activityId: string;
  activityTitle: string;
  templateKey: TemplateKey;
  visualStyleKey: VisualStyleKey;
  fontKey: FontKey;
  settings: ActivitySettings;
  onCreated?: (assignment: CreatedAssignmentSummary) => void;
}

export function SetAssignmentModal({
  open,
  onOpenChange,
  activityId,
  activityTitle,
  templateKey,
  visualStyleKey,
  fontKey,
  settings,
  onCreated,
}: SetAssignmentModalProps) {
  const t = useTranslations('player.setAssignmentModal');
  const locale = useLocale();
  const templateMeta = getTemplateByKey(templateKey);
  const templateName = templateMeta
    ? locale === 'vi'
      ? templateMeta.nameVi
      : templateMeta.nameEn
    : templateKey;
  const supportsAssignment = templateMeta?.supportsAssignment ?? true;

  const [title, setTitle] = React.useState(activityTitle);
  const [registrationMode, setRegistrationMode] = React.useState<
    'enter_name' | 'anonymous'
  >('enter_name');
  const [hasDeadline, setHasDeadline] = React.useState(false);
  const [deadlineLocal, setDeadlineLocal] = React.useState('');
  const [showAnswers, setShowAnswers] = React.useState(true);
  const [showLeaderboard, setShowLeaderboard] = React.useState(
    templateMeta?.supportsLeaderboard ?? true
  );
  const [allowRestart, setAllowRestart] = React.useState(true);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [created, setCreated] = React.useState<CreatedAssignmentSummary | null>(
    null
  );
  const [copied, setCopied] = React.useState(false);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setTitle(activityTitle);
      setErrorMessage(null);
      setCreated(null);
      setCopied(false);
    }
    onOpenChange(nextOpen);
  };

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://lessonplay.app';
  const playPath = created
    ? `${locale === 'en' ? '/en' : ''}/play/${created.accessCode}`
    : '';
  const playUrl = created ? `${origin}${playPath}` : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportsAssignment || submitting) {
      return;
    }
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const deadlineIso =
        hasDeadline && deadlineLocal.trim().length > 0
          ? new Date(deadlineLocal).toISOString()
          : null;

      const response = await fetch(
        `/api/v1/activities/${encodeURIComponent(activityId)}/assignments`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim() || activityTitle,
            templateKey,
            visualStyleKey,
            fontKey,
            lockedSettings: settings,
            registrationMode,
            deadlineAt: deadlineIso,
            showAnswers,
            showLeaderboard,
            allowRestart,
          }),
        }
      );

      const payload = (await response.json()) as {
        assignment?: CreatedAssignmentSummary;
        detail?: string;
      };

      if (!response.ok || !payload.assignment) {
        setErrorMessage(payload.detail ?? t('errorGeneric'));
        return;
      }

      setCreated(payload.assignment);
      onCreated?.(payload.assignment);
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopy = async () => {
    if (!playUrl) return;
    try {
      await navigator.clipboard.writeText(playUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg" data-testid="set-assignment-modal">
        <DialogHeader>
          <DialogTitle>
            {created ? t('createdTitle') : t('title')}
          </DialogTitle>
          <DialogDescription>
            {created ? t('createdDesc') : t('description')}
          </DialogDescription>
        </DialogHeader>

        {!supportsAssignment ? (
          <div
            data-testid="assignment-unsupported-notice"
            className="space-y-2 rounded-[8px] border border-[var(--color-badge-gold)]/40 bg-[#FFFBEB] p-4 text-sm"
          >
            <p className="flex items-center gap-2 font-bold text-[#92400E]">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('unsupportedTitle', { name: templateName })}</span>
            </p>
            <p className="text-xs leading-relaxed text-[#78350F]">
              {t('unsupportedDesc')}
            </p>
            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                {t('done')}
              </Button>
            </DialogFooter>
          </div>
        ) : created ? (
          <div className="space-y-4" data-testid="assignment-created-result">
            <div className="flex items-center justify-between rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-plan-standard-bg)] p-3">
              <span className="text-xs font-bold uppercase text-[var(--color-text-secondary)]">
                {t('accessCodeLabel')}
              </span>
              <Badge
                variant="default"
                data-testid="assignment-access-code"
                className="font-mono text-base tracking-wider"
              >
                {created.accessCode}
              </Badge>
            </div>

            <div className="flex gap-2">
              <Input
                readOnly
                value={playUrl}
                aria-label={t('shareLinkLabel')}
                data-testid="assignment-play-url"
                onClick={(e) => e.currentTarget.select()}
              />
              <Button
                type="button"
                onClick={handleCopy}
                data-testid="assignment-copy-btn"
                className="shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>{t('copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>{t('copyLink')}</span>
                  </>
                )}
              </Button>
            </div>

            <div className="flex flex-col items-center gap-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-4">
              <QrCodeSvg value={playUrl} size={140} label={t('qrLabel')} />
              <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                {t('qrLabel')}
              </span>
            </div>

            <DialogFooter>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                {t('done')}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="assignment-title-input">{t('fieldTitle')}</Label>
              <Input
                id="assignment-title-input"
                data-testid="assignment-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t('fieldTitlePlaceholder')}
                maxLength={160}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t('registrationMode')}</Label>
              <div className="grid grid-cols-2 gap-2">
                {(['enter_name', 'anonymous'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`assignment-reg-${mode}`}
                    aria-pressed={registrationMode === mode}
                    onClick={() => setRegistrationMode(mode)}
                    className={`min-h-[40px] rounded-[6px] border px-3 py-2 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer ${
                      registrationMode === mode
                        ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)]'
                    }`}
                  >
                    {mode === 'enter_name' ? t('enterName') : t('anonymous')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="assignment-deadline-switch">
                  {t('deadlineLabel')}
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--color-text-secondary)]">
                    {hasDeadline ? t('deadlineCustom') : t('deadlineNone')}
                  </span>
                  <Switch
                    id="assignment-deadline-switch"
                    checked={hasDeadline}
                    onCheckedChange={setHasDeadline}
                  />
                </div>
              </div>
              {hasDeadline && (
                <Input
                  type="datetime-local"
                  value={deadlineLocal}
                  onChange={(e) => setDeadlineLocal(e.target.value)}
                  aria-label={t('deadlineCustom')}
                />
              )}
            </div>

            <div className="space-y-2.5 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/50 p-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="assign-show-answers">{t('showAnswers')}</Label>
                <Switch
                  id="assign-show-answers"
                  checked={showAnswers}
                  onCheckedChange={setShowAnswers}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="assign-show-leaderboard">
                  {t('showLeaderboard')}
                </Label>
                <Switch
                  id="assign-show-leaderboard"
                  checked={showLeaderboard}
                  onCheckedChange={setShowLeaderboard}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="assign-allow-restart">{t('allowRestart')}</Label>
                <Switch
                  id="assign-allow-restart"
                  checked={allowRestart}
                  onCheckedChange={setAllowRestart}
                />
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="rounded-[6px] border border-[var(--color-feedback-wrong)]/40 bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
              >
                {errorMessage}
              </p>
            )}

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                {t('done')}
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                data-testid="assignment-submit-btn"
              >
                {submitting ? t('submitting') : t('submit')}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}