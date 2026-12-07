'use client';

import * as React from 'react';
import { Check, Palette, Type } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getCompatibleTemplates } from '@/features/templates/compatibility';
import type { StandardTemplateKey, TemplateKey } from '@/features/templates/registry';
import type {
  ContentJSON,
  FontKey,
  VisualStyleKey,
} from '@/features/templates/schemas';
import type { PlanTier } from '@/lib/entitlements';
import { cn } from '@/lib/utils';

export interface SwitchTemplateSidebarProps {
  content: ContentJSON;
  activeTemplateKey: StandardTemplateKey;
  defaultTemplateKey: TemplateKey;
  visualStyle: VisualStyleKey;
  fontKey: FontKey;
  planTier: PlanTier;
  isOwner: boolean;
  isSavingDefault?: boolean;
  layout?: 'sidebar' | 'mobile-grid';
  onSelectTemplate: (templateKey: StandardTemplateKey) => void;
  onSetAsDefault: (templateKey: StandardTemplateKey) => void;
  onSelectVisualStyle: (style: VisualStyleKey) => void;
  onSelectFont: (font: FontKey) => void;
  onRequireLogin: (actionLabel: string) => void;
  onRequirePro: (featureName: string) => void;
}

const VISUAL_STYLES: readonly {
  key: VisualStyleKey;
  swatchClass: string;
}[] = [
  { key: 'classic', swatchClass: 'bg-[#F8FAFC] border-[#CBD5E1]' },
  { key: 'clouds', swatchClass: 'bg-gradient-to-b from-[#BAE6FD] to-[#E0F2FE] border-[#7DD3FC]' },
  { key: 'underwater', swatchClass: 'bg-gradient-to-b from-[#0E7490] to-[#164E63] border-[#22D3EE]' },
];

export function SwitchTemplateSidebar({
  content,
  activeTemplateKey,
  defaultTemplateKey,
  visualStyle,
  fontKey,
  isOwner,
  isSavingDefault = false,
  layout = 'sidebar',
  onSelectTemplate,
  onSetAsDefault,
  onSelectVisualStyle,
  onSelectFont,
}: SwitchTemplateSidebarProps) {
  const t = useTranslations('player');
  const locale = useLocale();

  const standardSummary = React.useMemo(
    () => getCompatibleTemplates(content, { showAll: false }),
    [content]
  );

  const visibleTemplates = standardSummary.compatible;

  const showSetDefault =
    isOwner && activeTemplateKey !== defaultTemplateKey;

  return (
    <aside
      aria-label={t('switchSidebar.title')}
      className={cn(
        'rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4',
        layout === 'sidebar' ? 'space-y-5' : 'space-y-3'
      )}
    >
      {/* Switch template section */}
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
            {t('switchSidebar.title')}
          </h2>
          {showSetDefault && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isSavingDefault}
              onClick={() => onSetAsDefault(activeTemplateKey)}
              data-testid="switch-set-default-btn"
              className="h-7 px-2 text-xs font-bold text-[var(--color-brand-link)]"
            >
              {isSavingDefault
                ? t('switchSidebar.settingDefault')
                : t('switchSidebar.setAsDefault')}
            </Button>
          )}
        </div>

        <div
          className={cn(
            layout === 'mobile-grid'
              ? 'grid grid-cols-2 gap-2'
              : 'flex flex-col gap-1.5'
          )}
        >
          {visibleTemplates.map((entry) => {
            const tpl = entry.template;
            const tplName = locale === 'vi' ? tpl.nameVi : tpl.nameEn;
            const isSelected = tpl.key === activeTemplateKey;

            return (
              <button
                key={tpl.key}
                type="button"
                data-testid={`switch-template-${tpl.key}`}
                aria-pressed={isSelected}
                onClick={() => {
                  onSelectTemplate(tpl.key as StandardTemplateKey);
                }}
                className={cn(
                  'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[6px] border px-3 py-2 text-left text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                  isSelected
                    ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]'
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border',
                      isSelected
                        ? 'border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] text-white'
                        : 'border-[var(--color-border-control)] bg-white'
                    )}
                    aria-hidden="true"
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                  <span className="truncate">{tplName}</span>
                </span>

                <span className="flex shrink-0 items-center gap-1">
                  {tpl.key === defaultTemplateKey && (
                    <span className="rounded bg-[var(--color-surface-muted)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-text-secondary)]">
                      {t('switchSidebar.currentDefault')}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Visual style & Fonts — STRICTLY HIDDEN ON MOBILE (< 768px) per design.md §2.5 */}
      <div
        data-testid="sidebar-visual-style-panel"
        className="hidden border-t border-[var(--color-divider)] pt-4 md:block"
      >
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--color-text-primary)]">
            <Palette className="h-4 w-4 text-[var(--color-brand-primary)]" aria-hidden="true" />
            <span>{t('switchSidebar.visualStyleTitle')}</span>
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {VISUAL_STYLES.map((item) => {
            const selected = visualStyle === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-testid={`visual-style-${item.key}`}
                aria-pressed={selected}
                onClick={() => {
                  onSelectVisualStyle(item.key);
                }}
                className={cn(
                  'flex flex-col items-center gap-1.5 rounded-[6px] border p-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                  selected
                    ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] hover:bg-[var(--color-surface-muted)]'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-7 w-full rounded-[4px] border',
                    item.swatchClass
                  )}
                />
                <span className="text-[11px] font-semibold text-[var(--color-text-primary)]">
                  {t(`styles.${item.key}`)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Fonts selector */}
        <div className="mt-4">
          <label
            htmlFor="player-font-select"
            className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)]"
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('switchSidebar.fontsTitle')}</span>
          </label>
          <Select
            value={fontKey}
            onValueChange={(nextValue) => {
              if (nextValue === 'default' || nextValue === 'primary') {
                onSelectFont(nextValue);
              }
            }}
          >
            <SelectTrigger
              id="player-font-select"
              data-testid="font-select-trigger"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{t('fonts.default')}</SelectItem>
              <SelectItem value="primary">{t('fonts.primary')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </aside>
  );
}