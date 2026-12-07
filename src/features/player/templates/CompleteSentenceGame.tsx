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
import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { extractClozeSegments } from '@/features/templates/adapters/to-cloze-text';
import type { ClozeSentence, ClozeTextContent } from '@/features/templates/schemas';
import {
  normalizeComparableAnswer,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { applyQuestionShuffle, shuffleWithSeed } from '@/features/templates/settings-engine';
import { playClick, playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens, type VisualStyleTokens } from '../VisualStyleBackdrop';

interface BankWordToken {
  id: string;
  word: string;
}

interface DraggableWordChipProps {
  token: BankWordToken;
  isSelected: boolean;
  tileClass: string;
  tileHoverClass: string;
  tileSelectedClass: string;
  tileRadiusClass: string;
  onSelect: (tokenId: string) => void;
}

function DraggableWordChip({
  token,
  isSelected,
  tileClass,
  tileHoverClass,
  tileSelectedClass,
  tileRadiusClass,
  onSelect,
}: DraggableWordChipProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `bank:${token.id}`,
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
      onClick={() => onSelect(token.id)}
      aria-pressed={isSelected}
      data-testid={`cloze-chip-${token.id}`}
      className={cn(
        'min-h-[44px] min-w-[44px] px-3.5 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
        tileRadiusClass,
        isSelected ? tileSelectedClass : cn(tileClass, tileHoverClass),
        isDragging && 'z-30 opacity-85 shadow-lg'
      )}
    >
      {token.word}
    </button>
  );
}

interface DroppableBlankSlotProps {
  blankIndex: number;
  filledWord: string | undefined;
  hasSelectedToken: boolean;
  status: 'idle' | 'correct' | 'wrong';
  slotClass: string;
  slotActiveClass: string;
  tileCorrectClass: string;
  tileWrongClass: string;
  tileRadiusClass: string;
  blankLabel: string;
  onClick: (blankIndex: number) => void;
}

function DroppableBlankSlot({
  blankIndex,
  filledWord,
  hasSelectedToken,
  status,
  slotClass,
  slotActiveClass,
  tileCorrectClass,
  tileWrongClass,
  tileRadiusClass,
  blankLabel,
  onClick,
}: DroppableBlankSlotProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: `blank:${blankIndex}`,
  });

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onClick(blankIndex)}
      data-testid={`cloze-blank-${blankIndex}`}
      aria-label={filledWord ? `${blankLabel}: ${filledWord}` : blankLabel}
      className={cn(
        'mx-1 inline-flex min-h-[44px] min-w-[96px] items-center justify-center gap-1 px-3 py-1 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
        tileRadiusClass,
        status === 'correct'
          ? tileCorrectClass
          : status === 'wrong'
            ? tileWrongClass
            : isOver || (hasSelectedToken && !filledWord)
              ? slotActiveClass
              : filledWord
                ? 'border-2 border-[#0284C7] bg-[#E0F2FE] text-[#0C4A6E]'
                : slotClass
      )}
    >
      <span>{filledWord ?? '______'}</span>
      {status === 'correct' && <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />}
      {status === 'wrong' && <X className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />}
    </button>
  );
}

interface ClozeItemStageProps {
  item: ClozeSentence;
  itemIndex: number;
  totalItems: number;
  runId: number;
  soundEnabled: boolean;
  tokens: VisualStyleTokens;
  onNavigate: (nextIndex: number) => void;
  onRecordResponse: TemplateGameProps<ClozeTextContent>['onRecordResponse'];
  onAnnounce: (msg: string) => void;
  onFinishGame: () => void;
}

function ClozeItemStage({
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
}: ClozeItemStageProps) {
  const t = useTranslations('player');
  const segments = useMemo(() => extractClozeSegments(item.template), [item.template]);

  const wordBank = useMemo<BankWordToken[]>(() => {
    const combined = [...segments.answers, ...item.distractors].map((word, idx) => ({
      id: `${item.id}-w-${idx}`,
      word,
    }));
    return shuffleWithSeed(combined, runId * 19 + itemIndex + 5);
  }, [segments.answers, item.distractors, item.id, runId, itemIndex]);

  const [blankToTokenId, setBlankToTokenId] = useState<Record<number, string>>({});
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [checkedCorrectness, setCheckedCorrectness] = useState<boolean[] | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  const tokenById = useMemo(
    () => new Map(wordBank.map((tok) => [tok.id, tok])),
    [wordBank]
  );

  const usedTokenIds = useMemo(
    () => new Set(Object.values(blankToTokenId)),
    [blankToTokenId]
  );

  const availableTokens = useMemo(
    () => wordBank.filter((tok) => !usedTokenIds.has(tok.id)),
    [wordBank, usedTokenIds]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  const placeTokenInBlank = useCallback(
    (tokenId: string, blankIdx: number) => {
      if (checkedCorrectness !== null) return;
      const token = tokenById.get(tokenId);
      if (!token) return;
      playClick(soundEnabled);
      setBlankToTokenId((prev) => {
        const next: Record<number, string> = {};
        for (const [bIdxStr, tId] of Object.entries(prev)) {
          const bIdx = Number(bIdxStr);
          if (tId !== tokenId && bIdx !== blankIdx) {
            next[bIdx] = tId;
          }
        }
        next[blankIdx] = tokenId;
        return next;
      });
      setSelectedTokenId(null);
      onAnnounce(
        t('announcements.placedItem', {
          item: token.word,
          target: t('templates.completeSentence.blankSlot', { index: blankIdx + 1 }),
        })
      );
    },
    [checkedCorrectness, tokenById, soundEnabled, onAnnounce, t]
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;
    if (!overId || !activeId.startsWith('bank:') || !overId.startsWith('blank:')) {
      return;
    }
    const tokenId = activeId.slice(5);
    const blankIdx = Number(overId.slice(6));
    if (!Number.isNaN(blankIdx)) {
      placeTokenInBlank(tokenId, blankIdx);
    }
  };

  const handleSelectToken = (tokenId: string) => {
    if (checkedCorrectness !== null) return;
    playClick(soundEnabled);
    if (selectedTokenId === tokenId) {
      setSelectedTokenId(null);
      return;
    }
    setSelectedTokenId(tokenId);
    const tok = tokenById.get(tokenId);
    if (tok) {
      onAnnounce(t('announcements.selectedItem', { item: tok.word }));
    }
  };

  const handleBlankClick = (blankIdx: number) => {
    if (checkedCorrectness !== null) return;
    if (selectedTokenId) {
      placeTokenInBlank(selectedTokenId, blankIdx);
      return;
    }
    if (blankToTokenId[blankIdx]) {
      playClick(soundEnabled);
      setBlankToTokenId((prev) => {
        const next = { ...prev };
        delete next[blankIdx];
        return next;
      });
    }
  };

  const filledCount = Object.keys(blankToTokenId).length;
  const totalBlanks = segments.answers.length;

  const handleCheck = () => {
    if (checkedCorrectness !== null) return;

    const actualWords = segments.answers.map((_, idx) => {
      const tokId = blankToTokenId[idx];
      return tokId ? tokenById.get(tokId)?.word ?? '' : '';
    });

    const perBlank = segments.answers.map(
      (expected, idx) =>
        normalizeComparableAnswer(actualWords[idx] ?? '') ===
        normalizeComparableAnswer(expected)
    );
    const allCorrect = perBlank.length > 0 && perBlank.every(Boolean);

    setCheckedCorrectness(perBlank);

    if (allCorrect) {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
    } else {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    }

    const record: ItemResponseRecord = {
      itemId: item.id,
      promptText: item.template,
      expectedText: segments.answers.join(', '),
      actualText: actualWords.join(', '),
      isCorrect: allCorrect,
      timeMs: 0,
    };
    onRecordResponse(record, allCorrect ? 1 : 0, !allCorrect);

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
        <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
          {t('templates.completeSentence.hint')}
        </p>

        {/* Sentence with blanks */}
        <div
          className={cn(
            'flex flex-wrap items-center justify-center gap-y-2 p-5 text-base font-medium leading-loose sm:text-lg',
            tokens.surfaceCardClass,
            tokens.cardRadiusClass
          )}
        >
          {segments.parts.map((part, idx) => {
            if (part.kind === 'text') {
              return (
                <span key={`t-${idx}`} className="whitespace-pre-wrap">
                  {part.value}
                </span>
              );
            }
            const bIdx = part.blankIndex ?? 0;
            const tokId = blankToTokenId[bIdx];
            const filledWord = tokId ? tokenById.get(tokId)?.word : undefined;
            const status: 'idle' | 'correct' | 'wrong' =
              checkedCorrectness === null
                ? 'idle'
                : checkedCorrectness[bIdx]
                  ? 'correct'
                  : 'wrong';
            return (
              <DroppableBlankSlot
                key={`b-${bIdx}`}
                blankIndex={bIdx}
                filledWord={filledWord}
                hasSelectedToken={selectedTokenId !== null}
                status={status}
                slotClass={tokens.slotClass}
                slotActiveClass={tokens.slotActiveClass}
                tileCorrectClass={tokens.tileCorrectClass}
                tileWrongClass={tokens.tileWrongClass}
                tileRadiusClass={tokens.tileRadiusClass}
                blankLabel={t('templates.completeSentence.blankSlot', {
                  index: bIdx + 1,
                })}
                onClick={handleBlankClick}
              />
            );
          })}
        </div>

        {/* Word bank */}
        <div className="flex flex-col items-center gap-2">
          <span className={cn('text-xs font-bold uppercase tracking-wide', tokens.headingTextClass)}>
            {t('templates.completeSentence.wordBank')}
          </span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {availableTokens.map((tok) => (
              <DraggableWordChip
                key={tok.id}
                token={tok}
                isSelected={selectedTokenId === tok.id}
                tileClass={tokens.tileClass}
                tileHoverClass={tokens.tileHoverClass}
                tileSelectedClass={tokens.tileSelectedClass}
                tileRadiusClass={tokens.tileRadiusClass}
                onSelect={handleSelectToken}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={handleCheck}
            disabled={checkedCorrectness !== null || filledCount < totalBlanks}
            className="min-h-[44px] min-w-[160px] rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t('templates.completeSentence.checkSentence')}
          </button>
        </div>
      </div>
    </DndContext>
  );
}

export default function CompleteSentenceGame({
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
}: TemplateGameProps<ClozeTextContent>) {
  const tokens = getVisualStyleTokens(visualStyle);

  const items = useMemo(
    () => applyQuestionShuffle(content.items, settings, runId),
    [content.items, settings, runId]
  );

  useEffect(() => {
    onProgressChange(currentIndex + 1, items.length, true);
  }, [currentIndex, items.length, onProgressChange]);

  const currentItem = items[currentIndex];
  if (!currentItem) return null;

  return (
    <ClozeItemStage
      key={`${currentItem.id}-${currentIndex}`}
      item={currentItem}
      itemIndex={currentIndex}
      totalItems={items.length}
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
