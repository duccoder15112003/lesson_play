'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { adaptContent } from '@/features/templates/adapters';
import {
  getTemplateByKey,
  type StandardTemplateKey,
} from '@/features/templates/registry';
import type {
  ClozeTextContent,
  ContentJSON,
  GroupSetContent,
  ItemListContent,
  PairSetContent,
  QuestionSetContent,
  SentenceListContent,
  WordListContent,
} from '@/features/templates/schemas';
import {
  summarizeSession,
  type ItemResponseRecord,
} from '@/features/templates/scoring';
import {
  computeRemainingTime,
  formatClockSeconds,
  resolveEffectiveSettings,
  shouldEndOnLives,
} from '@/features/templates/settings-engine';
import { playClick, playWin, setAudioMuted } from '@/lib/audio/synth';
import { cn } from '@/lib/utils';
import type {
  GameCompletionResult,
  GameEndReason,
  GamePhase,
  GameShellProps,
  TemplateGameProps,
} from './types';
import {
  getVisualStyleTokens,
  VisualStyleBackdrop,
} from './VisualStyleBackdrop';

function StageLoadingSpinner({ label }: { label?: string }) {
  return (
    <div
      data-testid="gameshell-loading"
      className="flex h-full w-full flex-col items-center justify-center gap-3 p-6"
    >
      <div
        role="status"
        aria-label={label ?? 'Loading'}
        className="h-10 w-10 animate-spin rounded-full border-4 border-dotted border-[#03ABF2] border-t-transparent motion-reduce:animate-none"
      />
      {label ? (
        <span className="text-sm font-semibold text-[#475569]">{label}</span>
      ) : null}
    </div>
  );
}

const DynamicMatchUpGame = dynamic<TemplateGameProps<PairSetContent>>(
  () => import('./templates/MatchUpGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicQuizGame = dynamic<TemplateGameProps<QuestionSetContent>>(
  () => import('./templates/QuizGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicFlashCardsGame = dynamic<
  TemplateGameProps<PairSetContent | ItemListContent>
>(() => import('./templates/FlashCardsGame'), {
  loading: () => <StageLoadingSpinner />,
});
const DynamicSpeakingCardsGame = dynamic<TemplateGameProps<ItemListContent>>(
  () => import('./templates/SpeakingCardsGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicGroupSortGame = dynamic<TemplateGameProps<GroupSetContent>>(
  () => import('./templates/GroupSortGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicCompleteSentenceGame = dynamic<
  TemplateGameProps<ClozeTextContent>
>(() => import('./templates/CompleteSentenceGame'), {
  loading: () => <StageLoadingSpinner />,
});
const DynamicSpinWheelGame = dynamic<TemplateGameProps<ItemListContent>>(
  () => import('./templates/SpinWheelGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicUnjumbleGame = dynamic<TemplateGameProps<SentenceListContent>>(
  () => import('./templates/UnjumbleGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicFindMatchGame = dynamic<TemplateGameProps<PairSetContent>>(
  () => import('./templates/FindMatchGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicAnagramGame = dynamic<TemplateGameProps<WordListContent>>(
  () => import('./templates/AnagramGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicGameshowQuizGame = dynamic<TemplateGameProps<QuestionSetContent>>(
  () => import('./templates/GameshowQuizGame'),
  { loading: () => <StageLoadingSpinner /> }
);
const DynamicOpenTheBoxGame = dynamic<
  TemplateGameProps<ItemListContent | QuestionSetContent>
>(() => import('./templates/OpenTheBoxGame'), {
  loading: () => <StageLoadingSpinner />,
});

function resolveStandardTemplateKey(key: string): StandardTemplateKey {
  const meta = getTemplateByKey(key);
  if (meta && meta.tier === 'basic') {
    return meta.key as StandardTemplateKey;
  }
  return 'quiz';
}

function getAdaptedTotalItems(adapted: ContentJSON): number {
  if (adapted.schemaType === 'GROUP_SET') {
    return adapted.groups.reduce((sum, g) => sum + g.items.length, 0);
  }
  return adapted.items.length;
}

interface GameShellStageProps extends GameShellProps {
  activeTemplateKey: StandardTemplateKey;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export function GameShell(props: GameShellProps) {
  const activeTemplateKey = resolveStandardTemplateKey(props.templateKey);
  const initialSoundEnabled = useMemo(
    () =>
      resolveEffectiveSettings(props.settings, activeTemplateKey).soundEnabled,
    [props.settings, activeTemplateKey]
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(initialSoundEnabled);

  const handleToggleSound = useCallback(() => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setAudioMuted(!next);
    if (next) {
      playClick(true);
    }
  }, [soundEnabled]);

  return (
    <GameShellStage
      key={activeTemplateKey}
      {...props}
      activeTemplateKey={activeTemplateKey}
      soundEnabled={soundEnabled}
      onToggleSound={handleToggleSound}
    />
  );
}

function GameShellStage({
  activityId,
  title,
  instruction,
  content,
  activeTemplateKey,
  visualStyle,
  fontKey,
  settings,
  isPreviewMode = false,
  onComplete,
  onViewLeaderboard,
  allowRestart = true,
  showAnswersAtEndOverride,
  soundEnabled,
  onToggleSound,
}: GameShellStageProps) {
  const t = useTranslations('player');
  const locale = useLocale();

  const templateMeta = getTemplateByKey(activeTemplateKey);
  const effectiveSettings = useMemo(
    () => resolveEffectiveSettings(settings, activeTemplateKey),
    [settings, activeTemplateKey]
  );

  const adaptation = useMemo<{
    adapted: ContentJSON | null;
    error: string | null;
  }>(() => {
    try {
      return {
        adapted: adaptContent(content, activeTemplateKey),
        error: null,
      };
    } catch (err) {
      return {
        adapted: null,
        error: err instanceof Error ? err.message : 'Incompatible activity content',
      };
    }
  }, [content, activeTemplateKey]);

  const tokens = getVisualStyleTokens(visualStyle);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<GamePhase>('start');
  const [sessionPreviewMode, setSessionPreviewMode] = useState<boolean>(isPreviewMode);
  const [runId, setRunId] = useState<number>(1);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [progressState, setProgressState] = useState<{
    current: number;
    total: number;
    canNavigate: boolean;
  }>({ current: 1, total: 1, canNavigate: false });

  const [score, setScore] = useState<number>(0);
  const [livesRemaining, setLivesRemaining] = useState<number>(effectiveSettings.lives);
  const [responses, setResponses] = useState<ItemResponseRecord[]>([]);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isTabBlurred, setIsTabBlurred] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [endedReason, setEndedReason] = useState<GameEndReason>('completed');
  const [showAnswersDrawer, setShowAnswersDrawer] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const responsesRef = useRef<ItemResponseRecord[]>([]);
  const elapsedMsRef = useRef<number>(0);
  const lastRecordElapsedRef = useRef<number>(0);
  const livesRef = useRef<number>(effectiveSettings.lives);
  const endedRef = useRef<boolean>(false);

  const handleAnnounce = useCallback((message: string) => {
    setAnnouncement(message);
  }, []);

  const finishGame = useCallback(
    (
      reason: GameEndReason = 'completed',
      overrideResponses?: readonly ItemResponseRecord[]
    ) => {
      if (endedRef.current) return;
      endedRef.current = true;

      const finalResponses = overrideResponses
        ? [...overrideResponses]
        : responsesRef.current;

      const totalItems = adaptation.adapted
        ? getAdaptedTotalItems(adaptation.adapted)
        : finalResponses.length;

      const summary = summarizeSession(
        finalResponses,
        activeTemplateKey,
        totalItems
      );

      setEndedReason(reason);
      setPhase('end');
      setIsPaused(false);
      setIsTabBlurred(false);

      if (reason === 'completed') {
        playWin(soundEnabled);
      }

      handleAnnounce(
        t('announcements.gameCompleted', {
          score: summary.score,
          maxScore: summary.maxScore,
        })
      );

      const completionResult: GameCompletionResult = {
        activityId,
        templateKey: activeTemplateKey,
        score: summary.score,
        maxScore: summary.maxScore,
        correctCount: summary.correctCount,
        totalItems: summary.totalItems,
        accuracyPct: summary.accuracyPct,
        bestStreak: summary.bestStreak,
        bonusPoints: summary.bonusPoints,
        durationMs: elapsedMsRef.current,
        itemResponses: finalResponses,
        endedReason: reason,
        isPreviewMode: sessionPreviewMode,
      };
      onComplete?.(completionResult);
    },
    [
      adaptation.adapted,
      activeTemplateKey,
      soundEnabled,
      handleAnnounce,
      t,
      activityId,
      sessionPreviewMode,
      onComplete,
    ]
  );

  // Sync audio mute state handled by outer GameShell wrapper

  // Timer tick when actively playing and not paused/blurred
  useEffect(() => {
    if (phase !== 'playing' || isPaused || isTabBlurred) {
      return;
    }

    const tickMs = 250;
    const interval = setInterval(() => {
      const nextElapsed = elapsedMsRef.current + tickMs;
      elapsedMsRef.current = nextElapsed;
      setElapsedMs(nextElapsed);

      if (effectiveSettings.timerMode === 'count_down') {
        const display = computeRemainingTime(
          'count_down',
          effectiveSettings.timerSeconds,
          nextElapsed
        );
        if (display.expired) {
          finishGame('time_up');
        }
      }
    }, tickMs);

    return () => clearInterval(interval);
  }, [
    phase,
    isPaused,
    isTabBlurred,
    effectiveSettings.timerMode,
    effectiveSettings.timerSeconds,
    finishGame,
  ]);

  // Anti-cheating tab-blur / window-blur listener
  useEffect(() => {
    if (phase !== 'playing' || !effectiveSettings.blurOnTabLeave) {
      return;
    }

    const triggerBlurPause = () => {
      setIsTabBlurred(true);
      setIsPaused(true);
      handleAnnounce(t('hud.pausedFocus'));
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerBlurPause();
      }
    };

    const handleWindowBlur = () => {
      triggerBlurPause();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [phase, effectiveSettings.blurOnTabLeave, handleAnnounce, t]);

  // Sync fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    playClick(soundEnabled);
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes / test jsdom
    }
  };

  const startSession = (preview: boolean) => {
    playClick(soundEnabled);
    endedRef.current = false;
    responsesRef.current = [];
    elapsedMsRef.current = 0;
    lastRecordElapsedRef.current = 0;
    livesRef.current = effectiveSettings.lives;

    setSessionPreviewMode(preview);
    setRunId((r) => r + 1);
    setCurrentIndex(0);
    setScore(0);
    setLivesRemaining(effectiveSettings.lives);
    setResponses([]);
    setElapsedMs(0);
    setIsPaused(false);
    setIsTabBlurred(false);
    setShowAnswersDrawer(false);
    setPhase('playing');
    handleAnnounce(
      preview ? t('announcements.previewStarted') : t('announcements.gameStarted')
    );
  };

  const handleResume = () => {
    playClick(soundEnabled);
    setIsPaused(false);
    setIsTabBlurred(false);
    handleAnnounce(t('announcements.resumed'));
  };

  const handlePause = () => {
    playClick(soundEnabled);
    setIsPaused(true);
    handleAnnounce(t('announcements.paused'));
  };

  const handleProgressChange = useCallback(
    (current: number, total: number, canNavigate: boolean) => {
      setProgressState((prev) => {
        if (
          prev.current === current &&
          prev.total === total &&
          prev.canNavigate === canNavigate
        ) {
          return prev;
        }
        return { current, total, canNavigate };
      });
    },
    []
  );

  const handleNavigate = useCallback(
    (nextIndex: number) => {
      setCurrentIndex(nextIndex);
      handleAnnounce(
        t('announcements.questionChanged', {
          current: nextIndex + 1,
          total: progressState.total,
        })
      );
    },
    [handleAnnounce, progressState.total, t]
  );

  const handleDeductLife = useCallback(() => {
    if (effectiveSettings.lives <= 0 || sessionPreviewMode) {
      return;
    }
    const nextLives = Math.max(0, livesRef.current - 1);
    livesRef.current = nextLives;
    setLivesRemaining(nextLives);
    if (shouldEndOnLives(effectiveSettings.lives, nextLives)) {
      finishGame('out_of_lives');
    }
  }, [effectiveSettings.lives, sessionPreviewMode, finishGame]);

  const handleRecordResponse = useCallback(
    (
      response: ItemResponseRecord,
      pointsDelta: number,
      deductLife = false
    ) => {
      const itemTimeMs =
        response.timeMs > 0
          ? response.timeMs
          : Math.max(0, elapsedMsRef.current - lastRecordElapsedRef.current);
      lastRecordElapsedRef.current = elapsedMsRef.current;

      const stampedResponse: ItemResponseRecord = {
        ...response,
        timeMs: itemTimeMs,
      };

      const existingIdx = responsesRef.current.findIndex(
        (r) => r.itemId === stampedResponse.itemId
      );
      const nextResponses =
        existingIdx === -1
          ? [...responsesRef.current, stampedResponse]
          : responsesRef.current.map((r, i) =>
              i === existingIdx ? stampedResponse : r
            );

      responsesRef.current = nextResponses;
      setResponses(nextResponses);
      if (pointsDelta > 0) {
        setScore((prev) => prev + pointsDelta);
      }

      if (deductLife && effectiveSettings.lives > 0 && !sessionPreviewMode) {
        const nextLives = Math.max(0, livesRef.current - 1);
        livesRef.current = nextLives;
        setLivesRemaining(nextLives);
        if (shouldEndOnLives(effectiveSettings.lives, nextLives)) {
          finishGame('out_of_lives', nextResponses);
        }
      }
    },
    [effectiveSettings.lives, sessionPreviewMode, finishGame]
  );

  const handleTemplateFinish = useCallback(
    (overrideResponses?: readonly ItemResponseRecord[]) => {
      finishGame('completed', overrideResponses);
    },
    [finishGame]
  );

  const timerDisplay = computeRemainingTime(
    effectiveSettings.timerMode,
    effectiveSettings.timerSeconds,
    elapsedMs
  );

  const templateDisplayName =
    locale === 'vi'
      ? templateMeta?.nameVi ?? activeTemplateKey
      : templateMeta?.nameEn ?? activeTemplateKey;

  const showAnswersAllowed =
    showAnswersAtEndOverride ?? effectiveSettings.showAnswersAtEnd;

  const totalItemsCount = adaptation.adapted
    ? getAdaptedTotalItems(adaptation.adapted)
    : responses.length;
  const endSummary = summarizeSession(
    responses,
    activeTemplateKey,
    totalItemsCount
  );

  const renderTemplateStage = () => {
    const adapted = adaptation.adapted;
    if (!adapted) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center">
          <p className="rounded-[8px] bg-white/95 p-4 text-sm font-semibold text-[#DC2626]">
            {adaptation.error}
          </p>
        </div>
      );
    }

    const commonProps = {
      settings: effectiveSettings,
      visualStyle,
      fontKey,
      isPreviewMode: sessionPreviewMode,
      soundEnabled,
      runId,
      currentIndex,
      onNavigate: handleNavigate,
      onProgressChange: handleProgressChange,
      onRecordResponse: handleRecordResponse,
      onDeductLife: handleDeductLife,
      onAnnounce: handleAnnounce,
      onFinishGame: handleTemplateFinish,
    };

    const instanceKey = `${activeTemplateKey}-${runId}`;

    switch (activeTemplateKey) {
      case 'match-up':
        return adapted.schemaType === 'PAIR_SET' ? (
          <DynamicMatchUpGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'quiz':
        return adapted.schemaType === 'QUESTION_SET' ? (
          <DynamicQuizGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'flash-cards':
        return adapted.schemaType === 'PAIR_SET' ||
          adapted.schemaType === 'ITEM_LIST' ? (
          <DynamicFlashCardsGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'speaking-cards':
        return adapted.schemaType === 'ITEM_LIST' ? (
          <DynamicSpeakingCardsGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'group-sort':
        return adapted.schemaType === 'GROUP_SET' ? (
          <DynamicGroupSortGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'complete-the-sentence':
        return adapted.schemaType === 'CLOZE_TEXT' ? (
          <DynamicCompleteSentenceGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'spin-the-wheel':
        return adapted.schemaType === 'ITEM_LIST' ? (
          <DynamicSpinWheelGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'unjumble':
        return adapted.schemaType === 'SENTENCE_LIST' ? (
          <DynamicUnjumbleGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'find-the-match':
        return adapted.schemaType === 'PAIR_SET' ? (
          <DynamicFindMatchGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'anagram':
        return adapted.schemaType === 'WORD_LIST' ? (
          <DynamicAnagramGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'gameshow-quiz':
        return adapted.schemaType === 'QUESTION_SET' ? (
          <DynamicGameshowQuizGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
      case 'open-the-box':
        return adapted.schemaType === 'ITEM_LIST' ||
          adapted.schemaType === 'QUESTION_SET' ? (
          <DynamicOpenTheBoxGame key={instanceKey} content={adapted} {...commonProps} />
        ) : null;
    }
  };

  return (
    <div
      ref={stageRef}
      data-testid="game-shell"
      data-phase={phase}
      className="relative w-full max-w-[958px] overflow-hidden rounded-[8px] shadow-sm"
    >
      {/* Screen-reader live region */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {announcement}
      </div>

      <div className="aspect-auto min-h-[420px] w-full sm:aspect-[16/9] sm:min-h-[520px]">
        <VisualStyleBackdrop
          visualStyle={visualStyle}
          fontKey={fontKey}
          className="rounded-[8px]"
        >
          {phase === 'loading' && (
            <StageLoadingSpinner label={t('hud.loading')} />
          )}

          {/* START SCREEN */}
          {phase === 'start' && (
            <div className="flex h-full w-full flex-col justify-between p-4 sm:p-6">
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    'inline-flex items-center rounded-full px-3 py-1 text-xs font-bold',
                    tokens.hudPillClass
                  )}
                >
                  {templateDisplayName}
                </span>
              </div>

              <div className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
                <div
                  className={cn(
                    'w-full p-5 sm:p-7',
                    tokens.surfaceCardClass,
                    tokens.cardRadiusClass
                  )}
                >
                  <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-3xl">
                    {title}
                  </h2>
                  {instruction ? (
                    <p className="mt-2 text-sm text-[#475569] sm:text-base">
                      {instruction}
                    </p>
                  ) : null}

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => startSession(true)}
                      data-testid="gameshell-preview-btn"
                      className="inline-flex min-h-[44px] min-w-[130px] items-center justify-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-white px-5 py-2.5 text-sm font-bold text-[#0F172A] shadow-xs transition hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
                    >
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      <span>{t('controls.preview')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startSession(false)}
                      data-testid="gameshell-play-btn"
                      className="inline-flex min-h-[44px] min-w-[150px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-6 py-2.5 text-base font-extrabold text-white shadow-sm transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] focus-visible:ring-offset-2"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>{t('controls.play')}</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onToggleSound}
                  data-testid="gameshell-start-audio-btn"
                  aria-label={
                    soundEnabled ? t('controls.soundOff') : t('controls.soundOn')
                  }
                  aria-pressed={!soundEnabled}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                    tokens.hudButtonClass
                  )}
                >
                  {soundEnabled ? (
                    <Volume2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen
                      ? t('controls.exitFullscreen')
                      : t('controls.fullscreen')
                  }
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                    tokens.hudButtonClass
                  )}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* PLAYING SCREEN */}
          {phase === 'playing' && (
            <div className="relative flex h-full w-full flex-col justify-between">
              {/* Top HUD */}
              <div className="flex items-center justify-between gap-2 px-3 pt-2.5 sm:px-4">
                <div className="flex items-center gap-2">
                  {effectiveSettings.timerMode !== 'none' && (
                    <div
                      data-testid="gameshell-timer"
                      aria-label={t('hud.time')}
                      className={cn(
                        'inline-flex min-h-[36px] items-center rounded-full px-3 py-1 font-mono text-sm font-extrabold',
                        tokens.hudPillClass
                      )}
                    >
                      {timerDisplay.formatted}
                    </div>
                  )}
                  {sessionPreviewMode && (
                    <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-bold text-[#92400E]">
                      {t('hud.previewBadge')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {effectiveSettings.lives > 0 && !sessionPreviewMode && (
                    <div
                      data-testid="gameshell-lives"
                      aria-label={t('hud.livesRemaining', {
                        count: livesRemaining,
                      })}
                      className={cn(
                        'inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1',
                        tokens.hudPillClass
                      )}
                    >
                      {Array.from({ length: effectiveSettings.lives }).map(
                        (_, idx) => {
                          const alive = idx < livesRemaining;
                          return (
                            <Heart
                              key={idx}
                              className={cn(
                                'h-4 w-4',
                                alive
                                  ? 'fill-[#EF4444] text-[#EF4444]'
                                  : 'text-[#94A3B8] opacity-40'
                              )}
                              aria-hidden="true"
                            />
                          );
                        }
                      )}
                    </div>
                  )}

                  <div
                    data-testid="gameshell-score"
                    aria-label={t('hud.score')}
                    className={cn(
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold',
                      tokens.hudPillClass
                    )}
                  >
                    <Check
                      className="h-4 w-4 text-[#16A34A]"
                      aria-hidden="true"
                    />
                    <span>{score}</span>
                  </div>
                </div>
              </div>

              {/* Active Game Content Stage */}
              <div
                className={cn(
                  'min-h-0 flex-1 py-1 transition-[filter] duration-200',
                  (isPaused || isTabBlurred) && 'pointer-events-none select-none blur-md'
                )}
              >
                {renderTemplateStage()}
              </div>

              {/* Bottom Controls HUD */}
              <div className="flex items-center justify-between gap-2 px-3 pb-2.5 sm:px-4">
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label={t('controls.pause')}
                  data-testid="gameshell-pause-btn"
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                    tokens.hudButtonClass
                  )}
                >
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t('controls.pause')}</span>
                </button>

                {/* Bottom-center < 1 of N > */}
                <div className="flex items-center gap-1">
                  {progressState.canNavigate && (
                    <button
                      type="button"
                      onClick={() =>
                        handleNavigate(Math.max(0, currentIndex - 1))
                      }
                      disabled={currentIndex <= 0}
                      aria-label={t('controls.previous')}
                      className={cn(
                        'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-40',
                        tokens.hudButtonClass
                      )}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  <span
                    data-testid="gameshell-progress"
                    className={cn(
                      'inline-flex min-h-[36px] items-center rounded-full px-3 py-1 text-xs font-bold',
                      tokens.hudPillClass
                    )}
                  >
                    {t('hud.questionOf', {
                      current: progressState.current,
                      total: Math.max(1, progressState.total),
                    })}
                  </span>

                  {progressState.canNavigate && (
                    <button
                      type="button"
                      onClick={() =>
                        handleNavigate(
                          Math.min(progressState.total - 1, currentIndex + 1)
                        )
                      }
                      disabled={currentIndex >= progressState.total - 1}
                      aria-label={t('controls.next')}
                      className={cn(
                        'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2] disabled:opacity-40',
                        tokens.hudButtonClass
                      )}
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleSound}
                    aria-label={
                      soundEnabled
                        ? t('controls.soundOff')
                        : t('controls.soundOn')
                    }
                    aria-pressed={!soundEnabled}
                    data-testid="gameshell-audio-btn"
                    className={cn(
                      'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                      tokens.hudButtonClass
                    )}
                  >
                    {soundEnabled ? (
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <VolumeX className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={
                      isFullscreen
                        ? t('controls.exitFullscreen')
                        : t('controls.fullscreen')
                    }
                    data-testid="gameshell-fullscreen-btn"
                    className={cn(
                      'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[6px] p-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]',
                      tokens.hudButtonClass
                    )}
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Pause / Anti-cheat Blur Overlay */}
              {(isPaused || isTabBlurred) && (
                <div
                  role="dialog"
                  aria-modal="true"
                  data-testid="gameshell-pause-overlay"
                  className="absolute inset-0 z-40 flex items-center justify-center bg-[#0F172A]/65 p-4 backdrop-blur-sm"
                >
                  <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-[12px] border border-[#CBD5E1] bg-white p-6 text-center text-[#0F172A] shadow-xl">
                    <Pause className="h-9 w-9 text-[#03ABF2]" aria-hidden="true" />
                    <h3 className="text-lg font-extrabold">
                      {isTabBlurred
                        ? t('hud.pausedFocus')
                        : t('hud.pausedTitle')}
                    </h3>
                    <p className="text-sm text-[#475569]">
                      {t('hud.pausedHint')}
                    </p>
                    <button
                      type="button"
                      onClick={handleResume}
                      data-testid="gameshell-resume-btn"
                      className="mt-1 inline-flex min-h-[44px] min-w-[150px] items-center justify-center gap-2 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-extrabold text-white transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>{t('controls.resume')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* END SCREEN */}
          {phase === 'end' && (
            <div className="flex h-full w-full flex-col items-center justify-center overflow-y-auto p-4 sm:p-6">
              <div
                className={cn(
                  'flex w-full max-w-lg flex-col items-center gap-4 p-5 text-center sm:p-6',
                  tokens.surfaceCardClass,
                  tokens.cardRadiusClass
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E0F2FE] text-[#0284C7]">
                  <Award className="h-7 w-7" aria-hidden="true" />
                </div>

                <div>
                  <h2 className="text-xl font-extrabold text-[#0F172A] sm:text-2xl">
                    {sessionPreviewMode
                      ? t('end.previewComplete')
                      : endedReason === 'out_of_lives'
                        ? t('end.outOfLives')
                        : endedReason === 'time_up'
                          ? t('end.timeUp')
                          : t('end.completed')}
                  </h2>
                  <p className="text-sm font-medium text-[#475569]">{title}</p>
                </div>

                {/* Metrics Grid */}
                <div className="grid w-full grid-cols-3 gap-2 rounded-[8px] bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-[#64748B]">
                      {t('end.yourScore')}
                    </span>
                    <span
                      data-testid="end-score"
                      className="text-lg font-extrabold text-[#0F172A]"
                    >
                      {endSummary.score}/{endSummary.maxScore}
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-[#64748B]">
                      {t('end.accuracy')}
                    </span>
                    <span className="text-lg font-extrabold text-[#16A34A]">
                      {endSummary.accuracyPct}%
                    </span>
                  </div>

                  <div className="flex flex-col">
                    <span className="text-xs font-semibold text-[#64748B]">
                      {t('end.timeElapsed')}
                    </span>
                    <span className="font-mono text-lg font-extrabold text-[#0F172A]">
                      {formatClockSeconds(Math.floor(elapsedMs / 1000))}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {showAnswersAllowed && responses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick(soundEnabled);
                        setShowAnswersDrawer((v) => !v);
                      }}
                      data-testid="end-show-answers-btn"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-bold text-[#0F172A] transition hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
                    >
                      <span>
                        {showAnswersDrawer
                          ? t('controls.hideAnswers')
                          : t('controls.showAnswers')}
                      </span>
                    </button>
                  )}

                  {templateMeta?.supportsLeaderboard && onViewLeaderboard && (
                    <button
                      type="button"
                      onClick={() => {
                        playClick(soundEnabled);
                        onViewLeaderboard();
                      }}
                      data-testid="end-leaderboard-btn"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-bold text-[#0F172A] transition hover:bg-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
                    >
                      <Trophy className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                      <span>{t('controls.leaderboard')}</span>
                    </button>
                  )}

                  {allowRestart && (
                    <button
                      type="button"
                      onClick={() => startSession(sessionPreviewMode)}
                      data-testid="end-restart-btn"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] bg-[#03ABF2] px-5 py-2 text-sm font-extrabold text-white transition hover:bg-[#0295D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#03ABF2]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>{t('controls.startAgain')}</span>
                    </button>
                  )}
                </div>

                {/* Answer Review List */}
                {showAnswersDrawer && responses.length > 0 && (
                  <div
                    data-testid="end-answers-review"
                    className="mt-1 max-h-40 w-full divide-y divide-[#E2E8F0] overflow-y-auto rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] text-left"
                  >
                    {responses.map((resp, idx) => (
                      <div
                        key={`${resp.itemId}-${idx}`}
                        className="flex items-start justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-[#0F172A]">
                            {resp.promptText || `#${idx + 1}`}
                          </p>
                          <p className="text-[#475569]">
                            {t('end.yourAnswer')}:{' '}
                            <span className="font-semibold">
                              {resp.actualText || t('end.noAnswer')}
                            </span>
                            {!resp.isCorrect && resp.expectedText ? (
                              <>
                                {' · '}
                                {t('end.expectedAnswer')}:{' '}
                                <span className="font-semibold text-[#15803D]">
                                  {resp.expectedText}
                                </span>
                              </>
                            ) : null}
                          </p>
                        </div>
                        {resp.isCorrect ? (
                          <Check
                            className="h-4 w-4 shrink-0 text-[#16A34A]"
                            aria-label={t('end.correctLabel')}
                          />
                        ) : (
                          <X
                            className="h-4 w-4 shrink-0 text-[#DC2626]"
                            aria-label={t('end.incorrectLabel')}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </VisualStyleBackdrop>
      </div>
    </div>
  );
}
