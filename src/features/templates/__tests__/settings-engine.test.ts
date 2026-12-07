import { describe, expect, it } from 'vitest';
import { ActivitySettingsSchema } from '../schemas';
import {
  applyOptionShuffle,
  applyQuestionShuffle,
  computeRemainingTime,
  formatOptionLabel,
  mulberry32,
  resolveEffectiveSettings,
  shouldEndOnLives,
} from '../settings-engine';

describe('settings-engine', () => {
  it('produces reproducible sequences with mulberry32', () => {
    const a = mulberry32(12345);
    const b = mulberry32(12345);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('shuffles questions and options only when flags are enabled', () => {
    const items = ['q1', 'q2', 'q3', 'q4', 'q5'];
    expect(applyQuestionShuffle(items, { shuffleQuestions: false }, 7)).toEqual(items);

    const shuffled = applyQuestionShuffle(items, { shuffleQuestions: true }, 7);
    expect(shuffled).toHaveLength(items.length);
    expect(shuffled).not.toEqual(items);
    expect([...shuffled].sort()).toEqual([...items].sort());

    const options = ['o1', 'o2', 'o3', 'o4'];
    expect(applyOptionShuffle(options, { shuffleOptions: false }, 9)).toEqual(options);
    expect(applyOptionShuffle(options, { shuffleOptions: true }, 9)).toEqual(
      applyOptionShuffle(options, { shuffleOptions: true }, 9)
    );
  });

  it('formats option labels as letters A-F or empty string', () => {
    expect(formatOptionLabel(0, 'letters')).toBe('A');
    expect(formatOptionLabel(3, 'letters')).toBe('D');
    expect(formatOptionLabel(5, 'letters')).toBe('F');
    expect(formatOptionLabel(6, 'letters')).toBe('');
    expect(formatOptionLabel(0, 'none')).toBe('');
  });

  it('computes timer displays for none, count_up, and count_down', () => {
    expect(computeRemainingTime('none', 300, 15_000)).toEqual({
      remainingSeconds: 0,
      elapsedSeconds: 15,
      expired: false,
      formatted: '',
    });

    expect(computeRemainingTime('count_up', 300, 65_500)).toEqual({
      remainingSeconds: 65,
      elapsedSeconds: 65,
      expired: false,
      formatted: '1:05',
    });

    expect(computeRemainingTime('count_down', 90, 25_000)).toEqual({
      remainingSeconds: 65,
      elapsedSeconds: 25,
      expired: false,
      formatted: '1:05',
    });

    expect(computeRemainingTime('count_down', 30, 45_000)).toEqual({
      remainingSeconds: 0,
      elapsedSeconds: 45,
      expired: true,
      formatted: '0:00',
    });
  });

  it('checks lives termination accurately', () => {
    expect(shouldEndOnLives(0, 0)).toBe(false);
    expect(shouldEndOnLives(3, 1)).toBe(false);
    expect(shouldEndOnLives(3, 0)).toBe(true);
  });

  it('resolves effective settings cleanly for scored vs classroom templates', () => {
    const raw = ActivitySettingsSchema.parse({
      lives: 3,
      allowSingleRetry: true,
      timerMode: 'count_down',
      timerSeconds: 120,
    });

    const quizSettings = resolveEffectiveSettings(raw, 'quiz');
    expect(quizSettings.lives).toBe(3);
    expect(quizSettings.allowSingleRetry).toBe(true);

    const wheelSettings = resolveEffectiveSettings(raw, 'spin-the-wheel');
    expect(wheelSettings.lives).toBe(0);
    expect(wheelSettings.allowSingleRetry).toBe(false);
  });
});
