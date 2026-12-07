'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Check, LockOpen, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type {
  ItemListContent,
  ListItem,
  QuestionItem,
  QuestionOption,
  QuestionSetContent,
} from '@/features/templates/schemas';
import type { ItemResponseRecord } from '@/features/templates/scoring';
import {
  applyOptionShuffle,
  applyQuestionShuffle,
  formatOptionLabel,
} from '@/features/templates/settings-engine';
import { playClick, playCorrect, playReveal, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

export default function OpenTheBoxGame({
  content,
  settings,
  visualStyle,
  soundEnabled,
  runId,
  onProgressChange,
  onRecordResponse,
  onAnnounce,
  onFinishGame,
}: TemplateGameProps<ItemListContent | QuestionSetContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const items = useMemo(() => {
    if (content.schemaType === 'QUESTION_SET') {
      return applyQuestionShuffle(content.items, settings, runId).map((q, idx) => ({
        ...q,
        options: applyOptionShuffle(q.options, settings, runId * 11 + idx + 1),
      }));
    }
    return applyQuestionShuffle(content.items, settings, runId);
  }, [content, settings, runId]);

  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const [activeBoxId, setActiveBoxId] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<{
    optionId: string;
    isCorrect: boolean;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    onProgressChange(openedIds.length, items.length, false);
  }, [openedIds.length, items.length, onProgressChange]);

  const openedSet = useMemo(() => new Set(openedIds), [openedIds]);

  const activeEntry = useMemo(
    () => items.find((entry) => entry.id === activeBoxId) ?? null,
    [items, activeBoxId]
  );

  const handleOpenBox = (entryId: string) => {
    if (openedSet.has(entryId)) return;
    playReveal(soundEnabled);
    setActiveBoxId(entryId);
    setSelectedOption(null);
  };

  const completeActiveBox = (nextOpened: string[]) => {
    setActiveBoxId(null);
    setSelectedOption(null);
    if (nextOpened.length >= items.length) {
      onFinishGame();
    }
  };

  const handleMarkListBoxDone = (item: ListItem) => {
    playClick(soundEnabled);
    const nextOpened = openedIds.includes(item.id)
      ? openedIds
      : [...openedIds, item.id];
    setOpenedIds(nextOpened);
    onRecordResponse(
      {
        itemId: item.id,
        promptText: item.prompt.text,
        expectedText: item.detail ?? item.prompt.text,
        actualText: item.detail ?? item.prompt.text,
        isCorrect: true,
        timeMs: 0,
      },
      1,
      false
    );
    completeActiveBox(nextOpened);
  };

  const handleSelectQuestionOption = (
    question: QuestionItem,
    option: QuestionOption
  ) => {
    if (selectedOption !== null) return;
    setSelectedOption({ optionId: option.id, isCorrect: option.isCorrect });

    const correctOpt =
      question.options.find((opt) => opt.isCorrect) ?? question.options[0];

    if (option.isCorrect) {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
    } else {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    }

    const record: ItemResponseRecord = {
      itemId: question.id,
      promptText: question.prompt.text,
      expectedText: correctOpt?.text ?? '',
      actualText: option.text,
      isCorrect: option.isCorrect,
      timeMs: 0,
    };
    onRecordResponse(record, option.isCorrect ? 1 : 0, !option.isCorrect);

    const nextOpened = openedIds.includes(question.id)
      ? openedIds
      : [...openedIds, question.id];
    setOpenedIds(nextOpened);

    timerRef.current = setTimeout(() => {
      completeActiveBox(nextOpened);
    }, 550);
  };

  const colsClass =
    items.length <= 4
      ? 'grid-cols-2'
      : items.length <= 9
        ? 'grid-cols-3'
        : 'grid-cols-3 sm:grid-cols-4';

  return (
    <div className="relative flex h-full w-full flex-col justify-between gap-3 overflow-y-auto px-4 py-3 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={cn('text-xs font-medium sm:text-sm', tokens.mutedTextClass)}>
          {t('templates.openBox.tapToOpen')}
        </p>
        <span className={cn('rounded-full px-3 py-1 text-xs font-bold', tokens.hudPillClass)}>
          {t('templates.openBox.openedCount', {
            done: openedIds.length,
            total: items.length,
          })}
        </span>
      </div>

      {/* Mystery Boxes Grid */}
      <div className={cn('grid flex-1 place-items-center gap-3', colsClass)}>
        {items.map((entry, idx) => {
          const isOpened = openedSet.has(entry.id);
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => handleOpenBox(entry.id)}
              disabled={isOpened}
              data-testid={`openbox-tile-${idx}`}
              aria-label={
                isOpened
                  ? `${t('templates.openBox.boxNumber', { number: idx + 1 })} (${t('templates.openBox.opened')})`
                  : t('templates.openBox.boxNumber', { number: idx + 1 })
              }
              className={cn(
                'flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 p-3 font-extrabold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                tokens.tileRadiusClass,
                isOpened
                  ? 'border-2 border-dashed border-[#94A3B8] bg-white/40 text-[#475569] opacity-60'
                  : cn(
                      tokens.tileClass,
                      tokens.tileHoverClass,
                      'hover:-translate-y-0.5 motion-reduce:hover:translate-y-0'
                    )
              )}
            >
              {isOpened ? (
                <LockOpen className="h-6 w-6 text-[#16A34A]" aria-hidden="true" />
              ) : (
                <Box className="h-7 w-7 text-[#03ABF2]" aria-hidden="true" />
              )}
              <span className="text-base sm:text-lg">{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Reveal Dialog Inside Stage */}
      {activeEntry ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeEntry.prompt.text}
          className="absolute inset-0 z-30 flex items-center justify-center bg-[#0F172A]/60 p-4 backdrop-blur-xs"
        >
          <div className="flex w-full max-w-lg flex-col items-center gap-4 rounded-[12px] border border-[#CBD5E1] bg-white p-5 text-[#0F172A] shadow-xl">
            <MediaPromptDisplay
              prompt={activeEntry.prompt}
              soundEnabled={soundEnabled}
              textClassName="text-lg font-bold sm:text-xl"
            />

            {content.schemaType === 'QUESTION_SET' && 'options' in activeEntry ? (
              <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
                {activeEntry.options.map((opt, idx) => {
                  const label = formatOptionLabel(idx, settings.optionLabels);
                  const isChosen = selectedOption?.optionId === opt.id;
                  const showCorrect = selectedOption !== null && opt.isCorrect;
                  const showWrong = isChosen && !opt.isCorrect;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={selectedOption !== null}
                      onClick={() => handleSelectQuestionOption(activeEntry, opt)}
                      className={cn(
                        'flex min-h-[44px] items-center gap-2 rounded-[8px] border-2 px-3 py-2 text-left text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                        showCorrect
                          ? 'border-[#16A34A] bg-[#DCFCE7] text-[#14532D]'
                          : showWrong
                            ? 'border-[#DC2626] bg-[#FEE2E2] text-[#7F1D1D]'
                            : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#03ABF2] hover:bg-[#F0F9FF]'
                      )}
                    >
                      {label ? (
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0284C7] text-xs text-white">
                          {label}
                        </span>
                      ) : null}
                      <span className="flex-1">{opt.text}</span>
                      {showCorrect && <Check className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />}
                      {showWrong && <X className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                {'detail' in activeEntry && activeEntry.detail ? (
                  <p className="rounded-[6px] bg-[#F1F5F9] px-4 py-2 text-center text-sm text-[#334155]">
                    {activeEntry.detail}
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => handleMarkListBoxDone(activeEntry as ListItem)}
                  className="inline-flex min-h-[44px] min-w-[160px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{t('templates.openBox.markDone')}</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
