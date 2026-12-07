'use client';

import * as React from 'react';
import { Check, Code2, Copy, Image as ImageIcon, Square } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { BRAND } from '@/config/brand';
import { cn } from '@/lib/utils';

export type EmbedStyleOption = 'icon' | 'thumbnail' | 'iframe';

export interface EmbedAssignmentOption {
  id: string;
  title: string;
  accessCode: string;
}

export interface EmbedModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activityId: string;
  activityTitle: string;
  resourceUrl: string;
  embedBaseUrl: string;
  assignments?: readonly EmbedAssignmentOption[];
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function EmbedModal({
  open,
  onOpenChange,
  activityId,
  activityTitle,
  resourceUrl,
  embedBaseUrl,
  assignments = [],
}: EmbedModalProps) {
  const t = useTranslations('player.embedModal');
  const [embedStyle, setEmbedStyle] = React.useState<EmbedStyleOption>('iframe');
  const [useAssignment, setUseAssignment] = React.useState(false);
  const [selectedCode, setSelectedCode] = React.useState<string>(
    assignments[0]?.accessCode ?? ''
  );
  const [copied, setCopied] = React.useState(false);

  const effectiveSelectedCode = selectedCode || assignments[0]?.accessCode || '';
  const activeCode =
    useAssignment && effectiveSelectedCode ? effectiveSelectedCode : '';
  const targetEmbedUrl = activeCode
    ? `${embedBaseUrl}?assignmentCode=${encodeURIComponent(activeCode)}`
    : embedBaseUrl;
  const targetResourceUrl = activeCode
    ? `${resourceUrl}?assignmentCode=${encodeURIComponent(activeCode)}`
    : resourceUrl;

  const snippet = React.useMemo(() => {
    const safeTitleAttr = escapeHtmlAttr(activityTitle);
    const safeTitleText = escapeHtmlText(activityTitle);
    const safeResourceHref = escapeHtmlAttr(targetResourceUrl);
    const safeEmbedSrc = escapeHtmlAttr(targetEmbedUrl);

    if (embedStyle === 'icon') {
      return `<a href="${safeResourceHref}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid #D8E2E8;border-radius:6px;background:#FFFFFF;color:#039BE5;font-family:sans-serif;font-weight:700;text-decoration:none;">&#9654; ${safeTitleText} (${BRAND.name})</a>`;
    }

    if (embedStyle === 'thumbnail') {
      return `<div style="max-width:340px;border:1px solid #D8E2E8;border-radius:8px;overflow:hidden;background:#FFFFFF;font-family:sans-serif;"><div style="background:#EFF8FF;padding:24px;text-align:center;color:#03ABF2;font-weight:800;font-size:18px;">${BRAND.name}</div><div style="padding:12px;"><div style="font-weight:700;color:#1F2937;margin-bottom:8px;">${safeTitleText}</div><a href="${safeResourceHref}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:8px 14px;border-radius:6px;background:#03ABF2;color:#FFFFFF;font-weight:700;text-decoration:none;">Play</a></div></div>`;
    }

    return `<iframe style="max-width:100%" src="${safeEmbedSrc}" title="${safeTitleAttr}" width="958" height="556" frameborder="0" allowfullscreen></iframe>`;
  }, [activityTitle, embedStyle, targetEmbedUrl, targetResourceUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const styles: readonly {
    key: EmbedStyleOption;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { key: 'icon', label: t('styleSmallIcon'), icon: <Square className="h-4 w-4" aria-hidden="true" /> },
    { key: 'thumbnail', label: t('styleThumbnail'), icon: <ImageIcon className="h-4 w-4" aria-hidden="true" /> },
    { key: 'iframe', label: t('styleIframe'), icon: <Code2 className="h-4 w-4" aria-hidden="true" /> },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl" data-testid={`embed-modal-${activityId}`}>
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Style selector */}
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
              {t('styleLabel')}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {styles.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  data-testid={`embed-style-${option.key}`}
                  aria-pressed={embedStyle === option.key}
                  onClick={() => setEmbedStyle(option.key)}
                  className={cn(
                    'flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[6px] border p-2.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                    embedStyle === option.key
                      ? 'border-[var(--color-brand-primary)] bg-[var(--color-plan-standard-bg)] text-[var(--color-brand-link)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]'
                  )}
                >
                  {option.icon}
                  <span>{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Optional Assignment embed toggle */}
          <div className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[var(--color-text-primary)]">
                  {t('assignmentToggle')}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {t('assignmentHint')}
                </p>
              </div>
              <Switch
                checked={useAssignment}
                onCheckedChange={setUseAssignment}
                aria-label={t('assignmentToggle')}
                data-testid="embed-assignment-toggle"
              />
            </div>

            {useAssignment && (
              <div className="mt-3">
                {assignments.length > 0 ? (
                  <Select
                    value={effectiveSelectedCode}
                    onValueChange={setSelectedCode}
                  >
                    <SelectTrigger aria-label={t('assignmentSelectLabel')}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {assignments.map((a) => (
                        <SelectItem key={a.id} value={a.accessCode}>
                          {a.title} ({a.accessCode})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                    {t('noAssignments')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* HTML Code Output */}
          <div>
            <label
              htmlFor="embed-html-code"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[var(--color-text-secondary)]"
            >
              {t('codeLabel')}
            </label>
            <textarea
              id="embed-html-code"
              data-testid="embed-snippet-textarea"
              readOnly
              rows={4}
              value={snippet}
              onClick={(e) => e.currentTarget.select()}
              className="w-full rounded-[6px] border border-[var(--color-border-control)] bg-[#F8FAFC] p-3 font-mono text-xs text-[var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)]"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            {t('close')}
          </Button>
          <Button type="button" onClick={handleCopy} data-testid="embed-copy-btn">
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{t('copied')}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>{t('copyCode')}</span>
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}