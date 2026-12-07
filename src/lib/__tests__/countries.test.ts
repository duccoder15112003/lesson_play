import { describe, expect, it } from 'vitest';
import {
  COUNTRIES,
  detectDefaultCountryCode,
  getCountryByCode,
} from '../countries';

describe('countries catalog and region detection', () => {
  it('contains exactly 103 unique countries with flags and bilingual names', () => {
    expect(COUNTRIES).toHaveLength(103);
    const codes = new Set(COUNTRIES.map((c) => c.code));
    expect(codes.size).toBe(103);

    const vn = getCountryByCode('vn');
    expect(vn).toEqual({
      code: 'VN',
      flag: '🇻🇳',
      nameEn: 'Vietnam',
      nameVi: 'Việt Nam',
    });
  });

  it('deterministically detects default country code from timezone and locale hints', () => {
    expect(
      detectDefaultCountryCode({ timeZone: 'Asia/Ho_Chi_Minh', locale: 'en' })
    ).toBe('VN');
    expect(
      detectDefaultCountryCode({ timeZone: 'America/New_York', locale: 'en-US' })
    ).toBe('US');
    expect(
      detectDefaultCountryCode({ navigatorLanguage: 'en-GB' })
    ).toBe('GB');
    expect(
      detectDefaultCountryCode({ locale: 'vi' })
    ).toBe('VN');
    expect(detectDefaultCountryCode({})).toBe('VN');
  });
});
