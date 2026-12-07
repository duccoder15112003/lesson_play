'use client';

import { useEffect, useMemo, useState } from 'react';
import { Check, RotateCw, BookOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type {
  ItemListContent,
  MediaPrompt,
  PairSetContent,
} from '@/features/templates/schemas';
import { applyQuestionShuffle } from '@/features/templates/settings-engine';
import { playClick, playReveal } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

interface FlashCardEntry {
  id: string;
  front: MediaPrompt;
  back: MediaPrompt;
}

export default function FlashCardsGame({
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
}: TemplateGameProps<PairSetContent | ItemListContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const cards = useMemo<FlashCardEntry[]>(() => {
    const raw: FlashCardEntry[] =
      content.schemaType === 'PAIR_SET'
        ? content.items.map((pair) => ({
            id: pair.id,
            front: pair.left,
            back: pair.right,
          }))
        : content.items.map((item) => ({
            id: item.id,
            front: item.prompt,
            back: { text: item.detail ?? item.prompt.text },
          }));
    return applyQuestionShuffle(raw, settings, runId);
  }, [content, settings, runId]);

  const [flippedByIndex, setFlippedByIndex] = useState<Record<number, boolean>>({});
  const [statusById, setStatusById] = useState<Record<string, 'known' | 'learning'>>({});

  useEffect(() => {
    onProgressChange(currentIndex + 1, cards.length, true);
  }, [currentIndex, cards.length, onProgressChange]);

  const card = cards[currentIndex];
  if (!card) return null;

  const flipped = Boolean(flippedByIndex[currentIndex]);
  const knownCount = Object.values(statusById).filter((s) => s === 'known').length;

  const handleFlip = () => {
    playReveal(soundEnabled);
    setFlippedByIndex((prev) => ({
      ...prev,
      [currentIndex]: !prev[currentIndex],
    }));
  };

  const handleMark = (status: 'known' | 'learning') => {
    playClick(soundEnabled);
    setStatusById((prev) => ({ ...prev, [card.id]: status }));
    onRecordResponse(
      {
        itemId: card.id,
        promptText: card.front.text,
        expectedText: card.back.text,
        actualText: status === 'known' ? card.back.text : '',
        isCorrect: status === 'known',
        timeMs: 0,
      },
      status === 'known' ? 1 : 0,
      false
    );
    onAnnounce(
      status === 'known'
        ? t('templates.flashCards.markKnown')
        : t('templates.flashCards.markLearning')
    );

    if (currentIndex + 1 < cards.length) {
      onNavigate(currentIndex + 1);
    } else {
      onFinishGame();
    }
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-between gap-3 px-4 py-3 sm:px-8">
      <div className="flex w-full max-w-xl items-center justify-between gap-2">
        <span className={cn('text-xs font-medium', tokens.mutedTextClass)}>
          {t('templates.flashCards.hint')}
        </span>
        <span className={cn('rounded-full px-3 py-1 text-xs font-bold', tokens.hudPillClass)}>
          {t('templates.flashCards.knownCount', {
            known: knownCount,
            total: cards.length,
          })}
        </span>
      </div>

      {/* 3D Flip Card */}
      <button
        type="button"
        onClick={handleFlip}
        aria-pressed={flipped}
        aria-label={t('templates.flashCards.flipCard')}
        data-testid="flashcard-surface"
        className="group relative flex min-h-[200px] w-full max-w-xl flex-1 cursor-pointer items-center justify-center [perspective:1000px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
      >
        <div
          className={cn(
            'relative flex h-full w-full items-center justify-center transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none',
            flipped && '[transform:rotateY(180deg)] motion-reduce:[transform:none]'
          )}
        >
          {/* Front Face */}
          <div
            className={cn(
              'absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 [backface-visibility:hidden]',
              tokens.surfaceCardClass,
              tokens.cardRadiusClass,
              flipped && 'motion-reduce:hidden'
            )}
          >
            <span className="rounded-full bg-[#E0F2FE] px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-[#0369A1]">
              {t('templates.flashCards.front')}
            </span>
            <MediaPromptDisplay
              prompt={card.front}
              soundEnabled={soundEnabled}
              textClassName="text-xl font-bold sm:text-2xl"
            />
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              {t('templates.flashCards.flipCard')}
            </span>
          </div>

          {/* Back Face */}
          <div
            className={cn(
              'absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 [backface-visibility:hidden] [transform:rotateY(180deg)] motion-reduce:[transform:none]',
              tokens.surfaceCardClass,
              tokens.cardRadiusClass,
              !flipped && 'motion-reduce:hidden'
            )}
          >
            <span className="rounded-full bg-[#DCFCE7] px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-[#15803D]">
              {t('templates.flashCards.back')}
            </span>
            <MediaPromptDisplay
              prompt={card.back}
              soundEnabled={soundEnabled}
              textClassName="text-xl font-bold sm:text-2xl"
            />
          </div>
        </div>
      </button>

      {/* Review Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => handleMark('learning')}
          className="inline-flex min-h-[44px] min-w-[130px] items-center justify-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-bold text-[#0F172A] shadow-xs transition hover:bg-[#FEF3C7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
        >
          <BookOpen className="h-4 w-4 text-[#D97706]" aria-hidden="true" />
          <span>{t('templates.flashCards.markLearning')}</span>
        </button>

        <button
          type="button"
          onClick={() => handleMark('known')}
          className="inline-flex min-h-[44px] min-w-[130px] items-center justify-center gap-2 rounded-[6px] bg-[#16A34A] px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-[#15803D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          <span>{t('templates.flashCards.markKnown')}</span>
        </button>
      </div>
    </div>
  );
}
