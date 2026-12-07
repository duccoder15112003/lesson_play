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
import { Check, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
  PairItem,
  PairSetContent,
  QuestionItem,
  QuestionOption,
  QuestionSetContent,
} from '@/features/templates/schemas';
import { cn } from '@/lib/utils';
import {
  createDefaultPairItem,
  createDefaultQuestionItem,
  duplicateArrayItem,
  moveArrayItem,
  nextEditorId,
  removeArrayItem,
} from '../editor-helpers';
import { MediaInputControl } from '../MediaInputControl';
import { SortableItemShell } from '../SortableItemShell';

export interface QuestionSetEditorProps {
  content: QuestionSetContent;
  minItems: number;
  onChange: (next: QuestionSetContent) => void;
}

export function QuestionSetEditor({
  content,
  minItems,
  onChange,
}: QuestionSetEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const effectiveMin = Math.max(1, minItems);

  const updateItems = (nextItems: QuestionItem[]) => {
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

  const updateQuestion = (index: number, patch: Partial<QuestionItem>) => {
    const next = content.items.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item
    );
    updateItems(next);
  };

  const updateOption = (
    qIndex: number,
    optIndex: number,
    patch: Partial<QuestionOption>
  ) => {
    const target = content.items[qIndex];
    if (!target) return;
    const nextOptions = target.options.map((opt, idx) =>
      idx === optIndex ? { ...opt, ...patch } : opt
    );
    updateQuestion(qIndex, { options: nextOptions });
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
                      id: nextEditorId('q'),
                      prompt: { ...src.prompt },
                      options: src.options.map((o) => ({
                        ...o,
                        id: nextEditorId('o'),
                      })),
                    }))
                  )
                }
                onDelete={() =>
                  updateItems(removeArrayItem(content.items, idx, effectiveMin))
                }
              >
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`q-${item.id}-prompt`}>
                      {t('fields.questionPrompt')}
                    </Label>
                    <Input
                      id={`q-${item.id}-prompt`}
                      value={item.prompt.text}
                      onChange={(e) =>
                        updateQuestion(idx, {
                          prompt: { ...item.prompt, text: e.target.value },
                        })
                      }
                      placeholder={t('fields.questionPromptPlaceholder')}
                      className="h-11"
                    />
                  </div>

                  <MediaInputControl
                    idPrefix={`q-${item.id}`}
                    imageUrl={item.prompt.imageUrl ?? null}
                    audioUrl={item.prompt.audioUrl ?? null}
                    onChangeImageUrl={(imageUrl) =>
                      updateQuestion(idx, {
                        prompt: { ...item.prompt, imageUrl },
                      })
                    }
                    onChangeAudioUrl={(audioUrl) =>
                      updateQuestion(idx, {
                        prompt: { ...item.prompt, audioUrl },
                      })
                    }
                  />

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                        {t('fields.options')}
                      </span>
                      {item.options.length < 6 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="min-h-[44px]"
                          onClick={() =>
                            updateQuestion(idx, {
                              options: [
                                ...item.options,
                                {
                                  id: nextEditorId('o'),
                                  text: '',
                                  isCorrect: false,
                                },
                              ],
                            })
                          }
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t('addOption')}</span>
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {item.options.map((opt, optIdx) => (
                        <div
                          key={opt.id}
                          className="flex items-center gap-2 rounded-[6px] border border-[var(--color-border-subtle)] p-2"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateOption(idx, optIdx, {
                                isCorrect: !opt.isCorrect,
                              })
                            }
                            aria-pressed={opt.isCorrect}
                            aria-label={t('fields.markCorrect', {
                              index: optIdx + 1,
                            })}
                            className={cn(
                              'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] cursor-pointer',
                              opt.isCorrect
                                ? 'border-[var(--color-feedback-correct)] bg-[var(--color-feedback-correct)] text-white'
                                : 'border-[var(--color-border-control)] bg-[var(--color-surface-card)] text-[var(--color-text-secondary)]'
                            )}
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <Input
                            value={opt.text}
                            onChange={(e) =>
                              updateOption(idx, optIdx, {
                                text: e.target.value,
                              })
                            }
                            placeholder={t('fields.optionPlaceholder', {
                              index: optIdx + 1,
                            })}
                            aria-label={t('fields.optionPlaceholder', {
                              index: optIdx + 1,
                            })}
                            className="h-11 flex-1"
                          />
                          {item.options.length > 2 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-touch"
                              aria-label={`${t('delete')} #${optIdx + 1}`}
                              onClick={() =>
                                updateQuestion(idx, {
                                  options: item.options.filter(
                                    (_, i) => i !== optIdx
                                  ),
                                })
                              }
                            >
                              <Trash2
                                className="h-4 w-4 text-[var(--color-feedback-wrong)]"
                                aria-hidden="true"
                              />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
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
          onClick={() => updateItems([...content.items, createDefaultQuestionItem()])}
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addItem')}</span>
        </Button>
      )}
    </div>
  );
}

export interface PairSetEditorProps {
  content: PairSetContent;
  minItems: number;
  onChange: (next: PairSetContent) => void;
}

export function PairSetEditor({
  content,
  minItems,
  onChange,
}: PairSetEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const effectiveMin = Math.max(1, minItems);

  const updateItems = (nextItems: PairItem[]) => {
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

  const updatePair = (index: number, patch: Partial<PairItem>) => {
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
            {content.items.map((pair, idx) => (
              <SortableItemShell
                key={pair.id}
                id={pair.id}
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
                      id: nextEditorId('p'),
                      left: { ...src.left },
                      right: { ...src.right },
                    }))
                  )
                }
                onDelete={() =>
                  updateItems(removeArrayItem(content.items, idx, effectiveMin))
                }
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`pair-${pair.id}-left`}>
                      {t('fields.leftPrompt')}
                    </Label>
                    <Input
                      id={`pair-${pair.id}-left`}
                      value={pair.left.text}
                      onChange={(e) =>
                        updatePair(idx, {
                          left: { ...pair.left, text: e.target.value },
                        })
                      }
                      placeholder={t('fields.leftPlaceholder')}
                      className="h-11"
                    />
                    <MediaInputControl
                      idPrefix={`pair-${pair.id}-l`}
                      imageUrl={pair.left.imageUrl ?? null}
                      audioUrl={pair.left.audioUrl ?? null}
                      onChangeImageUrl={(imageUrl) =>
                        updatePair(idx, {
                          left: { ...pair.left, imageUrl },
                        })
                      }
                      onChangeAudioUrl={(audioUrl) =>
                        updatePair(idx, {
                          left: { ...pair.left, audioUrl },
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={`pair-${pair.id}-right`}>
                      {t('fields.rightPrompt')}
                    </Label>
                    <Input
                      id={`pair-${pair.id}-right`}
                      value={pair.right.text}
                      onChange={(e) =>
                        updatePair(idx, {
                          right: { ...pair.right, text: e.target.value },
                        })
                      }
                      placeholder={t('fields.rightPlaceholder')}
                      className="h-11"
                    />
                    <MediaInputControl
                      idPrefix={`pair-${pair.id}-r`}
                      imageUrl={pair.right.imageUrl ?? null}
                      audioUrl={pair.right.audioUrl ?? null}
                      onChangeImageUrl={(imageUrl) =>
                        updatePair(idx, {
                          right: { ...pair.right, imageUrl },
                        })
                      }
                      onChangeAudioUrl={(audioUrl) =>
                        updatePair(idx, {
                          right: { ...pair.right, audioUrl },
                        })
                      }
                    />
                  </div>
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
          onClick={() => updateItems([...content.items, createDefaultPairItem()])}
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addItem')}</span>
        </Button>
      )}
    </div>
  );
}
