'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { SentenceItem, SentenceListContent } from '@/features/templates/schemas';
import {
  normalizeComparableAnswer,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { applyQuestionShuffle, shuffleWithSeed } from '@/features/templates/settings-engine';
import { playClick, playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens, type VisualStyleTokens } from '../VisualStyleBackdrop';

interface WordTile {
  id: string;
  word: string;
}

interface SortableWordTileProps {
  tile: WordTile;
  index: number;
  total: number;
  status: 'idle' | 'correct' | 'wrong';
  tileClass: string;
  tileHoverClass: string;
  tileCorrectClass: string;
  tileWrongClass: string;
  tileRadiusClass: string;
  moveLeftLabel: string;
  moveRightLabel: string;
  onMoveLeft: (index: number) => void;
  onMoveRight: (index: number) => void;
}

function SortableWordTile({
  tile,
  index,
  total,
  status,
  tileClass,
  tileHoverClass,
  tileCorrectClass,
  tileWrongClass,
  tileRadiusClass,
  moveLeftLabel,
  moveRightLabel,
  onMoveLeft,
  onMoveRight,
}: SortableWordTileProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tile.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      onMoveLeft(index);
    } else if (event.key === 'ArrowRight' && index < total - 1) {
      event.preventDefault();
      onMoveRight(index);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex min-h-[44px] items-center gap-1 px-1.5 py-1 transition',
        tileRadiusClass,
        status === 'correct'
          ? tileCorrectClass
          : status === 'wrong'
            ? tileWrongClass
            : cn(tileClass, tileHoverClass),
        isDragging && 'z-30 opacity-85 shadow-lg'
      )}
    >
      <button
        type="button"
        onClick={() => onMoveLeft(index)}
        disabled={index === 0 || status !== 'idle'}
        aria-label={`${tile.word} — ${moveLeftLabel}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded text-xs opacity-70 hover:bg-[#E2E8F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-25"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        {...attributes}
        {...listeners}
        data-testid={`unjumble-tile-${index}`}
        className="min-h-[36px] cursor-grab px-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] active:cursor-grabbing sm:text-base"
      >
        {tile.word}
      </button>

      <button
        type="button"
        onClick={() => onMoveRight(index)}
        disabled={index === total - 1 || status !== 'idle'}
        aria-label={`${tile.word} — ${moveRightLabel}`}
        className="inline-flex h-8 w-8 items-center justify-center rounded text-xs opacity-70 hover:bg-[#E2E8F0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-25"
      >
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

function buildShuffledWordTiles(sentence: string, seed: number): WordTile[] {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  const base: WordTile[] = words.map((word, idx) => ({
    id: `w-${idx}`,
    word,
  }));

  if (base.length < 2) return base;
  const shuffled = shuffleWithSeed(base, seed);
  const unchanged = shuffled.every((tok, idx) => tok.word === base[idx]?.word);
  if (unchanged && new Set(words).size >= 2) {
    const first = shuffled[0];
    const swapIdx = shuffled.findIndex((tok) => tok.word !== first?.word);
    if (first && swapIdx > 0) {
      const target = shuffled[swapIdx];
      if (target) {
        shuffled[0] = target;
        shuffled[swapIdx] = first;
      }
    }
  }
  return shuffled;
}

interface UnjumbleItemStageProps {
  item: SentenceItem;
  itemIndex: number;
  totalItems: number;
  runId: number;
  soundEnabled: boolean;
  tokens: VisualStyleTokens;
  onNavigate: (nextIndex: number) => void;
  onRecordResponse: TemplateGameProps<SentenceListContent>['onRecordResponse'];
  onAnnounce: (msg: string) => void;
  onFinishGame: () => void;
}

function UnjumbleItemStage({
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
}: UnjumbleItemStageProps) {
  const t = useTranslations('player');

  const initialTiles = useMemo(
    () => buildShuffledWordTiles(item.sentence, runId * 41 + itemIndex + 3),
    [item.sentence, runId, itemIndex]
  );

  const [tiles, setTiles] = useState<WordTile[]>(initialTiles);
  const [checkedStatus, setCheckedStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    if (checkedStatus !== 'idle') return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = tiles.findIndex((tile) => tile.id === active.id);
    const newIndex = tiles.findIndex((tile) => tile.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      playClick(soundEnabled);
      setTiles((prev) => arrayMove(prev, oldIndex, newIndex));
    }
  };

  const handleMove = (fromIndex: number, toIndex: number) => {
    if (checkedStatus !== 'idle') return;
    if (toIndex < 0 || toIndex >= tiles.length) return;
    playClick(soundEnabled);
    setTiles((prev) => arrayMove(prev, fromIndex, toIndex));
  };

  const handleReset = () => {
    if (checkedStatus !== 'idle') return;
    playClick(soundEnabled);
    setTiles(initialTiles);
  };

  const handleCheck = () => {
    if (checkedStatus !== 'idle') return;
    const assembled = tiles.map((tile) => tile.word).join(' ');
    const isCorrect =
      normalizeComparableAnswer(assembled) ===
      normalizeComparableAnswer(item.sentence);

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
      promptText: item.clue ?? item.sentence,
      expectedText: item.sentence,
      actualText: assembled,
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
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full w-full flex-col justify-between gap-3 overflow-y-auto px-4 py-3 sm:px-8">
        <div className="flex flex-col gap-1 text-center">
          <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
            {t('templates.unjumble.hint')}
          </p>
          {item.clue ? (
            <p className={cn('text-sm font-bold', tokens.headingTextClass)}>
              {item.clue}
            </p>
          ) : null}
        </div>

        {/* Sortable Word Tiles */}
        <div
          className={cn(
            'flex min-h-[140px] flex-1 flex-wrap content-center items-center justify-center gap-2.5 p-4',
            tokens.surfaceCardClass,
            tokens.cardRadiusClass
          )}
        >
          <SortableContext
            items={tiles.map((tile) => tile.id)}
            strategy={horizontalListSortingStrategy}
          >
            {tiles.map((tile, idx) => (
              <SortableWordTile
                key={tile.id}
                tile={tile}
                index={idx}
                total={tiles.length}
                status={checkedStatus}
                tileClass={tokens.tileClass}
                tileHoverClass={tokens.tileHoverClass}
                tileCorrectClass={tokens.tileCorrectClass}
                tileWrongClass={tokens.tileWrongClass}
                tileRadiusClass={tokens.tileRadiusClass}
                moveLeftLabel={t('templates.unjumble.moveLeft')}
                moveRightLabel={t('templates.unjumble.moveRight')}
                onMoveLeft={(i) => handleMove(i, i - 1)}
                onMoveRight={(i) => handleMove(i, i + 1)}
              />
            ))}
          </SortableContext>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            disabled={checkedStatus !== 'idle'}
            className={cn(
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-4 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-50',
              tokens.hudButtonClass
            )}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t('templates.unjumble.resetSentence')}</span>
          </button>

          <button
            type="button"
            onClick={handleCheck}
            disabled={checkedStatus !== 'idle'}
            className="inline-flex min-h-[44px] min-w-[160px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-50"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{t('templates.unjumble.checkOrder')}</span>
          </button>
        </div>
      </div>
    </DndContext>
  );
}

export default function UnjumbleGame({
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
}: TemplateGameProps<SentenceListContent>) {
  const tokens = getVisualStyleTokens(visualStyle);

  const sentences = useMemo(
    () => applyQuestionShuffle(content.items, settings, runId),
    [content.items, settings, runId]
  );

  useEffect(() => {
    onProgressChange(currentIndex + 1, sentences.length, true);
  }, [currentIndex, sentences.length, onProgressChange]);

  const currentItem = sentences[currentIndex];
  if (!currentItem) return null;

  return (
    <UnjumbleItemStage
      key={`${currentItem.id}-${currentIndex}`}
      item={currentItem}
      itemIndex={currentIndex}
      totalItems={sentences.length}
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
