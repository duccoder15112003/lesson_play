'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { QuestionOption, QuestionSetContent } from '@/features/templates/schemas';
import type { ItemResponseRecord } from '@/features/templates/scoring';
import {
  applyOptionShuffle,
  applyQuestionShuffle,
  formatOptionLabel,
} from '@/features/templates/settings-engine';
import { playClick, playCorrect, playWrong } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import { MediaPromptDisplay } from '../MediaPromptDisplay';
import type { TemplateGameProps } from '../types';
import { getVisualStyleTokens } from '../VisualStyleBackdrop';

export default function QuizGame({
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

  const [answeredById, setAnsweredById] = useState<
    Record<string, { optionId: string; isCorrect: boolean }>
  >({});
  const [retriedWrongIds, setRetriedWrongIds] = useState<Record<string, string[]>>({});
  const [retryPromptQuestionId, setRetryPromptQuestionId] = useState<string | null>(null);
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
  if (!activeQuestion) {
    return null;
  }

  const answerRecord = answeredById[activeQuestion.id];
  const wrongAttempts = retriedWrongIds[activeQuestion.id] ?? [];
  const correctOption =
    activeQuestion.options.find((opt) => opt.isCorrect) ?? activeQuestion.options[0];

  const advanceOrFinish = () => {
    if (currentIndex + 1 < questions.length) {
      onNavigate(currentIndex + 1);
    } else {
      onFinishGame();
    }
  };

  const handleSelectOption = (option: QuestionOption) => {
    if (answerRecord || wrongAttempts.includes(option.id)) return;

    if (!option.isCorrect && settings.allowSingleRetry && wrongAttempts.length === 0) {
      playWrong(soundEnabled);
      setRetriedWrongIds((prev) => ({
        ...prev,
        [activeQuestion.id]: [...(prev[activeQuestion.id] ?? []), option.id],
      }));
      setRetryPromptQuestionId(activeQuestion.id);
      onAnnounce(t('templates.quiz.tryAgain'));
      return;
    }

    setRetryPromptQuestionId(null);
    setAnsweredById((prev) => ({
      ...prev,
      [activeQuestion.id]: { optionId: option.id, isCorrect: option.isCorrect },
    }));

    const record: ItemResponseRecord = {
      itemId: activeQuestion.id,
      promptText: activeQuestion.prompt.text,
      expectedText: correctOption?.text ?? '',
      actualText: option.text,
      isCorrect: option.isCorrect,
      timeMs: 0,
    };

    if (option.isCorrect) {
      playCorrect(soundEnabled);
      onAnnounce(t('announcements.correct'));
    } else {
      playWrong(soundEnabled);
      onAnnounce(t('announcements.incorrect'));
    }

    onRecordResponse(record, option.isCorrect ? 1 : 0, !option.isCorrect);

    if (settings.autoProceed) {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        advanceOrFinish();
      }, 550);
    }
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-between gap-3 overflow-y-auto px-4 py-3 sm:px-8">
      {/* Question Prompt Card */}
      <div
        className={cn(
          'flex w-full max-w-2xl flex-col items-center justify-center gap-2 p-4 sm:p-5',
          tokens.surfaceCardClass,
          tokens.cardRadiusClass
        )}
      >
        <MediaPromptDisplay
          prompt={activeQuestion.prompt}
          soundEnabled={soundEnabled}
          textClassName="text-lg font-bold sm:text-xl"
        />
        {retryPromptQuestionId === activeQuestion.id ? (
          <p className="text-xs font-semibold text-[#B45309]" role="status">
            {t('templates.quiz.tryAgain')}
          </p>
        ) : null}
      </div>

      {/* Options Grid */}
      <div className="grid w-full max-w-2xl grid-cols-1 gap-2.5 sm:grid-cols-2">
        {activeQuestion.options.map((option, idx) => {
          const label = formatOptionLabel(idx, settings.optionLabels);
          const isChosen = answerRecord?.optionId === option.id;
          const isEliminatedRetry = wrongAttempts.includes(option.id);
          const showAsCorrect =
            answerRecord !== undefined && option.isCorrect;
          const showAsWrong =
            (isChosen && !option.isCorrect) || isEliminatedRetry;

          return (
            <button
              key={option.id}
              type="button"
              onClick={() => handleSelectOption(option)}
              disabled={answerRecord !== undefined || isEliminatedRetry}
              data-testid={`quiz-option-${idx}`}
              className={cn(
                'flex min-h-[52px] min-w-[44px] items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] sm:text-base',
                tokens.tileRadiusClass,
                showAsCorrect
                  ? tokens.tileCorrectClass
                  : showAsWrong
                    ? tokens.tileWrongClass
                    : cn(tokens.tileClass, tokens.tileHoverClass),
                answerRecord !== undefined &&
                  !showAsCorrect &&
                  !showAsWrong &&
                  'opacity-70'
              )}
            >
              {label ? (
                <span
                  className={cn(
                    'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                    tokens.optionBadgeClass
                  )}
                >
                  {label}
                </span>
              ) : null}

              <span className="flex-1 break-words">{option.text}</span>

              {option.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={option.imageUrl}
                  alt={option.text}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 shrink-0 rounded object-cover"
                />
              ) : null}

              {showAsCorrect && (
                <Check className="h-5 w-5 shrink-0 text-[#16A34A]" aria-label={t('end.correctLabel')} />
              )}
              {showAsWrong && (
                <X className="h-5 w-5 shrink-0 text-[#DC2626]" aria-label={t('end.incorrectLabel')} />
              )}
            </button>
          );
        })}
      </div>

      {/* Manual proceed button when autoProceed is disabled */}
      <div className="flex min-h-[44px] items-center justify-center">
        {!settings.autoProceed && answerRecord ? (
          <button
            type="button"
            onClick={() => {
              playClick(soundEnabled);
              advanceOrFinish();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
          >
            <span>
              {currentIndex + 1 < questions.length
                ? t('templates.quiz.nextQuestion')
                : t('controls.finish')}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
