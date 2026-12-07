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
import { Check, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import {
  normalizeWordNfc,
  scrambleAnagramTiles,
  tokenizeAnagramWord,
  type AnagramToken,
} from '@/features/templates/adapters/to-word-list';
import type { WordItem, WordListContent } from '@/features/templates/schemas';
import {
  normalizeComparableAnswer,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { applyQuestionShuffle } from '@/features/templates/settings-engine';
import { playClick, playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens, type VisualStyleTokens } from '../VisualStyleBackdrop';

interface LetterBankTile {
  tileId: string;
  char: string;
}

interface DraggableLetterProps {
  tile: LetterBankTile;
  isSelected: boolean;
  tileClass: string;
  tileHoverClass: string;
  tileSelectedClass: string;
  tileRadiusClass: string;
  onSelect: (tileId: string) => void;
}

function DraggableLetter({
  tile,
  isSelected,
  tileClass,
  tileHoverClass,
  tileSelectedClass,
  tileRadiusClass,
  onSelect,
}: DraggableLetterProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `letter:${tile.tileId}`,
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
      onClick={() => onSelect(tile.tileId)}
      aria-pressed={isSelected}
      data-testid={`anagram-bank-${tile.tileId}`}
      className={cn(
        'flex h-11 min-w-[44px] items-center justify-center px-2.5 text-lg font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
        tileRadiusClass,
        isSelected ? tileSelectedClass : cn(tileClass, tileHoverClass),
        isDragging && 'z-30 opacity-85 shadow-lg'
      )}
    >
      {tile.char}
    </button>
  );
}

interface DroppableLetterSlotProps {
  slotIndex: number;
  placedChar: string | undefined;
  hasSelectedLetter: boolean;
  status: 'idle' | 'correct' | 'wrong';
  slotClass: string;
  slotActiveClass: string;
  tileCorrectClass: string;
  tileWrongClass: string;
  tileRadiusClass: string;
  onClick: (slotIndex: number) => void;
}

function DroppableLetterSlot({
  slotIndex,
  placedChar,
  hasSelectedLetter,
  status,
  slotClass,
  slotActiveClass,
  tileCorrectClass,
  tileWrongClass,
  tileRadiusClass,
  onClick,
}: DroppableLetterSlotProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `aslot:${slotIndex}`,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onClick(slotIndex)}
      data-testid={`anagram-slot-${slotIndex}`}
      aria-label={placedChar ? `Slot ${slotIndex + 1}: ${placedChar}` : `Empty slot ${slotIndex + 1}`}
      className={cn(
        'flex h-11 min-w-[44px] items-center justify-center px-2 text-lg font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
        tileRadiusClass,
        status === 'correct'
          ? tileCorrectClass
          : status === 'wrong'
            ? tileWrongClass
            : isOver || (hasSelectedLetter && !placedChar)
              ? slotActiveClass
              : placedChar
                ? 'border-2 border-[#0284C7] bg-[#E0F2FE] text-[#0C4A6E]'
                : slotClass
      )}
    >
      {placedChar ?? ''}
    </button>
  );
}

interface AnagramItemStageProps {
  item: WordItem;
  itemIndex: number;
  totalItems: number;
  runId: number;
  soundEnabled: boolean;
  tokens: VisualStyleTokens;
  onNavigate: (nextIndex: number) => void;
  onRecordResponse: TemplateGameProps<WordListContent>['onRecordResponse'];
  onAnnounce: (msg: string) => void;
  onFinishGame: () => void;
}

function AnagramItemStage({
  item,
  itemIndex,
  totalItems,
  runId,
  soundEnabled,
  tokens,
  onNavigate,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: AnagramItemStageProps) {
  const t = useTranslations('player');

  const targetTokens = useMemo<AnagramToken[]>(
    () => tokenizeAnagramWord(item.word),
    [item.word]
  );

  const scrambledBank = useMemo<LetterBankTile[]>(() => {
    const scrambled = scrambleAnagramTiles(item.word, runId * 47 + itemIndex + 2);
    return scrambled
      .filter((tok) => tok.kind === 'char')
      .map((tok, idx) => ({
        tileId: `${item.id}-l-${idx}-${tok.originalIndex}`,
        char: tok.value,
      }));
  }, [item.id, item.word, runId, itemIndex]);

  const charSlotIndices = useMemo(
    () =>
      targetTokens
        .map((tok, idx) => (tok.kind === 'char' ? idx : -1))
        .filter((idx) => idx !== -1),
    [targetTokens]
  );

  const [slotToTileId, setSlotToTileId] = useState<Record<number, string>>({});
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const tileById = useMemo(
    () => new Map(scrambledBank.map((tile) => [tile.tileId, tile])),
    [scrambledBank]
  );

  const usedTileIds = useMemo(
    () => new Set(Object.values(slotToTileId)),
    [slotToTileId]
  );

  const availableTiles = useMemo(
    () => scrambledBank.filter((tile) => !usedTileIds.has(tile.tileId)),
    [scrambledBank, usedTileIds]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const placeTileInSlot = useCallback(
    (tileId: string, slotIndex: number) => {
      if (checkedStatus !== 'idle') return;
      const tile = tileById.get(tileId);
      if (!tile) return;

      playClick(soundEnabled);
      setSlotToTileId((prev) => {
        const next: Record<number, string> = {};
        for (const [sIdxStr, tId] of Object.entries(prev)) {
          const sIdx = Number(sIdxStr);
          if (tId !== tileId && sIdx !== slotIndex) {
            next[sIdx] = tId;
          }
        }
        next[slotIndex] = tileId;
        return next;
      });
      setSelectedTileId(null);
      onAnnounce(
        t('announcements.placedItem', {
          item: tile.char,
          target: `#${slotIndex + 1}`,
        })
      );
    },
    [checkedStatus, tileById, soundEnabled, onAnnounce, t]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || !activeId.startsWith('letter:') || !overId.startsWith('aslot:')) {
      return;
    }
    const tileId = activeId.slice(7);
    const slotIndex = Number(overId.slice(6));
    if (!Number.isNaN(slotIndex)) {
      placeTileInSlot(tileId, slotIndex);
    }
  };

  const handleSelectTile = (tileId: string) => {
    if (checkedStatus !== 'idle') return;
    playClick(soundEnabled);
    if (selectedTileId === tileId) {
      setSelectedTileId(null);
      return;
    }
    setSelectedTileId(tileId);
    const tile = tileById.get(tileId);
    if (tile) {
      onAnnounce(t('announcements.selectedItem', { item: tile.char }));
    }
  };

  const handleSlotClick = (slotIndex: number) => {
    if (checkedStatus !== 'idle') return;
    if (selectedTileId) {
      placeTileInSlot(selectedTileId, slotIndex);
      return;
    }
    if (slotToTileId[slotIndex]) {
      playClick(soundEnabled);
      setSlotToTileId((prev) => {
        const next = { ...prev };
        delete next[slotIndex];
        return next;
      });
    }
  };

  const handleClear = () => {
    if (checkedStatus !== 'idle') return;
    playClick(soundEnabled);
    setSlotToTileId({});
    setSelectedTileId(null);
  };

  const filledCount = Object.keys(slotToTileId).length;
  const totalCharSlots = charSlotIndices.length;

  const handleCheck = () => {
    if (checkedStatus !== 'idle') return;

    const reconstructed = targetTokens
      .map((tok, idx) => {
        if (tok.kind === 'space') return ' ';
        const tileId = slotToTileId[idx];
        return tileId ? tileById.get(tileId)?.char ?? '' : '';
      })
      .join('');

    const normalizedActual = normalizeWordNfc(reconstructed);
    const normalizedExpected = normalizeWordNfc(item.word);
    const isCorrect =
      normalizeComparableAnswer(normalizedActual) ===
      normalizeComparableAnswer(normalizedExpected);

    setCheckedStatus(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
    } else {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    }

    const record: ItemResponseRecord = {
      itemId: item.id,
      promptText: item.clue ?? item.word,
      expectedText: normalizedExpected,
      actualText: normalizedActual,
      isCorrect,
      timeMs: 0,
    };
    onRecordResponse(record, isCorrect ? 1 : 0, !isCorrect);

    advanceTimerRef.current = setTimeout(() => {
      if (itemIndex + 1 < totalItems) {
        onNavigate(itemIndex + 1);
      } else {
        onFinishGame();
      }
    }, 550);
  };

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex h-full w-full flex-col justify-between gap-3 overflow-y-auto px-4 py-3 sm:px-8">
        <div className="flex flex-col items-center gap-1 text-center">
          <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
            {t('templates.anagram.hint')}
          </p>
          {item.clue || item.imageUrl ? (
            <div
              className={cn(
                'mt-1 flex items-center gap-3 px-4 py-2',
                tokens.surfaceCardClass,
                tokens.cardRadiusClass
              )}
            >
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.imageUrl}
                  alt={item.clue ?? 'Word clue'}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded object-contain"
                />
              ) : null}
              {item.clue ? (
                <span className="text-sm font-bold sm:text-base">
                  {t('templates.anagram.clue')}: {item.clue}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Target Letter Slots (preserving spaces as fixed separators!) */}
        <div
          className={cn(
            'flex flex-wrap items-center justify-center gap-1.5 p-4',
            tokens.surfaceCardClass,
            tokens.cardRadiusClass
          )}
          aria-label={t('templates.anagram.answerSlots')}
        >
          {targetTokens.map((tok, idx) => {
            if (tok.kind === 'space') {
              return (
                <span
                  key={`sp-${idx}`}
                  data-testid={`anagram-space-${idx}`}
                  aria-label={t('templates.anagram.spaceSeparator')}
                  className="mx-1.5 inline-flex h-11 w-4 items-center justify-center text-slate-400 select-none"
                >
                  •
                </span>
              );
            }
            const tileId = slotToTileId[idx];
            const placedChar = tileId ? tileById.get(tileId)?.char : undefined;
            return (
              <DroppableLetterSlot
                key={`sl-${idx}`}
                slotIndex={idx}
                placedChar={placedChar}
                hasSelectedLetter={selectedTileId !== null}
                status={checkedStatus}
                slotClass={tokens.slotClass}
                slotActiveClass={tokens.slotActiveClass}
                tileCorrectClass={tokens.tileCorrectClass}
                tileWrongClass={tokens.tileWrongClass}
                tileRadiusClass={tokens.tileRadiusClass}
                onClick={handleSlotClick}
              />
            );
          })}
          {checkedStatus === 'correct' && (
            <Check className="ml-2 h-6 w-6 text-[#16A34A]" aria-hidden="true" />
          )}
          {checkedStatus === 'wrong' && (
            <X className="ml-2 h-6 w-6 text-[#DC2626]" aria-hidden="true" />
          )}
        </div>

        {/* Scrambled Letter Bank */}
        <div className="flex flex-col items-center gap-2">
          <span className={cn('text-xs font-bold uppercase tracking-wide', tokens.headingTextClass)}>
            {t('templates.anagram.letterBank')}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {availableTiles.map((tile) => (
              <DraggableLetter
                key={tile.tileId}
                tile={tile}
                isSelected={selectedTileId === tile.tileId}
                tileClass={tokens.tileClass}
                tileHoverClass={tokens.tileHoverClass}
                tileSelectedClass={tokens.tileSelectedClass}
                tileRadiusClass={tokens.tileRadiusClass}
                onSelect={handleSelectTile}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleClear}
            disabled={checkedStatus !== 'idle' || filledCount === 0}
            className={cn(
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-4 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-50',
              tokens.hudButtonClass
            )}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t('templates.anagram.clearSlots')}</span>
          </button>

          <button
            type="button"
            onClick={handleCheck}
            disabled={checkedStatus !== 'idle' || filledCount < totalCharSlots}
            className="inline-flex min-h-[44px] min-w-[160px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-50"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{t('templates.anagram.checkWord')}</span>
          </button>
        </div>
      </div>
    </DndContext>
  );
}

export default function AnagramGame({
  content,
  settings,
  visualStyle,
  soundEnabled,
  runId,
  currentIndex,
  onNavigate,
  onProgressChange,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<WordListContent>) {
  const tokens = getVisualStyleTokens(visualStyle);

  const words = useMemo(
    () => applyQuestionShuffle(content.items, settings, runId),
    [content.items, settings, runId]
  );

  useEffect(() => {
    onProgressChange(currentIndex + 1, words.length, true);
  }, [currentIndex, words.length, onProgressChange]);

  const currentItem = words[currentIndex];
  if (!currentItem) return null;

  return (
    <AnagramItemStage
      key={`${currentItem.id}-${currentIndex}`}
      item={currentItem}
      itemIndex={currentIndex}
      totalItems={words.length}
      runId={runId}
      soundEnabled={soundEnabled}
      tokens={tokens}
      onNavigate={onNavigate}
      onRecordResponse={onRecordResponse}
      onAnnounce={onAnnounce}
      onFinishGame={onFinishGame}
    />
  );
}
