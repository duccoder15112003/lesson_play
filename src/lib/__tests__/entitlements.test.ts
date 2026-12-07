import { describe, expect, it } from 'vitest';
import {
  BASIC_ACTIVITY_QUOTA,
  can,
  hasAdvancedSettings,
} from '../entitlements';
import { createProblemDetails, problemResponse } from '../problem-details';
import {
  isAudioMuted,
  playClick,
  playCorrect,
  playReveal,
  playSpinTick,
  playWin,
  playWrong,
  setAudioMuted,
} from '../audio/synth';

describe('entitlements engine', () => {
  it('allows public guest actions and requires free login only for write and AI actions', () => {
    expect(can('guest', 'activity:create')).toEqual({
      allowed: false,
      reason: 'LOGIN_REQUIRED',
    });
    expect(can('guest', 'activity:fork')).toEqual({
      allowed: false,
      reason: 'LOGIN_REQUIRED',
    });
    expect(can('guest', 'activity:assign')).toEqual({
      allowed: false,
      reason: 'LOGIN_REQUIRED',
    });
    expect(can('guest', 'ai:generate')).toEqual({
      allowed: false,
      reason: 'LOGIN_REQUIRED',
    });
    expect(can('guest', 'activity:change_style')).toEqual({ allowed: true });
    expect(can('guest', 'community:search')).toEqual({ allowed: true });
    expect(can('guest', 'activity:print')).toEqual({ allowed: true });
    expect(can('guest', 'activity:configure_advanced_settings')).toEqual({
      allowed: true,
    });
    expect(can('guest', 'activity:embed')).toEqual({ allowed: true });
  });

  it('grants every authenticated account unlimited activities and all features without subscription gating', () => {
    expect(BASIC_ACTIVITY_QUOTA).toBe(Number.POSITIVE_INFINITY);
    for (const plan of ['basic', 'standard', 'pro', 'school'] as const) {
      expect(can(plan, 'activity:create', { currentActivityCount: 500 })).toEqual({
        allowed: true,
      });
      expect(can(plan, 'activity:fork', { currentActivityCount: 500 })).toEqual({
        allowed: true,
      });
      expect(can(plan, 'activity:use_template', { templateTier: 'basic' })).toEqual({
        allowed: true,
      });
      expect(can(plan, 'activity:use_template', { templateTier: 'pro' })).toEqual({
        allowed: true,
      });
      expect(can(plan, 'activity:assign')).toEqual({ allowed: true });
      expect(can(plan, 'activity:embed')).toEqual({ allowed: true });
      expect(can(plan, 'activity:change_style')).toEqual({ allowed: true });
      expect(can(plan, 'community:search')).toEqual({ allowed: true });
      expect(can(plan, 'activity:print')).toEqual({ allowed: true });
      expect(can(plan, 'ai:generate')).toEqual({ allowed: true });
      expect(can(plan, 'activity:configure_advanced_settings')).toEqual({
        allowed: true,
      });
    }
  });

  it('detects advanced settings requiring Standard+', () => {
    expect(hasAdvancedSettings({ timerMode: 'count_up', blurOnTabLeave: false, lives: 0 })).toBe(false);
    expect(hasAdvancedSettings({ timerMode: 'count_down' })).toBe(true);
    expect(hasAdvancedSettings({ blurOnTabLeave: true })).toBe(true);
    expect(hasAdvancedSettings({ lives: 3 })).toBe(true);
  });
});

describe('RFC 9457 Problem Details helper', () => {
  it('creates problem+json response with LessonPlay URI', async () => {
    const details = createProblemDetails({
      slug: 'quota-exceeded',
      title: 'Activity quota exceeded',
      status: 403,
      detail: 'Basic accounts can create up to 3 activities.',
      code: 'QUOTA_EXCEEDED',
    });

    expect(details.type).toBe('https://lessonplay.app/problems/quota-exceeded');

    const res = problemResponse({
      slug: 'quota-exceeded',
      title: 'Activity quota exceeded',
      status: 403,
      detail: 'Basic accounts can create up to 3 activities.',
      code: 'QUOTA_EXCEEDED',
    });

    expect(res.status).toBe(403);
    expect(res.headers.get('Content-Type')).toContain('application/problem+json');
    const json = (await res.json()) as { code: string; status: number };
    expect(json.code).toBe('QUOTA_EXCEEDED');
    expect(json.status).toBe(403);
  });
});

describe('Web Audio synth', () => {
  it('safely no-ops in headless/jsdom/muted environments without throwing', () => {
    setAudioMuted(false);
    expect(isAudioMuted()).toBe(false);
    expect(() => {
      playClick();
      playCorrect();
      playWrong();
      playSpinTick();
      playReveal();
      playWin();
    }).not.toThrow();

    setAudioMuted(true);
    expect(isAudioMuted()).toBe(true);
    expect(() => playCorrect(true)).not.toThrow();
    setAudioMuted(false);
  });
});
