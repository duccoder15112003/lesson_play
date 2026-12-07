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
import type { PairItem, PairSetContent } from '@/features/templates/schemas';
import {
  normalizeComparableAnswer,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { applyOptionShuffle, applyQuestionShuffle } from '@/features/templates/settings-engine';
import { playClick, playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

interface DraggableKeywordProps {
  pair: PairItem;
  isSelected: boolean;
  soundEnabled: boolean;
  tileClass: string;
  tileHoverClass: string;
  tileSelectedClass: string;
  tileRadiusClass: string;
  onSelect: (pairId: string) => void;
}

function DraggableKeyword({
  pair,
  isSelected,
  soundEnabled,
  tileClass,
  tileHoverClass,
  tileSelectedClass,
  tileRadiusClass,
  onSelect,
}: DraggableKeywordProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `kw:${pair.id}`,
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
      onClick={() => onSelect(pair.id)}
      aria-pressed={isSelected}
      data-testid={`matchup-keyword-${pair.id}`}
      className={cn(
        'flex min-h-[44px] min-w-[44px] items-center justify-between gap-2 px-3 py-2 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
        tileRadiusClass,
        isSelected ? tileSelectedClass : cn(tileClass, tileHoverClass),
        isDragging && 'z-30 opacity-85 shadow-lg'
      )}
    >
      <GripVertical className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
      <MediaPromptDisplay
        prompt={pair.right}
        soundEnabled={soundEnabled}
        compact
        className="flex-1"
      />
    </button>
  );
}

interface DroppableDefinitionSlotProps {
  targetPair: PairItem;
  assignedPair: PairItem | undefined;
  hasSelectedKeyword: boolean;
  checkedState: 'idle' | 'correct' | 'wrong';
  soundEnabled: boolean;
  surfaceCardClass: string;
  slotClass: string;
  slotActiveClass: string;
  tileCorrectClass: string;
  tileWrongClass: string;
  tileRadiusClass: string;
  dropPlaceholder: string;
  onSlotClick: (targetPairId: string) => void;
}

function DroppableDefinitionSlot({
  targetPair,
  assignedPair,
  hasSelectedKeyword,
  checkedState,
  soundEnabled,
  surfaceCardClass,
  slotClass,
  slotActiveClass,
  tileCorrectClass,
  tileWrongClass,
  tileRadiusClass,
  dropPlaceholder,
  onSlotClick,
}: DroppableDefinitionSlotProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `slot:${targetPair.id}`,
  });

  return (
    <div
      className={cn(
        'flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center sm:justify-between',
        tileRadiusClass,
        surfaceCardClass
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <MediaPromptDisplay
          prompt={targetPair.left}
          soundEnabled={soundEnabled}
          compact
          className="items-start text-left"
        />
      </div>

      <button
        ref={setNodeRef}
        type="button"
        onClick={() => onSlotClick(targetPair.id)}
        data-testid={`matchup-slot-${targetPair.id}`}
        aria-label={
          assignedPair
            ? `${targetPair.left.text}: ${assignedPair.right.text}`
            : `${targetPair.left.text}: ${dropPlaceholder}`
        }
        className={cn(
          'flex min-h-[44px] min-w-[140px] items-center justify-between gap-2 px-3 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] sm:max-w-[220px] sm:flex-1',
          tileRadiusClass,
          checkedState === 'correct'
            ? tileCorrectClass
            : checkedState === 'wrong'
              ? tileWrongClass
              : isOver || (hasSelectedKeyword && !assignedPair)
                ? slotActiveClass
                : assignedPair
                  ? 'border-2 border-[#0284C7] bg-[#F0F9FF] text-[#0C4A6E]'
                  : slotClass
        )}
      >
        {assignedPair ? (
          <span className="truncate">{assignedPair.right.text}</span>
        ) : (
          <span className="truncate text-xs opacity-80">{dropPlaceholder}</span>
        )}
        {checkedState === 'correct' && (
          <Check className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
        )}
        {checkedState === 'wrong' && (
          <X className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export default function MatchUpGame({
  content,
  settings,
  visualStyle,
  soundEnabled,
  runId,
  onProgressChange,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<PairSetContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const pairs = useMemo(
    () => applyQuestionShuffle(content.items, settings, runId),
    [content.items, settings, runId]
  );

  const shuffledKeywords = useMemo(
    () =>
      applyOptionShuffle(
        pairs,
        { shuffleOptions: true },
        runId * 31 + 7
      ),
    [pairs, runId]
  );

  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [selectedKeywordId, setSelectedKeywordId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
    };
  }, []);

  const assignedCount = Object.keys(assignments).length;

  useEffect(() => {
    onProgressChange(assignedCount, pairs.length, false);
  }, [assignedCount, pairs.length, onProgressChange]);

  const pairById = useMemo(
    () => new Map(pairs.map((p) => [p.id, p])),
    [pairs]
  );

  const usedKeywordIds = useMemo(
    () => new Set(Object.values(assignments)),
    [assignments]
  );

  const availableKeywords = useMemo(
    () => shuffledKeywords.filter((p) => !usedKeywordIds.has(p.id)),
    [shuffledKeywords, usedKeywordIds]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const placeKeywordInSlot = useCallback(
    (keywordPairId: string, targetSlotId: string) => {
      if (submitted) return;
      const kwPair = pairById.get(keywordPairId);
      const targetPair = pairById.get(targetSlotId);
      if (!kwPair || !targetPair) return;

      playClick(soundEnabled);
      setAssignments((prev) => {
        const next: Record<string, string> = {};
        for (const [slotId, kwId] of Object.entries(prev)) {
          if (kwId !== keywordPairId && slotId !== targetSlotId) {
            next[slotId] = kwId;
          }
        }
        next[targetSlotId] = keywordPairId;
        return next;
      });
      setSelectedKeywordId(null);
      onAnnounce(
        t('announcements.placedItem', {
          item: kwPair.right.text,
          target: targetPair.left.text,
        })
      );
    },
    [submitted, pairById, soundEnabled, onAnnounce, t]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || !activeId.startsWith('kw:') || !overId.startsWith('slot:')) {
      return;
    }
    const keywordPairId = activeId.slice(3);
    const targetSlotId = overId.slice(5);
    placeKeywordInSlot(keywordPairId, targetSlotId);
  };

  const handleSelectKeyword = (pairId: string) => {
    if (submitted) return;
    playClick(soundEnabled);
    if (selectedKeywordId === pairId) {
      setSelectedKeywordId(null);
      return;
    }
    setSelectedKeywordId(pairId);
    const pair = pairById.get(pairId);
    if (pair) {
      onAnnounce(t('announcements.selectedItem', { item: pair.right.text }));
    }
  };

  const handleSlotClick = (targetSlotId: string) => {
    if (submitted) return;
    if (selectedKeywordId) {
      placeKeywordInSlot(selectedKeywordId, targetSlotId);
      return;
    }
    if (assignments[targetSlotId]) {
      playClick(soundEnabled);
      setAssignments((prev) => {
        const next = { ...prev };
        delete next[targetSlotId];
        return next;
      });
    }
  };

  const handleSubmit = () => {
    if (submitted) return;
    setSubmitted(true);

    let anyCorrect = false;
    let anyWrong = false;
    const responses: ItemResponseRecord[] = pairs.map((targetPair) => {
      const assignedKwId = assignments[targetPair.id];
      const assignedKw = assignedKwId ? pairById.get(assignedKwId) : undefined;
      const actualText = assignedKw?.right.text ?? '';
      const isCorrect =
        assignedKw !== undefined &&
        (assignedKw.id === targetPair.id ||
          normalizeComparableAnswer(actualText) ===
            normalizeComparableAnswer(targetPair.right.text));

      if (isCorrect) anyCorrect = true;
      else anyWrong = true;

      const record: ItemResponseRecord = {
        itemId: targetPair.id,
        promptText: targetPair.left.text,
        expectedText: targetPair.right.text,
        actualText,
        isCorrect,
        timeMs: 0,
      };
      onRecordResponse(record, isCorrect ? 1 : 0, !isCorrect);
      return record;
    });

    if (anyWrong) {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    } else if (anyCorrect) {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
    }

    finishTimerRef.current = setTimeout(() => {
      onFinishGame(responses);
    }, 350);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex h-full w-full flex-col gap-3 overflow-y-auto px-3 py-2 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
            {t('templates.matchUp.hint')}
          </p>
          <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', tokens.hudPillClass)}>
            {t('templates.matchUp.matchedCount', {
              done: assignedCount,
              total: pairs.length,
            })}
          </span>
        </div>

        <div className="grid flex-1 gap-3 md:grid-cols-[1fr_1.4fr]">
          {/* Keywords bank */}
          <div className="flex flex-col gap-2">
            <h3 className={cn('text-xs font-bold uppercase tracking-wide', tokens.headingTextClass)}>
              {t('templates.matchUp.keywords')}
            </h3>
            <div className="flex flex-wrap gap-2 md:flex-col">
              {availableKeywords.map((pair) => (
                <DraggableKeyword
                  key={pair.id}
                  pair={pair}
                  isSelected={selectedKeywordId === pair.id}
                  soundEnabled={soundEnabled}
                  tileClass={tokens.tileClass}
                  tileHoverClass={tokens.tileHoverClass}
                  tileSelectedClass={tokens.tileSelectedClass}
                  tileRadiusClass={tokens.tileRadiusClass}
                  onSelect={handleSelectKeyword}
                />
              ))}
            </div>
          </div>

          {/* Definition target slots */}
          <div className="flex flex-col gap-2">
            <h3 className={cn('text-xs font-bold uppercase tracking-wide', tokens.headingTextClass)}>
              {t('templates.matchUp.definitions')}
            </h3>
            <div className="flex flex-col gap-2">
              {pairs.map((targetPair) => {
                const assignedKwId = assignments[targetPair.id];
                const assignedPair = assignedKwId ? pairById.get(assignedKwId) : undefined;
                const isCorrectMatch =
                  submitted &&
                  assignedPair !== undefined &&
                  (assignedPair.id === targetPair.id ||
                    normalizeComparableAnswer(assignedPair.right.text) ===
                      normalizeComparableAnswer(targetPair.right.text));

                const checkedState: 'idle' | 'correct' | 'wrong' = !submitted
                  ? 'idle'
                  : isCorrectMatch
                    ? 'correct'
                    : 'wrong';

                return (
                  <DroppableDefinitionSlot
                    key={targetPair.id}
                    targetPair={targetPair}
                    assignedPair={assignedPair}
                    hasSelectedKeyword={selectedKeywordId !== null}
                    checkedState={checkedState}
                    soundEnabled={soundEnabled}
                    surfaceCardClass={tokens.surfaceCardClass}
                    slotClass={tokens.slotClass}
                    slotActiveClass={tokens.slotActiveClass}
                    tileCorrectClass={tokens.tileCorrectClass}
                    tileWrongClass={tokens.tileWrongClass}
                    tileRadiusClass={tokens.tileRadiusClass}
                    dropPlaceholder={t('templates.matchUp.dropHere')}
                    onSlotClick={handleSlotClick}
                  />
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitted || assignedCount === 0}
            className="min-h-[44px] min-w-[140px] rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('templates.matchUp.submitAnswers')}
          </button>
        </div>
      </div>
    </DndContext>
  );
}
