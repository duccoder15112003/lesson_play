'use client';

import * as React from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Sparkles,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getTemplateByKey, type TemplateKey } from '@/features/templates/registry';
import {
  ContentJSONSchema,
  DEFAULT_ACTIVITY_SETTINGS,
  type ActivitySettings,
  type ContentJSON,
  type FontKey,
  type VisualStyleKey,
} from '@/features/templates/schemas';
import { useRouter } from '@/i18n/routing';
import type { PlanTier } from '@/lib/entitlements';
import { GroupSetEditor, ItemListEditor } from './schemas/GroupItemEditors';
import { PairSetEditor, QuestionSetEditor } from './schemas/QuestionPairEditors';
import {
  ClozeTextEditor,
  SentenceListEditor,
  WordListEditor,
} from './schemas/TextWordEditors';

export interface ActivityEditorProps {
  mode: 'create' | 'edit';
  activityId?: string;
  planTier: PlanTier;
  currentActivityCount: number;
  templateKey: TemplateKey;
  initialTitle?: string;
  initialInstruction?: string;
  initialContent: ContentJSON;
  initialVisualStyleKey?: VisualStyleKey;
  initialFontKey?: FontKey;
  initialSettings?: ActivitySettings;
  onChangeTemplate?: () => void;
  onOpenAiModal: () => void;
  onRequireUpgrade: (featureName: string) => void;
}

export function ActivityEditor({
  mode,
  activityId,
  templateKey,
  initialTitle = '',
  initialInstruction = '',
  initialContent,
  initialVisualStyleKey = 'classic',
  initialFontKey = 'default',
  initialSettings = DEFAULT_ACTIVITY_SETTINGS,
  onChangeTemplate,
  onOpenAiModal,
  onRequireUpgrade,
}: ActivityEditorProps) {
  const t = useTranslations('editor');
  const locale = useLocale();
  const router = useRouter();

  const template = getTemplateByKey(templateKey);
  const templateName = template
    ? locale === 'vi'
      ? template.nameVi
      : template.nameEn
    : templateKey;
  const minItems = template?.minItems ?? 1;

  const [title, setTitle] = React.useState(initialTitle);
  const [instruction, setInstruction] = React.useState(initialInstruction);
  const [showInstruction, setShowInstruction] = React.useState(
    initialInstruction.trim().length > 0
  );
  const [content, setContent] = React.useState<ContentJSON>(initialContent);
  const [visualStyleKey, setVisualStyleKey] =
    React.useState<VisualStyleKey>(initialVisualStyleKey);
  const [fontKey, setFontKey] = React.useState<FontKey>(initialFontKey);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleDone = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    const trimmedTitle = title.trim();
    if (trimmedTitle.length === 0) {
      setErrorMessage(t('editor.validationErrorTitle'));
      return;
    }

    const parsedContent = ContentJSONSchema.safeParse(content);
    if (!parsedContent.success) {
      setErrorMessage(t('editor.validationErrorTitle'));
      return;
    }

    if (parsedContent.data.schemaType === 'QUESTION_SET') {
      const missingCorrect = parsedContent.data.items.some(
        (q) => !q.options.some((o) => o.isCorrect)
      );
      if (missingCorrect) {
        setErrorMessage(t('editor.fields.options'));
        return;
      }
    }

    if (parsedContent.data.schemaType === 'CLOZE_TEXT') {
      const missingToken = parsedContent.data.items.some(
        (c) => !/\{\{.+?\}\}/.test(c.template)
      );
      if (missingToken) {
        setErrorMessage(t('editor.fields.clozeHint'));
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const isEdit = mode === 'edit' && Boolean(activityId);
      const endpoint = isEdit
        ? `/api/v1/activities/${encodeURIComponent(activityId ?? '')}`
        : '/api/v1/activities';
      const method = isEdit ? 'PATCH' : 'POST';

      const bodyPayload = isEdit
        ? {
            title: trimmedTitle,
            instruction: instruction.trim(),
            defaultTemplateKey: templateKey,
            defaultVisualStyleKey: visualStyleKey,
            fontKey,
            contentJson: parsedContent.data,
          }
        : {
            title: trimmedTitle,
            instruction: instruction.trim(),
            schemaType: parsedContent.data.schemaType,
            contentJson: parsedContent.data,
            defaultTemplateKey: templateKey,
            defaultVisualStyleKey: visualStyleKey,
            fontKey,
            settingsJson: initialSettings,
            locale: locale === 'en' ? 'en' : 'vi',
          };

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const payload = (await res.json().catch(() => null)) as {
        id?: string;
        slug?: string;
        code?: string;
        detail?: string;
      } | null;

      if (!res.ok) {
        if (
          res.status === 403 &&
          (payload?.code === 'PRO_REQUIRED' ||
            payload?.code === 'SUBSCRIPTION_REQUIRED')
        ) {
          onRequireUpgrade(templateName);
          return;
        }
        setErrorMessage(payload?.detail ?? t('editor.saveFailed'));
        return;
      }

      if (payload?.id && payload?.slug) {
        router.push(`/resource/${payload.id}/${payload.slug}`);
        return;
      }

      setErrorMessage(t('editor.saveFailed'));
    } catch {
      setErrorMessage(t('editor.saveFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleDone} className="space-y-5">
      {/* Top Toolbar */}
      <div className="rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-surface-card)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'create' && onChangeTemplate && (
              <Button
                type="button"
                variant="outline"
                size="touch"
                onClick={onChangeTemplate}
                data-testid="editor-change-template-btn"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t('changeTemplate')}</span>
              </Button>
            )}
            <Badge variant="default" className="px-3 py-1 text-xs font-bold">
              {templateName}
            </Badge>
            <Badge variant="secondary" className="px-2.5 py-1 text-xs">
              {t(`editor.schemaLabels.${content.schemaType}`)}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="promo"
              size="touch"
              onClick={onOpenAiModal}
              data-testid="editor-ai-btn"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t('generateAi')}</span>
            </Button>

            <Button
              type="submit"
              size="touch"
              disabled={isSubmitting}
              data-testid="editor-done-btn"
              className="min-w-[120px] font-bold"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{t('saving')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t('done')}</span>
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Title, Instruction, Style & Font */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="space-y-1.5 md:col-span-6">
            <Label htmlFor="activity-title-input">
              {t('editor.activityTitleLabel')}
            </Label>
            <Input
              id="activity-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('editor.activityTitlePlaceholder')}
              className="h-11"
              maxLength={160}
              required
              data-testid="activity-title-input"
            />
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="activity-style-select">
              {t('editor.visualStyleLabel')}
            </Label>
            <Select
              value={visualStyleKey}
              onValueChange={(val) => setVisualStyleKey(val as VisualStyleKey)}
            >
              <SelectTrigger id="activity-style-select" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="classic">{t('editor.styleClassic')}</SelectItem>
                <SelectItem value="clouds">{t('editor.styleClouds')}</SelectItem>
                <SelectItem value="underwater">
                  {t('editor.styleUnderwater')}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <Label htmlFor="activity-font-select">{t('editor.fontLabel')}</Label>
            <Select
              value={fontKey}
              onValueChange={(val) => setFontKey(val as FontKey)}
            >
              <SelectTrigger id="activity-font-select" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">{t('editor.fontDefault')}</SelectItem>
                <SelectItem value="primary">{t('editor.fontPrimary')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-3">
          {!showInstruction ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="min-h-[44px] text-[var(--color-brand-link)]"
              onClick={() => setShowInstruction(true)}
            >
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              <span>{t('editor.addInstruction')}</span>
            </Button>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="activity-instruction-input">
                  {t('editor.instructionLabel')}
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    setInstruction('');
                    setShowInstruction(false);
                  }}
                  className="text-xs font-semibold text-[var(--color-text-secondary)] hover:underline cursor-pointer"
                >
                  {t('editor.hideInstruction')}
                </button>
              </div>
              <Input
                id="activity-instruction-input"
                value={instruction}
                onChange={(e) => setInstruction(e.target.value)}
                placeholder={t('editor.instructionPlaceholder')}
                className="h-11"
                maxLength={300}
                data-testid="activity-instruction-input"
              />
            </div>
          )}
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          data-testid="editor-error-alert"
          className="rounded-[8px] border border-[var(--color-feedback-wrong)]/40 bg-red-50 px-4 py-3 text-sm font-semibold text-[var(--color-feedback-wrong)]"
        >
          {errorMessage}
        </div>
      )}

      {/* Schema-Driven Items Editor */}
      <section aria-labelledby="editor-items-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2
            id="editor-items-heading"
            className="text-base font-extrabold text-[var(--color-text-primary)]"
          >
            {t('editor.itemsSection')}
          </h2>
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            {t('editor.minItemsHint', { min: minItems })}
          </span>
        </div>

        {content.schemaType === 'QUESTION_SET' && (
          <QuestionSetEditor
            content={content}
            minItems={minItems}
            onChange={setContent}
          />
        )}
        {content.schemaType === 'PAIR_SET' && (
          <PairSetEditor
            content={content}
            minItems={minItems}
            onChange={setContent}
          />
        )}
        {content.schemaType === 'GROUP_SET' && (
          <GroupSetEditor content={content} onChange={setContent} />
        )}
        {content.schemaType === 'ITEM_LIST' && (
          <ItemListEditor
            content={content}
            minItems={minItems}
            onChange={setContent}
          />
        )}
        {content.schemaType === 'CLOZE_TEXT' && (
          <ClozeTextEditor
            content={content}
            minItems={minItems}
            onChange={setContent}
          />
        )}
        {content.schemaType === 'SENTENCE_LIST' && (
          <SentenceListEditor
            content={content}
            minItems={minItems}
            onChange={setContent}
          />
        )}
        {content.schemaType === 'WORD_LIST' && (
          <WordListEditor
            content={content}
            minItems={minItems}
            onChange={setContent}
          />
        )}
      </section>
    </form>
  );
}
