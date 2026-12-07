'use client';

import { useEffect, useMemo, useState } from 'react';
import { Shuffle, Layers, CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ItemListContent } from '@/features/templates/schemas';
import { shuffleWithSeed } from '@/features/templates/settings-engine';
import { playClick, playReveal } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

export default function SpeakingCardsGame({
  content,
  visualStyle,
  soundEnabled,
  runId,
  onProgressChange,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<ItemListContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [dealtIndex, setDealtIndex] = useState(0);

  const deck = useMemo(
    () => shuffleWithSeed(content.items, runId * 13 + shuffleSeed),
    [content.items, runId, shuffleSeed]
  );

  useEffect(() => {
    onProgressChange(
      Math.min(dealtIndex + 1, deck.length),
      deck.length,
      false
    );
  }, [dealtIndex, deck.length, onProgressChange]);

  const currentCard = deck[dealtIndex];
  const remaining = Math.max(0, deck.length - (dealtIndex + 1));

  const handleDealNext = () => {
    if (!currentCard) return;
    playReveal(soundEnabled);
    onRecordResponse(
      {
        itemId: currentCard.id,
        promptText: currentCard.prompt.text,
        expectedText: currentCard.detail ?? currentCard.prompt.text,
        actualText: currentCard.prompt.text,
        isCorrect: true,
        timeMs: 0,
      },
      1,
      false
    );

    if (dealtIndex + 1 < deck.length) {
      const nextIdx = dealtIndex + 1;
      setDealtIndex(nextIdx);
      onAnnounce(
        t('announcements.questionChanged', {
          current: nextIdx + 1,
          total: deck.length,
        })
      );
    } else {
      onFinishGame();
    }
  };

  const handleReshuffle = () => {
    playClick(soundEnabled);
    setShuffleSeed((s) => s + 1);
    setDealtIndex(0);
    onAnnounce(t('templates.speakingCards.reshuffle'));
  };

  if (!currentCard) return null;

  return (
    <div className="flex h-full w-full flex-col items-center justify-between gap-3 px-4 py-3 sm:px-8">
      <div className="flex w-full max-w-xl items-center justify-between gap-2">
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold', tokens.hudPillClass)}>
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          {t('templates.speakingCards.cardsRemaining', {
            remaining,
            total: deck.length,
          })}
        </span>

        <button
          type="button"
          onClick={handleReshuffle}
          className={cn(
            'inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
            tokens.hudButtonClass
          )}
        >
          <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('templates.speakingCards.reshuffle')}</span>
        </button>
      </div>

      {/* Active Dealt Speaking Card */}
      <div
        className={cn(
          'flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-6 text-center',
          tokens.surfaceCardClass,
          tokens.cardRadiusClass
        )}
      >
        <span className="rounded-full bg-[#E0F2FE] px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-[#0369A1]">
          {t('templates.speakingCards.promptLabel')}
        </span>

        <MediaPromptDisplay
          prompt={currentCard.prompt}
          soundEnabled={soundEnabled}
          textClassName="text-xl font-bold sm:text-2xl"
        />

        {currentCard.detail ? (
          <div className="mt-1 rounded-[6px] bg-[#F1F5F9] px-4 py-2 text-sm text-[#334155]">
            <span className="font-semibold">{t('templates.speakingCards.notesLabel')}: </span>
            {currentCard.detail}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleDealNext}
          className="inline-flex min-h-[44px] min-w-[150px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
        >
          {remaining > 0 ? (
            <span>{t('templates.speakingCards.dealCard')}</span>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{t('controls.finish')}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
