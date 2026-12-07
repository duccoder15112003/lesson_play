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
import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type {
  GroupCategory,
  GroupSetContent,
  ItemListContent,
  ListItem,
  MediaPrompt,
} from '@/features/templates/schemas';
import {
  createDefaultGroupCategory,
  createDefaultListItem,
  duplicateArrayItem,
  moveArrayItem,
  nextEditorId,
  removeArrayItem,
} from '../editor-helpers';
import { MediaInputControl } from '../MediaInputControl';
import { SortableItemShell } from '../SortableItemShell';

export interface GroupSetEditorProps {
  content: GroupSetContent;
  onChange: (next: GroupSetContent) => void;
}

export function GroupSetEditor({ content, onChange }: GroupSetEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const updateGroups = (nextGroups: GroupCategory[]) => {
    onChange({ ...content, groups: nextGroups });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = content.groups.findIndex((g) => g.id === active.id);
    const newIndex = content.groups.findIndex((g) => g.id === over.id);
    if (oldIndex >= 0 && newIndex >= 0) {
      updateGroups(moveArrayItem(content.groups, oldIndex, newIndex));
    }
  };

  const updateGroup = (index: number, patch: Partial<GroupCategory>) => {
    updateGroups(
      content.groups.map((group, idx) =>
        idx === index ? { ...group, ...patch } : group
      )
    );
  };

  const updateGroupItem = (
    groupIndex: number,
    itemIndex: number,
    patch: Partial<MediaPrompt>
  ) => {
    const group = content.groups[groupIndex];
    if (!group) return;
    const nextItems = group.items.map((item, idx) =>
      idx === itemIndex ? { ...item, ...patch } : item
    );
    updateGroup(groupIndex, { items: nextItems });
  };

  return (
    <div className="space-y-4">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={content.groups.map((g) => g.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {content.groups.map((group, gIdx) => (
              <SortableItemShell
                key={group.id}
                id={group.id}
                index={gIdx}
                total={content.groups.length}
                minItems={2}
                onMoveUp={() =>
                  updateGroups(moveArrayItem(content.groups, gIdx, gIdx - 1))
                }
                onMoveDown={() =>
                  updateGroups(moveArrayItem(content.groups, gIdx, gIdx + 1))
                }
                onDuplicate={() =>
                  updateGroups(
                    duplicateArrayItem(content.groups, gIdx, (src) => ({
                      ...src,
                      id: nextEditorId('g'),
                      items: src.items.map((i) => ({ ...i })),
                    }))
                  )
                }
                onDelete={() =>
                  updateGroups(removeArrayItem(content.groups, gIdx, 2))
                }
              >
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`group-${group.id}-name`}>
                      {t('fields.groupName')}
                    </Label>
                    <Input
                      id={`group-${group.id}-name`}
                      value={group.name}
                      onChange={(e) =>
                        updateGroup(gIdx, { name: e.target.value })
                      }
                      placeholder={t('fields.groupNamePlaceholder')}
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    {group.items.map((item, iIdx) => (
                      <div
                        key={`${group.id}-item-${iIdx}`}
                        className="space-y-2 rounded-[6px] border border-[var(--color-border-subtle)] p-2.5"
                      >
                        <div className="flex items-center gap-2">
                          <Input
                            value={item.text}
                            onChange={(e) =>
                              updateGroupItem(gIdx, iIdx, {
                                text: e.target.value,
                              })
                            }
                            placeholder={t('fields.groupItemPlaceholder')}
                            aria-label={`${t('fields.groupItemPlaceholder')} ${iIdx + 1}`}
                            className="h-11 flex-1"
                          />
                          {group.items.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-touch"
                              aria-label={`${t('delete')} #${iIdx + 1}`}
                              onClick={() =>
                                updateGroup(gIdx, {
                                  items: group.items.filter(
                                    (_, idx) => idx !== iIdx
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
                        <MediaInputControl
                          idPrefix={`group-${group.id}-${iIdx}`}
                          imageUrl={item.imageUrl ?? null}
                          audioUrl={item.audioUrl ?? null}
                          onChangeImageUrl={(imageUrl) =>
                            updateGroupItem(gIdx, iIdx, { imageUrl })
                          }
                          onChangeAudioUrl={(audioUrl) =>
                            updateGroupItem(gIdx, iIdx, { audioUrl })
                          }
                        />
                      </div>
                    ))}
                  </div>

                  {group.items.length < 30 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[44px]"
                      onClick={() =>
                        updateGroup(gIdx, {
                          items: [...group.items, { text: '' }],
                        })
                      }
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t('addGroupItem')}</span>
                    </Button>
                  )}
                </div>
              </SortableItemShell>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {content.groups.length < 8 && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="w-full border-dashed"
          onClick={() =>
            updateGroups([...content.groups, createDefaultGroupCategory()])
          }
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addGroup')}</span>
        </Button>
      )}
    </div>
  );
}

export interface ItemListEditorProps {
  content: ItemListContent;
  minItems: number;
  onChange: (next: ItemListContent) => void;
}

export function ItemListEditor({
  content,
  minItems,
  onChange,
}: ItemListEditorProps) {
  const t = useTranslations('editor.editor');
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const effectiveMin = Math.max(1, minItems);

  const updateItems = (nextItems: ListItem[]) => {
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

  const updateItem = (index: number, patch: Partial<ListItem>) => {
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
                      id: nextEditorId('i'),
                      prompt: { ...src.prompt },
                    }))
                  )
                }
                onDelete={() =>
                  updateItems(removeArrayItem(content.items, idx, effectiveMin))
                }
              >
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor={`item-${item.id}-prompt`}>
                      {t('fields.itemPrompt')}
                    </Label>
                    <Input
                      id={`item-${item.id}-prompt`}
                      value={item.prompt.text}
                      onChange={(e) =>
                        updateItem(idx, {
                          prompt: { ...item.prompt, text: e.target.value },
                        })
                      }
                      placeholder={t('fields.itemPromptPlaceholder')}
                      className="h-11"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor={`item-${item.id}-detail`}>
                      {t('fields.itemDetail')}
                    </Label>
                    <Input
                      id={`item-${item.id}-detail`}
                      value={item.detail ?? ''}
                      onChange={(e) =>
                        updateItem(idx, { detail: e.target.value })
                      }
                      placeholder={t('fields.itemDetailPlaceholder')}
                      className="h-11"
                    />
                  </div>
                  <MediaInputControl
                    idPrefix={`item-${item.id}`}
                    imageUrl={item.prompt.imageUrl ?? null}
                    audioUrl={item.prompt.audioUrl ?? null}
                    onChangeImageUrl={(imageUrl) =>
                      updateItem(idx, {
                        prompt: { ...item.prompt, imageUrl },
                      })
                    }
                    onChangeAudioUrl={(audioUrl) =>
                      updateItem(idx, {
                        prompt: { ...item.prompt, audioUrl },
                      })
                    }
                  />
                </div>
              </SortableItemShell>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {content.items.length < 60 && (
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="w-full border-dashed"
          onClick={() => updateItems([...content.items, createDefaultListItem()])}
          data-testid="editor-add-item-btn"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t('addItem')}</span>
        </Button>
      )}
    </div>
  );
}
