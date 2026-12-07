'use client';

import * as React from 'react';
import { FileUp, Loader2, Sparkles, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { LoginRequiredModal } from '@/components/gating/LoginRequiredModal';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  getStandardTemplates,
  type TemplateKey,
} from '@/features/templates/registry';
import type { ContentJSON } from '@/features/templates/schemas';
import { can, type PlanTier } from '@/lib/entitlements';

const MAX_AI_FILE_BYTES = 4 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.txt', '.pdf', '.docx'];

export interface AiDraftPreview {
  title: string;
  instruction: string;
  content: ContentJSON;
  source: 'mock' | 'gemini';
  templateKey: TemplateKey;
}

export interface AiGenerateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  planTier: PlanTier;
  defaultTemplateKey?: TemplateKey;
  onApplyDraft: (draft: AiDraftPreview) => void;
}

function isSupportedAiFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function summarizeDraftItems(content: ContentJSON): string[] {
  switch (content.schemaType) {
    case 'QUESTION_SET':
      return content.items.map((item) => item.prompt.text);
    case 'PAIR_SET':
      return content.items.map(
        (item) => `${item.left.text} — ${item.right.text}`
      );
    case 'GROUP_SET':
      return content.groups.map(
        (group) => `${group.name} (${group.items.length})`
      );
    case 'ITEM_LIST':
      return content.items.map((item) => item.prompt.text);
    case 'CLOZE_TEXT':
      return content.items.map((item) => item.template);
    case 'SENTENCE_LIST':
      return content.items.map((item) => item.sentence);
    case 'WORD_LIST':
      return content.items.map(
        (item) => `${item.word}${item.clue ? ` — ${item.clue}` : ''}`
      );
  }
}

export function AiGenerateModal({
  open,
  onOpenChange,
  planTier,
  defaultTemplateKey = 'quiz',
  onApplyDraft,
}: AiGenerateModalProps) {
  const t = useTranslations('editor.aiModal');
  const locale = useLocale();
  const aiEntitlement = can(planTier, 'ai:generate');

  const availableTemplates = React.useMemo(() => getStandardTemplates(), []);

  const [topic, setTopic] = React.useState('');
  const [ageGroup, setAgeGroup] = React.useState('');
  const [language, setLanguage] = React.useState<'vi' | 'en'>(
    locale === 'en' ? 'en' : 'vi'
  );
  const [count, setCount] = React.useState<number>(6);
  const [templateOverride, setTemplateOverride] =
    React.useState<TemplateKey | null>(null);
  const templateKey = templateOverride ?? defaultTemplateKey;
  const [file, setFile] = React.useState<File | null>(null);
  const [isGenerating, setIsGenerating] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<AiDraftPreview | null>(null);

  if (!aiEntitlement.allowed) {
    return (
      <LoginRequiredModal
        open={open}
        onOpenChange={onOpenChange}
        actionLabel={t('title')}
        nextPath="/create"
      />
    );
  }

  const handleFileChange = (selected: File | undefined) => {
    setErrorMessage(null);
    if (!selected) {
      setFile(null);
      return;
    }
    if (!isSupportedAiFile(selected)) {
      setErrorMessage(t('fileInvalidType'));
      return;
    }
    if (selected.size > MAX_AI_FILE_BYTES) {
      setErrorMessage(t('fileTooLarge'));
      return;
    }
    setFile(selected);
  };

  const handleGenerate = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (topic.trim().length === 0 && !file) {
      setErrorMessage(t('errorTopicOrFile'));
      return;
    }

    setIsGenerating(true);
    try {
      let response: Response;
      if (file) {
        const formData = new FormData();
        formData.append('topic', topic.trim());
        formData.append('ageGroup', ageGroup.trim());
        formData.append('language', language);
        formData.append('count', String(count));
        formData.append('templateKey', templateKey);
        formData.append('file', file);

        response = await fetch('/api/v1/ai/generate', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/v1/ai/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: topic.trim(),
            ageGroup: ageGroup.trim(),
            language,
            count,
            templateKey,
          }),
        });
      }

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => null)) as {
          detail?: string;
        } | null;
        setErrorMessage(errPayload?.detail ?? t('errorGeneric'));
        return;
      }

      const draft = (await response.json()) as AiDraftPreview;
      setPreview(draft);
    } catch {
      setErrorMessage(t('errorGeneric'));
    } finally {
      setIsGenerating(false);
    }
  };

  const previewItems = preview ? summarizeDraftItems(preview.content) : [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-extrabold">
            <Sparkles
              className="h-5 w-5 text-[var(--color-promo-text)]"
              aria-hidden="true"
            />
            <span>{t('title')}</span>
          </DialogTitle>
          <DialogDescription>{t('description')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ai-topic-input">{t('topicLabel')}</Label>
            <Textarea
              id="ai-topic-input"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={t('topicPlaceholder')}
              rows={2}
              data-testid="ai-topic-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ai-age-input">{t('ageLabel')}</Label>
              <Input
                id="ai-age-input"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                placeholder={t('agePlaceholder')}
                className="h-11"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ai-language-select">{t('languageLabel')}</Label>
              <Select
                value={language}
                onValueChange={(val) => setLanguage(val as 'vi' | 'en')}
              >
                <SelectTrigger id="ai-language-select" className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="vi">{t('languageVi')}</SelectItem>
                  <SelectItem value="en">{t('languageEn')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ai-template-select">{t('templateLabel')}</Label>
              <Select
                value={templateKey}
                onValueChange={(val) => setTemplateOverride(val as TemplateKey)}
              >
                <SelectTrigger id="ai-template-select" className="h-11">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableTemplates.map((tpl) => (
                    <SelectItem key={tpl.key} value={tpl.key}>
                      {locale === 'vi' ? tpl.nameVi : tpl.nameEn}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ai-count-input">{t('countLabel')}</Label>
              <Input
                id="ai-count-input"
                type="number"
                min={3}
                max={15}
                value={count}
                onChange={(e) => {
                  const nextVal = Number(e.target.value);
                  if (!Number.isNaN(nextVal)) {
                    setCount(Math.min(15, Math.max(3, nextVal)));
                  }
                }}
                className="h-11"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{t('fileLabel')}</Label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[4px] border border-[var(--color-border-control)] bg-[var(--color-surface-card)] px-3 text-sm font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]">
                <FileUp className="h-4 w-4" aria-hidden="true" />
                <span>{t('chooseFile')}</span>
                <input
                  type="file"
                  accept=".txt,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="sr-only"
                  onChange={(e) => {
                    handleFileChange(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              {file && (
                <Badge variant="secondary" className="gap-1.5 py-1.5">
                  <span className="max-w-[200px] truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={t('clearFile')}
                    onClick={() => setFile(null)}
                    className="rounded p-0.5 hover:bg-[var(--color-divider)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </Badge>
              )}
            </div>
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-[6px] border border-[var(--color-feedback-wrong)]/30 bg-red-50 px-3 py-2 text-xs font-semibold text-[var(--color-feedback-wrong)]"
            >
              {errorMessage}
            </p>
          )}

          {preview && (
            <div
              data-testid="ai-draft-preview"
              className="space-y-2 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-[var(--color-text-primary)]">
                  {preview.title}
                </p>
                <Badge variant="promo">
                  {preview.source === 'gemini'
                    ? t('sourceGemini')
                    : t('sourceMock')}
                </Badge>
              </div>
              {preview.instruction && (
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {preview.instruction}
                </p>
              )}
              <ol className="max-h-48 space-y-1 overflow-y-auto pl-5 text-xs text-[var(--color-text-primary)] list-decimal">
                {previewItems.map((line, idx) => (
                  <li key={`${idx}-${line.slice(0, 12)}`}>{line}</li>
                ))}
              </ol>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              size="touch"
              onClick={() => onOpenChange(false)}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              variant={preview ? 'outline' : 'default'}
              size="touch"
              disabled={isGenerating}
              data-testid="ai-generate-submit-btn"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{t('generating')}</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {preview ? t('regenerateCta') : t('generateCta')}
                  </span>
                </>
              )}
            </Button>

            {preview && (
              <Button
                type="button"
                variant="pro"
                size="touch"
                data-testid="ai-apply-draft-btn"
                onClick={() => {
                  onApplyDraft(preview);
                  onOpenChange(false);
                }}
              >
                {t('applyCta')}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
