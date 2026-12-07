'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { PairSetContent } from '@/features/templates/schemas';
import {
  normalizeComparableAnswer,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import { applyQuestionShuffle, shuffleWithSeed } from '@/features/templates/settings-engine';
import { playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

export default function FindMatchGame({
  content,
  settings,
  visualStyle,
  soundEnabled,
  runId,
  onProgressChange,
  onRecordResponse,
  onDeductLife,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<PairSetContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const targetOrder = useMemo(
    () => applyQuestionShuffle(content.items, settings, runId),
    [content.items, settings, runId]
  );

  const answerCards = useMemo(
    () => shuffleWithSeed(content.items, runId * 29 + 11),
    [content.items, runId]
  );

  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [targetPointer, setTargetPointer] = useState(0);
  const [flashCard, setFlashCard] = useState<{
    id: string;
    status: 'correct' | 'wrong';
  } | null>(null);
  const [wrongAttemptForTarget, setWrongAttemptForTarget] = useState<Record<string, boolean>>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    onProgressChange(eliminatedIds.length, targetOrder.length, false);
  }, [eliminatedIds.length, targetOrder.length, onProgressChange]);

  const eliminatedSet = useMemo(() => new Set(eliminatedIds), [eliminatedIds]);
  const remainingTargets = useMemo(
    () => targetOrder.filter((item) => !eliminatedSet.has(item.id)),
    [targetOrder, eliminatedSet]
  );

  const currentTarget = remainingTargets[targetPointer % Math.max(1, remainingTargets.length)];
  const visibleCards = useMemo(
    () => answerCards.filter((item) => !eliminatedSet.has(item.id)),
    [answerCards, eliminatedSet]
  );

  if (!currentTarget) return null;

  const handleTapAnswer = (tappedPairId: string) => {
    if (flashCard !== null) return;
    const tappedPair = answerCards.find((p) => p.id === tappedPairId);
    if (!tappedPair) return;

    const isMatch =
      tappedPair.id === currentTarget.id ||
      normalizeComparableAnswer(tappedPair.right.text) ===
        normalizeComparableAnswer(currentTarget.right.text);

    if (isMatch) {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
      setFlashCard({ id: tappedPair.id, status: 'correct' });

      const hadMistake = Boolean(wrongAttemptForTarget[currentTarget.id]);
      const record: ItemResponseRecord = {
        itemId: currentTarget.id,
        promptText: currentTarget.left.text,
        expectedText: currentTarget.right.text,
        actualText: tappedPair.right.text,
        isCorrect: !hadMistake,
        timeMs: 0,
      };
      onRecordResponse(record, hadMistake ? 0 : 1, false);

      timerRef.current = setTimeout(() => {
        setFlashCard(null);
        const nextEliminated = [...eliminatedIds, currentTarget.id];
        setEliminatedIds(nextEliminated);
        if (nextEliminated.length >= targetOrder.length) {
          onFinishGame();
        } else {
          setTargetPointer(0);
        }
      }, 320);
    } else {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
      setWrongAttemptForTarget((prev) => ({ ...prev, [currentTarget.id]: true }));
      setFlashCard({ id: tappedPair.id, status: 'wrong' });
      onDeductLife?.();

      timerRef.current = setTimeout(() => {
        setFlashCard(null);
      }, 360);
    }
  };

  return (
    <div className="flex h-full w-full flex-col justify-between gap-3 overflow-y-auto px-4 py-3 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
          {t('templates.findMatch.hint')}
        </p>
        <span className={cn('rounded-full px-3 py-1 text-xs font-bold', tokens.hudPillClass)}>
          {t('templates.findMatch.remainingPairs', {
            count: remainingTargets.length,
          })}
        </span>
      </div>

      {/* Target Clue Card */}
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 p-4 text-center',
          tokens.surfaceCardClass,
          tokens.cardRadiusClass
        )}
      >
        <span className="text-xs font-bold uppercase tracking-wide text-[#0369A1]">
          {t('templates.findMatch.currentClue')}
        </span>
        <MediaPromptDisplay
          prompt={currentTarget.left}
          soundEnabled={soundEnabled}
          textClassName="text-lg font-bold sm:text-xl"
        />
      </div>

      {/* Clickable Answer Cards */}
      <div className="grid flex-1 grid-cols-2 gap-2.5 sm:grid-cols-3">
        {visibleCards.map((card) => {
          const isFlashing = flashCard?.id === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleTapAnswer(card.id)}
              data-testid={`findmatch-card-${card.id}`}
              className={cn(
                'relative flex min-h-[60px] min-w-[44px] items-center justify-center p-3 text-center text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                tokens.tileRadiusClass,
                isFlashing && flashCard?.status === 'correct'
                  ? tokens.tileCorrectClass
                  : isFlashing && flashCard?.status === 'wrong'
                    ? tokens.tileWrongClass
                    : cn(tokens.tileClass, tokens.tileHoverClass)
              )}
            >
              <MediaPromptDisplay
                prompt={card.right}
                soundEnabled={soundEnabled}
                compact
              />
              {isFlashing && flashCard?.status === 'correct' && (
                <Check className="ml-1.5 h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
              )}
              {isFlashing && flashCard?.status === 'wrong' && (
                <X className="ml-1.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
