import { describe, expect, it } from 'vitest';
import { BRAND } from '../brand';
import { cn, formatCurrencyVND, formatDate, slugify } from '@/lib/utils';

describe('BRAND configuration', () => {
  it('exposes LessonPlay identity without disallowed references', () => {
    expect(BRAND.name).toBe('LessonPlay');
    expect(BRAND.oembedProviderName).toBe('LessonPlay');
    expect(JSON.stringify(BRAND).toLowerCase()).not.toContain('wordwall');
  });
});

describe('lib/utils helpers', () => {
  it('merges class names cleanly with cn', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });

  it('slugifies Vietnamese and English titles safely', () => {
    expect(slugify('Động vật hoang dã & Thực vật!')).toBe(
      'dong-vat-hoang-da-thuc-vat'
    );
    expect(slugify('   ')).toBe('activity');
  });

  it('formats dates and VND currency consistently', () => {
    expect(formatDate('2026-12-07T00:00:00Z', 'vi')).toContain('2026');
    expect(formatCurrencyVND(99000)).toContain('99.000');
  });
});
