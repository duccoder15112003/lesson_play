'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Sparkles, X, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { QuestionOption, QuestionSetContent } from '@/features/templates/schemas';
import {
  calculatePoints,
  createInitialPowerups,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import {
  applyOptionShuffle,
  applyQuestionShuffle,
  formatOptionLabel,
} from '@/features/templates/settings-engine';
import { playClick, playCorrect, playReveal, playWin, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

const QUESTION_BAR_SECONDS = 20;

export default function GameshowQuizGame({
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
}: TemplateGameProps<QuestionSetContent>) {
  const t = useTranslations('player');
  const tokens = getVisualStyleTokens(visualStyle);

  const questions = useMemo(
    () =>
      applyQuestionShuffle(content.items, settings, runId).map((item, idx) => ({
        ...item,
        options: applyOptionShuffle(item.options, settings, runId * 17 + idx + 1),
      })),
    [content.items, settings, runId]
  );

  const [powerups, setPowerups] = useState(createInitialPowerups);
  const [eliminatedByQuestionId, setEliminatedByQuestionId] = useState<
    Record<string, string[]>
  >({});
  const [usedFiftyByQuestionId, setUsedFiftyByQuestionId] = useState<
    Record<string, boolean>
  >({});
  const [answeredById, setAnsweredById] = useState<
    Record<string, { optionId: string; isCorrect: boolean; points: number }>
  >({});
  const [secondsLeftByQuestionId, setSecondsLeftByQuestionId] = useState<
    Record<string, number>
  >({});
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    onProgressChange(currentIndex + 1, questions.length, true);
  }, [currentIndex, questions.length, onProgressChange]);

  const activeQuestion = questions[currentIndex];
  const activeQuestionId = activeQuestion?.id ?? '';
  const answerRecord = activeQuestion ? answeredById[activeQuestion.id] : undefined;

  useEffect(() => {
    if (!activeQuestionId || answerRecord) return;
    const interval = setInterval(() => {
      setSecondsLeftByQuestionId((prev) => {
        const current = prev[activeQuestionId] ?? QUESTION_BAR_SECONDS;
        return {
          ...prev,
          [activeQuestionId]: Math.max(0, current - 1),
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeQuestionId, answerRecord]);

  if (!activeQuestion) return null;

  const eliminatedOptionIds = eliminatedByQuestionId[activeQuestion.id] ?? [];
  const usedFiftyOnCurrent = Boolean(usedFiftyByQuestionId[activeQuestion.id]);
  const questionSecondsLeft =
    secondsLeftByQuestionId[activeQuestion.id] ?? QUESTION_BAR_SECONDS;

  const isBonusRound =
    questions.length >= 2 && currentIndex === questions.length - 1;
  const correctOption =
    activeQuestion.options.find((opt) => opt.isCorrect) ?? activeQuestion.options[0];

  const handleUseFiftyFifty = () => {
    if (
      answerRecord ||
      powerups.fiftyFiftyRemaining <= 0 ||
      usedFiftyOnCurrent
    ) {
      return;
    }
    const wrongOptions = activeQuestion.options.filter((opt) => !opt.isCorrect);
    if (wrongOptions.length === 0) return;

    playReveal(soundEnabled);
    const toEliminate = wrongOptions
      .slice(0, Math.min(2, wrongOptions.length - (activeQuestion.options.length <= 2 ? 1 : 0)))
      .map((opt) => opt.id);

    setEliminatedByQuestionId((prev) => ({
      ...prev,
      [activeQuestion.id]: toEliminate,
    }));
    setUsedFiftyByQuestionId((prev) => ({
      ...prev,
      [activeQuestion.id]: true,
    }));
    setPowerups((prev) => ({
      ...prev,
      fiftyFiftyRemaining: Math.max(0, prev.fiftyFiftyRemaining - 1),
    }));
    onAnnounce(t('templates.gameshowQuiz.fiftyFifty'));
  };

  const handleActivateDouble = () => {
    if (
      answerRecord ||
      powerups.doublePointsRemaining <= 0 ||
      powerups.doublePointsActive
    ) {
      return;
    }
    playClick(soundEnabled);
    setPowerups((prev) => ({
      ...prev,
      doublePointsRemaining: Math.max(0, prev.doublePointsRemaining - 1),
      doublePointsActive: true,
    }));
    onAnnounce(t('templates.gameshowQuiz.active2x'));
  };

  const handleSelectOption = (option: QuestionOption) => {
    if (answerRecord || eliminatedOptionIds.includes(option.id)) return;

    const useDouble = powerups.doublePointsActive;
    const { points } = calculatePoints({
      isCorrect: option.isCorrect,
      templateKey: 'gameshow-quiz',
      doublePoints: useDouble,
    });

    setAnsweredById((prev) => ({
      ...prev,
      [activeQuestion.id]: {
        optionId: option.id,
        isCorrect: option.isCorrect,
        points,
      },
    }));
    setPowerups((prev) => ({ ...prev, doublePointsActive: false }));

    if (option.isCorrect) {
      if (isBonusRound) {
        playWin(soundEnabled);
      } else {
        playCorrect(soundEnabled);
      }
      onAnnounce(t('announcements.correct'));
    } else {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    }

    const record: ItemResponseRecord = {
      itemId: activeQuestion.id,
      promptText: activeQuestion.prompt.text,
      expectedText: correctOption?.text ?? '',
      actualText: option.text,
      isCorrect: option.isCorrect,
      timeMs: 0,
      multiplier: useDouble ? 2 : 1,
      usedFiftyFifty: usedFiftyOnCurrent,
    };

    onRecordResponse(record, points, !option.isCorrect);

    advanceTimerRef.current = setTimeout(() => {
      if (currentIndex + 1 < questions.length) {
        onNavigate(currentIndex + 1);
      } else {
        onFinishGame();
      }
    }, 700);
  };

  const barPct = Math.round((questionSecondsLeft / QUESTION_BAR_SECONDS) * 100);

  return (
    <div className="flex h-full w-full flex-col justify-between gap-2.5 overflow-y-auto px-4 py-2.5 sm:px-8">
      {/* Gameshow Lifelines & Countdown Bar */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUseFiftyFifty}
              disabled={
                Boolean(answerRecord) ||
                powerups.fiftyFiftyRemaining <= 0 ||
                usedFiftyOnCurrent
              }
              data-testid="gameshow-5050"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-[#F59E0B] bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E] shadow-xs transition hover:bg-[#FDE68A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] disabled:opacity-45"
            >
              <span>{t('templates.gameshowQuiz.fiftyFifty')}</span>
              <span className="rounded-full bg-white/80 px-1.5 text-[11px]">
                {powerups.fiftyFiftyRemaining}
              </span>
            </button>

            <button
              type="button"
              onClick={handleActivateDouble}
              disabled={
                Boolean(answerRecord) ||
                powerups.doublePointsRemaining <= 0 ||
                powerups.doublePointsActive
              }
              data-testid="gameshow-2x"
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-extrabold shadow-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED] disabled:opacity-45',
                powerups.doublePointsActive
                  ? 'border-[#7C3AED] bg-[#7C3AED] text-white'
                  : 'border-[#C4B5FD] bg-[#F5F3FF] text-[#5B21B6] hover:bg-[#EDE9FE]'
              )}
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('templates.gameshowQuiz.doublePoints')}</span>
              <span className="rounded-full bg-white/80 px-1.5 text-[11px] text-[#5B21B6]">
                {powerups.doublePointsRemaining}
              </span>
            </button>
          </div>

          {isBonusRound ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B] px-3 py-1 text-xs font-extrabold text-white shadow-xs">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t('templates.gameshowQuiz.bonusRound')}
            </span>
          ) : null}
        </div>

        {/* Countdown Bar */}
        <div
          aria-label={t('templates.gameshowQuiz.questionTimer')}
          className="h-2.5 w-full overflow-hidden rounded-full bg-black/15"
        >
          <div
            style={{ width: `${barPct}%` }}
            className={cn(
              'h-full rounded-full transition-all duration-1000 ease-linear motion-reduce:transition-none',
              barPct > 40 ? 'bg-[#03ABF2]' : barPct > 15 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]'
            )}
          />
        </div>
      </div>

      {/* Prompt Card */}
      <div
        className={cn(
          'flex w-full flex-col items-center justify-center gap-2 p-4 text-center',
          tokens.surfaceCardClass,
          tokens.cardRadiusClass
        )}
      >
        <MediaPromptDisplay
          prompt={activeQuestion.prompt}
          soundEnabled={soundEnabled}
          textClassName="text-lg font-extrabold sm:text-xl"
        />
        {powerups.doublePointsActive ? (
          <span className="rounded-full bg-[#7C3AED] px-3 py-0.5 text-xs font-bold text-white">
            {t('templates.gameshowQuiz.active2x')}
          </span>
        ) : null}
      </div>

      {/* Answer Options */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {activeQuestion.options.map((option, idx) => {
          const isEliminated = eliminatedOptionIds.includes(option.id);
          const isChosen = answerRecord?.optionId === option.id;
          const showAsCorrect = answerRecord !== undefined && option.isCorrect;
          const showAsWrong = isChosen && !option.isCorrect;
          const label = formatOptionLabel(idx, settings.optionLabels);

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleSelectOption(option)}
              disabled={answerRecord !== undefined || isEliminated}
              data-testid={`gameshow-option-${idx}`}
              className={cn(
                'flex min-h-[52px] min-w-[44px] items-center gap-3 px-4 py-2.5 text-left text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] sm:text-base',
                tokens.tileRadiusClass,
                isEliminated
                  ? 'opacity-25 line-through'
                  : showAsCorrect
                    ? tokens.tileCorrectClass
                    : showAsWrong
                      ? tokens.tileWrongClass
                      : cn(tokens.tileClass, tokens.tileHoverClass)
              )}
            >
              {label ? (
                <span
                  className={cn(
                    'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold',
                    tokens.optionBadgeClass
                  )}
                >
                  {label}
                </span>
              ) : null}
              <span className="flex-1 break-words">{option.text}</span>
              {showAsCorrect && <Check className="h-5 w-5 text-[#16A34A]" aria-hidden="true" />}
              {showAsWrong && <X className="h-5 w-5 text-[#DC2626]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
