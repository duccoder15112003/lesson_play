'use client';

import * as React from 'react';
import type { ActivityDto } from '@/features/activities/service';
import type { TemplateKey } from '@/features/templates/registry';
import type { ContentJSON } from '@/features/templates/schemas';
import type { PlanTier } from '@/lib/entitlements';
import { ActivityEditor } from './ActivityEditor';
import { AiGenerateModal, type AiDraftPreview } from './AiGenerateModal';
import { createEmptyContentForTemplate } from './editor-helpers';
import { TemplatePicker } from './TemplatePicker';

export interface CreateStudioClientProps {
  planTier: PlanTier;
  currentActivityCount: number;
  initialActivity?: ActivityDto;
  initialTemplateKey?: TemplateKey;
}

export function CreateStudioClient({
  planTier,
  currentActivityCount,
  initialActivity,
  initialTemplateKey,
}: CreateStudioClientProps) {
  const isEditMode = Boolean(initialActivity);

  const [selectedTemplateKey, setSelectedTemplateKey] =
    React.useState<TemplateKey | null>(
      initialActivity?.defaultTemplateKey ?? initialTemplateKey ?? null
    );
  const [draftTitle, setDraftTitle] = React.useState(
    initialActivity?.title ?? ''
  );
  const [draftInstruction, setDraftInstruction] = React.useState(
    initialActivity?.instruction ?? ''
  );
  const [draftContent, setDraftContent] = React.useState<ContentJSON | null>(
    () => {
      if (initialActivity) {
        return initialActivity.content;
      }
      if (initialTemplateKey) {
        return createEmptyContentForTemplate(initialTemplateKey);
      }
      return null;
    }
  );
  const [draftRevision, setDraftRevision] = React.useState(0);

  const [aiModalOpen, setAiModalOpen] = React.useState(false);

  const handleRequireUpgrade = () => {
    // Subscriptions removed — no upgrade gating.
  };

  const handleSelectTemplate = (templateKey: TemplateKey) => {
    setSelectedTemplateKey(templateKey);
    setDraftContent(createEmptyContentForTemplate(templateKey));
    setDraftRevision((prev) => prev + 1);
  };

  const handleApplyAiDraft = (draft: AiDraftPreview) => {
    setSelectedTemplateKey(draft.templateKey);
    setDraftTitle(draft.title);
    setDraftInstruction(draft.instruction);
    setDraftContent(draft.content);
    setDraftRevision((prev) => prev + 1);
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:py-8">
      {selectedTemplateKey && draftContent ? (
        <ActivityEditor
          key={`${selectedTemplateKey}-${draftRevision}`}
          mode={isEditMode ? 'edit' : 'create'}
          activityId={initialActivity?.id}
          planTier={planTier}
          currentActivityCount={currentActivityCount}
          templateKey={selectedTemplateKey}
          initialTitle={draftTitle}
          initialInstruction={draftInstruction}
          initialContent={draftContent}
          initialVisualStyleKey={initialActivity?.defaultVisualStyleKey}
          initialFontKey={initialActivity?.fontKey}
          initialSettings={initialActivity?.settings}
          onChangeTemplate={
            isEditMode
              ? undefined
              : () => {
                  setSelectedTemplateKey(null);
                  setDraftContent(null);
                }
          }
          onOpenAiModal={() => setAiModalOpen(true)}
          onRequireUpgrade={handleRequireUpgrade}
        />
      ) : (
        <TemplatePicker
          planTier={planTier}
          onSelectTemplate={handleSelectTemplate}
          onOpenAiModal={() => setAiModalOpen(true)}
          onRequireUpgrade={handleRequireUpgrade}
        />
      )}

      <AiGenerateModal
        open={aiModalOpen}
        onOpenChange={setAiModalOpen}
        planTier={planTier}
        defaultTemplateKey={selectedTemplateKey ?? 'quiz'}
        onApplyDraft={handleApplyAiDraft}
      />
    </main>
  );
}
