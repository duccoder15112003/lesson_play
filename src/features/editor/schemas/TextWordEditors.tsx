'use client';

import * as React from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
  ClozeSentence,
  ClozeTextContent,
  SentenceItem,
  SentenceListContent,
  WordItem,
  WordListContent,
} from '@/features/templates/schemas';
import {
  createDefaultClozeItem,
  createDefaultSentenceItem,
  createDefaultWordItem,
  duplicateArrayItem,
  moveArrayItem,
  nextEditorId,
  removeArrayItem,
} from '../editor-helpers';
import { MediaInputControl } from '../MediaInputControl';
import { SortableItemShell } from '../SortableItemShell';

export interface ClozeTextEditorProps {
  content: ClozeTextContent;
  minItems: number;
  onChange: (next: ClozeTextContent) => void;
}

export function ClozeTextEditor({
  content,
  minItems,
  onChange,
}: ClozeTextEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const effectiveMin = Math.max(1, minItems);

  const updateItems = (nextItems: ClozeSentence[]) => {
    onChange({ ...content, items: nextItems });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = content.items.findIndex((item) => item.id === active.id);
    const newIndex = content.items.findIndex((item) => item.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) {
      updateItems(moveArrayItem(content.items, oldIndex, newIndex));
    }
  };

  const updateCloze = (index: number, patch: Partial<ClozeSentence>) => {
    updateItems(
      content.items.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      )
    );
  };

  return (
    <div className="space-y-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={content.items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {content.items.map((item, idx) => (
              <SortableItemShell
                key={item.id}
                id={item.id}
                index={idx}
                total={content.items.length}
                minItems={effectiveMin}
                onMoveUp={() =>
                  updateItems(moveArrayItem(content.items, idx, idx - 1))
                }
                onMoveDown={() =>
                  updateItems(moveArrayItem(content.items, idx, idx + 1))
                }
                onDuplicate={() =>
                  updateItems(
                    duplicateArrayItem(content.items, idx, (src) => ({
                      ...src,
                      id: nextEditorId('c'),
                      distractors: [...src.distractors],
                    }))
                  )
                }
                onDelete={() =>
                  updateItems(removeArrayItem(content.items, idx, effectiveMin))
                }
              >
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`cloze-${item.id}-tpl`}>
                      {t('fields.clozeTemplate')}
                    </Label>
                    <Input
                      id={`cloze-${item.id}-tpl`}
                      value={item.template}
                      onChange={(e) =>
                        updateCloze(idx, { template: e.target.value })
                      }
                      placeholder={t('fields.clozeTemplatePlaceholder')}
                      className="h-11"
                    />
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {t('fields.clozeHint')}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`cloze-${item.id}-dist`}>
                      {t('fields.clozeDistractors')}
                    </Label>
                    <Input
                      id={`cloze-${item.id}-dist`}
                      value={item.distractors.join(', ')}
                      onChange={(e) =>
                        updateCloze(idx, {
                          distractors: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter((s) => s.length > 0)
                            .slice(0, 10),
                        })
                      }
                      placeholder={t('fields.clozeDistractorsPlaceholder')}
                      className="h-11"
                    />
                  </div>
                </div>
              </SortableItemShell>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {content.items.length < 30 && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="w-full border-dashed"
          onClick={() => updateItems([...content.items, createDefaultClozeItem()])}
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addItem')}</span>
        </Button>
      )}
    </div>
  );
}

export interface SentenceListEditorProps {
  content: SentenceListContent;
  minItems: number;
  onChange: (next: SentenceListContent) => void;
}

export function SentenceListEditor({
  content,
  minItems,
  onChange,
}: SentenceListEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const effectiveMin = Math.max(1, minItems);

  const updateItems = (nextItems: SentenceItem[]) => {
    onChange({ ...content, items: nextItems });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = content.items.findIndex((item) => item.id === active.id);
    const newIndex = content.items.findIndex((item) => item.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) {
      updateItems(moveArrayItem(content.items, oldIndex, newIndex));
    }
  };

  const updateSentence = (index: number, patch: Partial<SentenceItem>) => {
    updateItems(
      content.items.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      )
    );
  };

  return (
    <div className="space-y-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={content.items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {content.items.map((item, idx) => (
              <SortableItemShell
                key={item.id}
                id={item.id}
                index={idx}
                total={content.items.length}
                minItems={effectiveMin}
                onMoveUp={() =>
                  updateItems(moveArrayItem(content.items, idx, idx - 1))
                }
                onMoveDown={() =>
                  updateItems(moveArrayItem(content.items, idx, idx + 1))
                }
                onDuplicate={() =>
                  updateItems(
                    duplicateArrayItem(content.items, idx, (src) => ({
                      ...src,
                      id: nextEditorId('s'),
                    }))
                  )
                }
                onDelete={() =>
                  updateItems(removeArrayItem(content.items, idx, effectiveMin))
                }
              >
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`sent-${item.id}-text`}>
                      {t('fields.sentenceLabel')}
                    </Label>
                    <Input
                      id={`sent-${item.id}-text`}
                      value={item.sentence}
                      onChange={(e) =>
                        updateSentence(idx, { sentence: e.target.value })
                      }
                      placeholder={t('fields.sentencePlaceholder')}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`sent-${item.id}-clue`}>
                      {t('fields.clueLabel')}
                    </Label>
                    <Input
                      id={`sent-${item.id}-clue`}
                      value={item.clue ?? ''}
                      onChange={(e) =>
                        updateSentence(idx, { clue: e.target.value })
                      }
                      placeholder={t('fields.cluePlaceholder')}
                      className="h-11"
                    />
                  </div>
                </div>
              </SortableItemShell>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {content.items.length < 30 && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="w-full border-dashed"
          onClick={() =>
            updateItems([...content.items, createDefaultSentenceItem()])
          }
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addItem')}</span>
        </Button>
      )}
    </div>
  );
}

export interface WordListEditorProps {
  content: WordListContent;
  minItems: number;
  onChange: (next: WordListContent) => void;
}

export function WordListEditor({
  content,
  minItems,
  onChange,
}: WordListEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const effectiveMin = Math.max(1, minItems);

  const updateItems = (nextItems: WordItem[]) => {
    onChange({ ...content, items: nextItems });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = content.items.findIndex((item) => item.id === active.id);
    const newIndex = content.items.findIndex((item) => item.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) {
      updateItems(moveArrayItem(content.items, oldIndex, newIndex));
    }
  };

  const updateWord = (index: number, patch: Partial<WordItem>) => {
    updateItems(
      content.items.map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      )
    );
  };

  return (
    <div className="space-y-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={content.items.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {content.items.map((item, idx) => (
              <SortableItemShell
                key={item.id}
                id={item.id}
                index={idx}
                total={content.items.length}
                minItems={effectiveMin}
                onMoveUp={() =>
                  updateItems(moveArrayItem(content.items, idx, idx - 1))
                }
                onMoveDown={() =>
                  updateItems(moveArrayItem(content.items, idx, idx + 1))
                }
                onDuplicate={() =>
                  updateItems(
                    duplicateArrayItem(content.items, idx, (src) => ({
                      ...src,
                      id: nextEditorId('w'),
                    }))
                  )
                }
                onDelete={() =>
                  updateItems(removeArrayItem(content.items, idx, effectiveMin))
                }
              >
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`word-${item.id}-word`}>
                        {t('fields.wordLabel')}
                      </Label>
                      <Input
                        id={`word-${item.id}-word`}
                        value={item.word}
                        onChange={(e) =>
                          updateWord(idx, { word: e.target.value })
                        }
                        placeholder={t('fields.wordPlaceholder')}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`word-${item.id}-clue`}>
                        {t('fields.clueLabel')}
                      </Label>
                      <Input
                        id={`word-${item.id}-clue`}
                        value={item.clue ?? ''}
                        onChange={(e) =>
                          updateWord(idx, { clue: e.target.value })
                        }
                        placeholder={t('fields.cluePlaceholder')}
                        className="h-11"
                      />
                    </div>
                  </div>
                  <MediaInputControl
                    idPrefix={`word-${item.id}`}
                    imageUrl={item.imageUrl ?? null}
                    allowAudio={false}
                    onChangeImageUrl={(imageUrl) =>
                      updateWord(idx, { imageUrl })
                    }
                  />
                </div>
              </SortableItemShell>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {content.items.length < 50 && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="w-full border-dashed"
          onClick={() => updateItems([...content.items, createDefaultWordItem()])}
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addItem')}</span>
        </Button>
      )}
    </div>
  );
}
