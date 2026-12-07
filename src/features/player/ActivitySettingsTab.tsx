'use client';

import * as React from 'react';
import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import {
  DEFAULT_ACTIVITY_SETTINGS,
  type ActivitySettings,
  type OptionLabelMode,
  type TimerMode,
} from '@/features/templates/schemas';
import type { PlanTier } from '@/lib/entitlements';
import { cn } from '@/lib/utils';

export interface ActivitySettingsTabProps {
  settings: ActivitySettings;
  planTier: PlanTier;
  isOwner: boolean;
  onUpdateSettings: (nextSettings: ActivitySettings) => void;
  onRequireSubscription: (featureName: string) => void;
}

export function ActivitySettingsTab({
  settings,
  isOwner,
  onUpdateSettings,
}: ActivitySettingsTabProps) {
  const t = useTranslations('player.tabs.settings');

  const applyUpdate = (patch: Partial<ActivitySettings>) => {
    onUpdateSettings({
      ...settings,
      ...patch,
    });
  };

  const timerOptions: readonly { value: TimerMode; label: string }[] = [
    { value: 'none', label: t('timerNone') },
    { value: 'count_up', label: t('timerCountUp') },
    { value: 'count_down', label: t('timerCountDown') },
  ];

  const labelOptions: readonly { value: OptionLabelMode; label: string }[] = [
    { value: 'letters', label: t('labelsLetters') },
    { value: 'none', label: t('labelsNone') },
  ];

  return (
    <div className="space-y-5" data-testid="activity-settings-tab">
      {!isOwner && (
        <p className="rounded-[6px] border border-[var(--color-border-subtle)] bg-[var(--color-plan-standard-bg)] px-3 py-2 text-xs text-[var(--color-text-secondary)]">
          {t('visitorHint')}
        </p>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {/* 1. Timer */}
        <section className="space-y-3 rounded-[8px] border border-[var(--color-border-subtle)] p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              {t('timerGroup')}
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {timerOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-testid={`setting-timer-${opt.value}`}
                aria-pressed={settings.timerMode === opt.value}
                onClick={() => applyUpdate({ timerMode: opt.value })}
                className={cn(
                  'inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[6px] border px-2 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                  settings.timerMode === opt.value
                    ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]'
                )}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {settings.timerMode === 'count_down' && (
            <div className="flex items-center gap-2 pt-1">
              <Label htmlFor="settings-timer-seconds" className="text-xs">
                {t('timerSeconds')}
              </Label>
              <Input
                id="settings-timer-seconds"
                type="number"
                min={10}
                max={3600}
                value={settings.timerSeconds}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) {
                    applyUpdate({
                      timerSeconds: Math.min(3600, Math.max(10, val)),
                    });
                  }
                }}
                className="h-8 w-24 text-xs"
              />
            </div>
          )}
        </section>

        {/* 2. Pace & Mastery */}
        <section className="space-y-3 rounded-[8px] border border-[var(--color-border-subtle)] p-4">
          <h3 className="text-sm font-extrabold text-[var(--color-text-primary)]">
            {t('paceGroup')} &amp; {t('masteryGroup')}
          </h3>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="setting-auto-proceed" className="text-xs font-medium">
              {t('autoProceed')}
            </Label>
            <Switch
              id="setting-auto-proceed"
              checked={settings.autoProceed}
              onCheckedChange={(checked) => applyUpdate({ autoProceed: checked })}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="setting-single-retry" className="text-xs font-medium">
              {t('allowSingleRetry')}
            </Label>
            <Switch
              id="setting-single-retry"
              checked={settings.allowSingleRetry}
              onCheckedChange={(checked) =>
                applyUpdate({ allowSingleRetry: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="setting-show-answers" className="text-xs font-medium">
              {t('showAnswersAtEnd')}
            </Label>
            <Switch
              id="setting-show-answers"
              checked={settings.showAnswersAtEnd}
              onCheckedChange={(checked) =>
                applyUpdate({ showAnswersAtEnd: checked })
              }
            />
          </div>
        </section>

        {/* 3. Anti-cheating */}
        <section className="space-y-3 rounded-[8px] border border-[var(--color-border-subtle)] p-4">
          <h3 className="text-sm font-extrabold text-[var(--color-text-primary)]">
            {t('antiCheatGroup')}
          </h3>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="setting-shuffle-questions" className="text-xs font-medium">
              {t('shuffleQuestions')}
            </Label>
            <Switch
              id="setting-shuffle-questions"
              data-testid="setting-shuffle-questions"
              checked={settings.shuffleQuestions}
              onCheckedChange={(checked) =>
                applyUpdate({ shuffleQuestions: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="setting-shuffle-options" className="text-xs font-medium">
              {t('shuffleOptions')}
            </Label>
            <Switch
              id="setting-shuffle-options"
              checked={settings.shuffleOptions}
              onCheckedChange={(checked) =>
                applyUpdate({ shuffleOptions: checked })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <Label htmlFor="setting-blur-tab" className="text-xs font-medium">
                {t('blurOnTabLeave')}
              </Label>
              <Badge variant="promo" className="px-1.5 py-0 text-[10px]">
                {t('newBadge')}
              </Badge>
            </div>
            <Switch
              id="setting-blur-tab"
              data-testid="setting-blur-on-tab"
              checked={settings.blurOnTabLeave}
              onCheckedChange={(checked) =>
                applyUpdate({ blurOnTabLeave: checked })
              }
            />
          </div>
        </section>

        {/* 4. Layout & Lives */}
        <section className="space-y-4 rounded-[8px] border border-[var(--color-border-subtle)] p-4">
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              {t('layoutGroup')}
            </h3>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                {t('optionLabels')}
              </span>
              <div className="flex gap-1.5">
                {labelOptions.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={settings.optionLabels === opt.value}
                    onClick={() => applyUpdate({ optionLabels: opt.value })}
                    className={cn(
                      'min-h-[34px] rounded-[6px] border px-3 py-1 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                      settings.optionLabels === opt.value
                        ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                        : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)]'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--color-divider)] pt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Label htmlFor="setting-lives-slider" className="text-sm font-extrabold">
                  {t('lives')}
                </Label>
              </div>
              <span
                data-testid="setting-lives-label"
                className="text-xs font-bold text-[var(--color-brand-link)]"
              >
                {settings.lives === 0
                  ? t('livesUnlimited')
                  : t('livesCount', { count: settings.lives })}
              </span>
            </div>
            <Slider
              id="setting-lives-slider"
              data-testid="setting-lives-slider"
              aria-label={t('lives')}
              min={0}
              max={5}
              step={1}
              value={[settings.lives]}
              onValueChange={(values) => {
                const next = values[0] ?? 0;
                applyUpdate({ lives: next });
              }}
            />
          </div>
        </section>
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onUpdateSettings({ ...DEFAULT_ACTIVITY_SETTINGS })}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('resetDefaults')}</span>
        </Button>
      </div>
    </div>
  );
}