'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Check, GripVertical, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { GroupSetContent, MediaPrompt } from '@/features/templates/schemas';
import type { ItemResponseRecord } from '@/features/templates/scoring';
import { shuffleWithSeed } from '@/features/templates/settings-engine';
import { playClick, playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

interface SortableGroupItem {
  id: string;
  prompt: MediaPrompt;
  correctGroupId: string;
  correctGroupName: string;
}

interface DraggableSortChipProps {
  item: SortableGroupItem;
  isSelected: boolean;
  soundEnabled: boolean;
  tileClass: string;
  tileHoverClass: string;
  tileSelectedClass: string;
  tileRadiusClass: string;
  onSelect: (itemId: string) => void;
}

function DraggableSortChip({
  item,
  isSelected,
  soundEnabled,
  tileClass,
  tileHoverClass,
  tileSelectedClass,
  tileRadiusClass,
  onSelect,
}: DraggableSortChipProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `item:${item.id}`,
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <button
      ref={setNodeRef}
      type="button"
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => onSelect(item.id)}
      aria-pressed={isSelected}
      data-testid={`groupsort-item-${item.id}`}
      className={cn(
        'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 px-3 py-1.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
        tileRadiusClass,
        isSelected ? tileSelectedClass : cn(tileClass, tileHoverClass),
        isDragging && 'z-30 opacity-85 shadow-lg'
      )}
    >
      <GripVertical className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
      <MediaPromptDisplay prompt={item.prompt} soundEnabled={soundEnabled} compact />
    </button>
  );
}

interface DroppableGroupBucketProps {
  groupId: string;
  groupName: string;
  items: readonly SortableGroupItem[];
  hasSelectedItem: boolean;
  submitted: boolean;
  surfaceCardClass: string;
  slotActiveClass: string;
  tileCorrectClass: string;
  tileWrongClass: string;
  cardRadiusClass: string;
  tileRadiusClass: string;
  onBucketClick: (groupId: string) => void;
  onReturnItem: (itemId: string) => void;
}

function DroppableGroupBucket({
  groupId,
  groupName,
  items,
  hasSelectedItem,
  submitted,
  surfaceCardClass,
  slotActiveClass,
  tileCorrectClass,
  tileWrongClass,
  cardRadiusClass,
  tileRadiusClass,
  onBucketClick,
  onReturnItem,
}: DroppableGroupBucketProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `group:${groupId}`,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[120px] flex-col gap-2 p-3 transition',
        cardRadiusClass,
        isOver || hasSelectedItem ? slotActiveClass : surfaceCardClass
      )}
    >
      <button
        type="button"
        onClick={() => onBucketClick(groupId)}
        data-testid={`groupsort-bucket-${groupId}`}
        className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] border-b border-[#E2E8F0] px-2 py-1 text-left text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
      >
        <span>{groupName}</span>
        <span className="rounded-full bg-[#E0F2FE] px-2 py-0.5 text-xs font-bold text-[#0369A1]">
          {items.length}
        </span>
      </button>

      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => {
          const isCorrect = item.correctGroupId === groupId;
          return (
            <button
              key={item.id}
              type="button"
              disabled={submitted}
              onClick={() => onReturnItem(item.id)}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1.5 px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                tileRadiusClass,
                submitted
                  ? isCorrect
                    ? tileCorrectClass
                    : tileWrongClass
                  : 'border border-[#CBD5E1] bg-white text-[#0F172A] hover:bg-[#F8FAFC]'
              )}
            >
              <span>{item.prompt.text}</span>
              {submitted &&
                (isCorrect ? (
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                ) : (
                  <X className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function GroupSortGame({
  content,
  visualStyle,
  soundEnabled,
  runId,
  onProgressChange,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<GroupSetContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const allItems = useMemo<SortableGroupItem[]>(() => {
    const flat: SortableGroupItem[] = [];
    content.groups.forEach((group) => {
      group.items.forEach((prompt, idx) => {
        flat.push({
          id: `${group.id}:${idx}`,
          prompt,
          correctGroupId: group.id,
          correctGroupName: group.name,
        });
      });
    });
    return shuffleWithSeed(flat, runId * 23 + 3);
  }, [content.groups, runId]);

  const [itemToGroup, setItemToGroup] = useState<Record<string, string>>({});
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  const sortedCount = Object.keys(itemToGroup).length;

  useEffect(() => {
    onProgressChange(sortedCount, allItems.length, false);
  }, [sortedCount, allItems.length, onProgressChange]);

  const itemById = useMemo(
    () => new Map(allItems.map((item) => [item.id, item])),
    [allItems]
  );

  const groupById = useMemo(
    () => new Map(content.groups.map((g) => [g.id, g])),
    [content.groups]
  );

  const unsortedItems = useMemo(
    () => allItems.filter((item) => itemToGroup[item.id] === undefined),
    [allItems, itemToGroup]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const assignToGroup = useCallback(
    (itemId: string, groupId: string) => {
      if (submitted) return;
      const item = itemById.get(itemId);
      const group = groupById.get(groupId);
      if (!item || !group) return;

      playClick(soundEnabled);
      setItemToGroup((prev) => ({ ...prev, [itemId]: groupId }));
      setSelectedItemId(null);
      onAnnounce(
        t('announcements.placedItem', {
          item: item.prompt.text,
          target: group.name,
        })
      );
    },
    [submitted, itemById, groupById, soundEnabled, onAnnounce, t]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || !activeId.startsWith('item:') || !overId.startsWith('group:')) {
      return;
    }
    assignToGroup(activeId.slice(5), overId.slice(6));
  };

  const handleSelectItem = (itemId: string) => {
    if (submitted) return;
    playClick(soundEnabled);
    if (selectedItemId === itemId) {
      setSelectedItemId(null);
      return;
    }
    setSelectedItemId(itemId);
    const item = itemById.get(itemId);
    if (item) {
      onAnnounce(t('announcements.selectedItem', { item: item.prompt.text }));
    }
  };

  const handleBucketClick = (groupId: string) => {
    if (!selectedItemId || submitted) return;
    assignToGroup(selectedItemId, groupId);
  };

  const handleReturnItem = (itemId: string) => {
    if (submitted) return;
    playClick(soundEnabled);
    setItemToGroup((prev) => {
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
  };

  const handleSubmit = () => {
    if (submitted) return;
    setSubmitted(true);

    let anyWrong = false;
    const responses: ItemResponseRecord[] = allItems.map((item) => {
      const chosenGroupId = itemToGroup[item.id];
      const chosenGroup = chosenGroupId ? groupById.get(chosenGroupId) : undefined;
      const isCorrect = chosenGroupId === item.correctGroupId;
      if (!isCorrect) anyWrong = true;

      const record: ItemResponseRecord = {
        itemId: item.id,
        promptText: item.prompt.text,
        expectedText: item.correctGroupName,
        actualText: chosenGroup?.name ?? '',
        isCorrect,
        timeMs: 0,
      };
      onRecordResponse(record, isCorrect ? 1 : 0, !isCorrect);
      return record;
    });

    if (anyWrong) {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    } else {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
    }

    finishTimerRef.current = setTimeout(() => {
      onFinishGame(responses);
    }, 350);
  };

  const gridColsClass =
    content.groups.length <= 2
      ? 'sm:grid-cols-2'
      : content.groups.length === 3
        ? 'sm:grid-cols-3'
        : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex h-full w-full flex-col gap-3 overflow-y-auto px-3 py-2 sm:px-5">
        <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
          {t('templates.groupSort.hint')}
        </p>

        {/* Unsorted Pool */}
        <div
          className={cn(
            'flex min-h-[64px] flex-wrap items-center gap-2 p-2.5',
            tokens.surfaceCardClass,
            tokens.cardRadiusClass
          )}
        >
          {unsortedItems.length > 0 ? (
            unsortedItems.map((item) => (
              <DraggableSortChip
                key={item.id}
                item={item}
                isSelected={selectedItemId === item.id}
                soundEnabled={soundEnabled}
                tileClass={tokens.tileClass}
                tileHoverClass={tokens.tileHoverClass}
                tileSelectedClass={tokens.tileSelectedClass}
                tileRadiusClass={tokens.tileRadiusClass}
                onSelect={handleSelectItem}
              />
            ))
          ) : (
            <span className="text-xs font-semibold text-[#16A34A]">
              {t('templates.groupSort.emptyUnsorted')}
            </span>
          )}
        </div>

        {/* Group Buckets */}
        <div className={cn('grid flex-1 gap-2.5', gridColsClass)}>
          {content.groups.map((group) => {
            const groupItems = allItems.filter(
              (item) => itemToGroup[item.id] === group.id
            );
            return (
              <DroppableGroupBucket
                key={group.id}
                groupId={group.id}
                groupName={group.name}
                items={groupItems}
                hasSelectedItem={selectedItemId !== null}
                submitted={submitted}
                surfaceCardClass={tokens.surfaceCardClass}
                slotActiveClass={tokens.slotActiveClass}
                tileCorrectClass={tokens.tileCorrectClass}
                tileWrongClass={tokens.tileWrongClass}
                cardRadiusClass={tokens.cardRadiusClass}
                tileRadiusClass={tokens.tileRadiusClass}
                onBucketClick={handleBucketClick}
                onReturnItem={handleReturnItem}
              />
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitted || sortedCount === 0}
            className="min-h-[44px] min-w-[140px] rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('templates.groupSort.submitSort')}
          </button>
        </div>
      </div>
    </DndContext>
  );
}
