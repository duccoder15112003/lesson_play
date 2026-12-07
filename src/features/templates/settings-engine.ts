import { getTemplateByKey } from './registry';
import {
  ActivitySettings,
  ActivitySettingsSchema,
  OptionLabelMode,
  TimerMode,
} from './schemas';

/**
 * Deterministic 32-bit PRNG (Mulberry32) for reproducible shuffling in tests & previews.
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithSeed<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  const rng = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = copy[i];
    const target = copy[j];
    if (current !== undefined && target !== undefined) {
      copy[i] = target;
      copy[j] = current;
    }
  }
  return copy;
}

export function applyQuestionShuffle<T>(
  items: readonly T[],
  settings: Pick<ActivitySettings, 'shuffleQuestions'>,
  seed = 1
): T[] {
  if (!settings.shuffleQuestions) {
    return [...items];
  }
  return shuffleWithSeed(items, seed);
}

export function applyOptionShuffle<T>(
  options: readonly T[],
  settings: Pick<ActivitySettings, 'shuffleOptions'>,
  seed = 1
): T[] {
  if (!settings.shuffleOptions) {
    return [...options];
  }
  return shuffleWithSeed(options, seed);
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export function formatOptionLabel(index: number, mode: OptionLabelMode): string {
  if (mode === 'none') {
    return '';
  }
  if (index < 0 || index >= OPTION_LETTERS.length) {
    return '';
  }
  return OPTION_LETTERS[index] ?? '';
}

export interface TimeDisplayState {
  remainingSeconds: number;
  elapsedSeconds: number;
  expired: boolean;
  formatted: string;
}

export function formatClockSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export function computeRemainingTime(
  timerMode: TimerMode,
  timerSeconds: number,
  elapsedMs: number
): TimeDisplayState {
  const safeElapsedMs = Math.max(0, elapsedMs);
  const elapsedSeconds = Math.floor(safeElapsedMs / 1000);

  if (timerMode === 'none') {
    return {
      remainingSeconds: 0,
      elapsedSeconds,
      expired: false,
      formatted: '',
    };
  }

  if (timerMode === 'count_up') {
    return {
      remainingSeconds: elapsedSeconds,
      elapsedSeconds,
      expired: false,
      formatted: formatClockSeconds(elapsedSeconds),
    };
  }

  const remainingSeconds = Math.max(0, timerSeconds - elapsedSeconds);
  return {
    remainingSeconds,
    elapsedSeconds,
    expired: remainingSeconds === 0,
    formatted: formatClockSeconds(remainingSeconds),
  };
}

export function shouldEndOnLives(
  livesSetting: number,
  remainingLives: number
): boolean {
  if (livesSetting <= 0) {
    return false;
  }
  return remainingLives <= 0;
}

/**
 * Normalizes activity settings against defaults and template capabilities.
 * Classroom-presentation tools (spin-the-wheel, speaking-cards, flash-cards)
 * do not enforce limited lives or end-screen answer sheets by default.
 */
export function resolveEffectiveSettings(
  rawSettings: Partial<ActivitySettings> | undefined,
  templateKey: string
): ActivitySettings {
  const parsed = ActivitySettingsSchema.parse(rawSettings ?? {});
  const template = getTemplateByKey(templateKey);

  if (!template) {
    return parsed;
  }

  if (!template.supportsAssignment) {
    return {
      ...parsed,
      lives: 0,
      allowSingleRetry: false,
    };
  }

  return parsed;
}
