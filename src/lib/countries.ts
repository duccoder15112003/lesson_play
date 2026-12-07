export interface CountryInfo {
  code: string;
  flag: string;
  nameEn: string;
  nameVi: string;
}

export const COUNTRIES: readonly CountryInfo[] = [
  { code: 'VN', flag: '🇻🇳', nameEn: 'Vietnam', nameVi: 'Việt Nam' },
  { code: 'US', flag: '🇺🇸', nameEn: 'United States', nameVi: 'Hoa Kỳ' },
  { code: 'GB', flag: '🇬🇧', nameEn: 'United Kingdom', nameVi: 'Vương quốc Anh' },
  { code: 'AU', flag: '🇦🇺', nameEn: 'Australia', nameVi: 'Úc' },
  { code: 'CA', flag: '🇨🇦', nameEn: 'Canada', nameVi: 'Canada' },
  { code: 'SG', flag: '🇸🇬', nameEn: 'Singapore', nameVi: 'Singapore' },
  { code: 'JP', flag: '🇯🇵', nameEn: 'Japan', nameVi: 'Nhật Bản' },
  { code: 'KR', flag: '🇰🇷', nameEn: 'South Korea', nameVi: 'Hàn Quốc' },
  { code: 'AF', flag: '🇦🇫', nameEn: 'Afghanistan', nameVi: 'Afghanistan' },
  { code: 'AL', flag: '🇦🇱', nameEn: 'Albania', nameVi: 'Albania' },
  { code: 'DZ', flag: '🇩🇿', nameEn: 'Algeria', nameVi: 'Algeria' },
  { code: 'AR', flag: '🇦🇷', nameEn: 'Argentina', nameVi: 'Argentina' },
  { code: 'AM', flag: '🇦🇲', nameEn: 'Armenia', nameVi: 'Armenia' },
  { code: 'AT', flag: '🇦🇹', nameEn: 'Austria', nameVi: 'Áo' },
  { code: 'AZ', flag: '🇦🇿', nameEn: 'Azerbaijan', nameVi: 'Azerbaijan' },
  { code: 'BH', flag: '🇧🇭', nameEn: 'Bahrain', nameVi: 'Bahrain' },
  { code: 'BD', flag: '🇧🇩', nameEn: 'Bangladesh', nameVi: 'Bangladesh' },
  { code: 'BY', flag: '🇧🇾', nameEn: 'Belarus', nameVi: 'Belarus' },
  { code: 'BE', flag: '🇧🇪', nameEn: 'Belgium', nameVi: 'Bỉ' },
  { code: 'BO', flag: '🇧🇴', nameEn: 'Bolivia', nameVi: 'Bolivia' },
  { code: 'BA', flag: '🇧🇦', nameEn: 'Bosnia and Herzegovina', nameVi: 'Bosnia và Herzegovina' },
  { code: 'BR', flag: '🇧🇷', nameEn: 'Brazil', nameVi: 'Brazil' },
  { code: 'BN', flag: '🇧🇳', nameEn: 'Brunei', nameVi: 'Brunei' },
  { code: 'BG', flag: '🇧🇬', nameEn: 'Bulgaria', nameVi: 'Bulgaria' },
  { code: 'KH', flag: '🇰🇭', nameEn: 'Cambodia', nameVi: 'Campuchia' },
  { code: 'CM', flag: '🇨🇲', nameEn: 'Cameroon', nameVi: 'Cameroon' },
  { code: 'CL', flag: '🇨🇱', nameEn: 'Chile', nameVi: 'Chile' },
  { code: 'CN', flag: '🇨🇳', nameEn: 'China', nameVi: 'Trung Quốc' },
  { code: 'CO', flag: '🇨🇴', nameEn: 'Colombia', nameVi: 'Colombia' },
  { code: 'CR', flag: '🇨🇷', nameEn: 'Costa Rica', nameVi: 'Costa Rica' },
  { code: 'HR', flag: '🇭🇷', nameEn: 'Croatia', nameVi: 'Croatia' },
  { code: 'CY', flag: '🇨🇾', nameEn: 'Cyprus', nameVi: 'Síp' },
  { code: 'CZ', flag: '🇨🇿', nameEn: 'Czechia', nameVi: 'Séc' },
  { code: 'DK', flag: '🇩🇰', nameEn: 'Denmark', nameVi: 'Đan Mạch' },
  { code: 'DO', flag: '🇩🇴', nameEn: 'Dominican Republic', nameVi: 'Cộng hòa Dominica' },
  { code: 'EC', flag: '🇪🇨', nameEn: 'Ecuador', nameVi: 'Ecuador' },
  { code: 'EG', flag: '🇪🇬', nameEn: 'Egypt', nameVi: 'Ai Cập' },
  { code: 'EE', flag: '🇪🇪', nameEn: 'Estonia', nameVi: 'Estonia' },
  { code: 'ET', flag: '🇪🇹', nameEn: 'Ethiopia', nameVi: 'Ethiopia' },
  { code: 'FI', flag: '🇫🇮', nameEn: 'Finland', nameVi: 'Phần Lan' },
  { code: 'FR', flag: '🇫🇷', nameEn: 'France', nameVi: 'Pháp' },
  { code: 'GE', flag: '🇬🇪', nameEn: 'Georgia', nameVi: 'Gruzia' },
  { code: 'DE', flag: '🇩🇪', nameEn: 'Germany', nameVi: 'Đức' },
  { code: 'GH', flag: '🇬🇭', nameEn: 'Ghana', nameVi: 'Ghana' },
  { code: 'GR', flag: '🇬🇷', nameEn: 'Greece', nameVi: 'Hy Lạp' },
  { code: 'GT', flag: '🇬🇹', nameEn: 'Guatemala', nameVi: 'Guatemala' },
  { code: 'HK', flag: '🇭🇰', nameEn: 'Hong Kong', nameVi: 'Hồng Kông' },
  { code: 'HU', flag: '🇭🇺', nameEn: 'Hungary', nameVi: 'Hungary' },
  { code: 'IS', flag: '🇮🇸', nameEn: 'Iceland', nameVi: 'Iceland' },
  { code: 'IN', flag: '🇮🇳', nameEn: 'India', nameVi: 'Ấn Độ' },
  { code: 'ID', flag: '🇮🇩', nameEn: 'Indonesia', nameVi: 'Indonesia' },
  { code: 'IE', flag: '🇮🇪', nameEn: 'Ireland', nameVi: 'Ireland' },
  { code: 'IL', flag: '🇮🇱', nameEn: 'Israel', nameVi: 'Israel' },
  { code: 'IT', flag: '🇮🇹', nameEn: 'Italy', nameVi: 'Ý' },
  { code: 'JM', flag: '🇯🇲', nameEn: 'Jamaica', nameVi: 'Jamaica' },
  { code: 'JO', flag: '🇯🇴', nameEn: 'Jordan', nameVi: 'Jordan' },
  { code: 'KZ', flag: '🇰🇿', nameEn: 'Kazakhstan', nameVi: 'Kazakhstan' },
  { code: 'KE', flag: '🇰🇪', nameEn: 'Kenya', nameVi: 'Kenya' },
  { code: 'KW', flag: '🇰🇼', nameEn: 'Kuwait', nameVi: 'Kuwait' },
  { code: 'LA', flag: '🇱🇦', nameEn: 'Laos', nameVi: 'Lào' },
  { code: 'LV', flag: '🇱🇻', nameEn: 'Latvia', nameVi: 'Latvia' },
  { code: 'LB', flag: '🇱🇧', nameEn: 'Lebanon', nameVi: 'Li-băng' },
  { code: 'LT', flag: '🇱🇹', nameEn: 'Lithuania', nameVi: 'Litva' },
  { code: 'LU', flag: '🇱🇺', nameEn: 'Luxembourg', nameVi: 'Luxembourg' },
  { code: 'MY', flag: '🇲🇾', nameEn: 'Malaysia', nameVi: 'Malaysia' },
  { code: 'MT', flag: '🇲🇹', nameEn: 'Malta', nameVi: 'Malta' },
  { code: 'MX', flag: '🇲🇽', nameEn: 'Mexico', nameVi: 'Mexico' },
  { code: 'MA', flag: '🇲🇦', nameEn: 'Morocco', nameVi: 'Ma-rốc' },
  { code: 'MM', flag: '🇲🇲', nameEn: 'Myanmar', nameVi: 'Myanmar' },
  { code: 'NP', flag: '🇳🇵', nameEn: 'Nepal', nameVi: 'Nepal' },
  { code: 'NL', flag: '🇳🇱', nameEn: 'Netherlands', nameVi: 'Hà Lan' },
  { code: 'NZ', flag: '🇳🇿', nameEn: 'New Zealand', nameVi: 'New Zealand' },
  { code: 'NG', flag: '🇳🇬', nameEn: 'Nigeria', nameVi: 'Nigeria' },
  { code: 'NO', flag: '🇳🇴', nameEn: 'Norway', nameVi: 'Na Uy' },
  { code: 'OM', flag: '🇴🇲', nameEn: 'Oman', nameVi: 'Oman' },
  { code: 'PK', flag: '🇵🇰', nameEn: 'Pakistan', nameVi: 'Pakistan' },
  { code: 'PA', flag: '🇵🇦', nameEn: 'Panama', nameVi: 'Panama' },
  { code: 'PE', flag: '🇵🇪', nameEn: 'Peru', nameVi: 'Peru' },
  { code: 'PH', flag: '🇵🇭', nameEn: 'Philippines', nameVi: 'Philippines' },
  { code: 'PL', flag: '🇵🇱', nameEn: 'Poland', nameVi: 'Ba Lan' },
  { code: 'PT', flag: '🇵🇹', nameEn: 'Portugal', nameVi: 'Bồ Đào Nha' },
  { code: 'QA', flag: '🇶🇦', nameEn: 'Qatar', nameVi: 'Qatar' },
  { code: 'RO', flag: '🇷🇴', nameEn: 'Romania', nameVi: 'Romania' },
  { code: 'SA', flag: '🇸🇦', nameEn: 'Saudi Arabia', nameVi: 'Ả Rập Xê Út' },
  { code: 'RS', flag: '🇷🇸', nameEn: 'Serbia', nameVi: 'Serbia' },
  { code: 'SK', flag: '🇸🇰', nameEn: 'Slovakia', nameVi: 'Slovakia' },
  { code: 'SI', flag: '🇸🇮', nameEn: 'Slovenia', nameVi: 'Slovenia' },
  { code: 'ZA', flag: '🇿🇦', nameEn: 'South Africa', nameVi: 'Nam Phi' },
  { code: 'ES', flag: '🇪🇸', nameEn: 'Spain', nameVi: 'Tây Ban Nha' },
  { code: 'LK', flag: '🇱🇰', nameEn: 'Sri Lanka', nameVi: 'Sri Lanka' },
  { code: 'SE', flag: '🇸🇪', nameEn: 'Sweden', nameVi: 'Thụy Điển' },
  { code: 'CH', flag: '🇨🇭', nameEn: 'Switzerland', nameVi: 'Thụy Sĩ' },
  { code: 'TW', flag: '🇹🇼', nameEn: 'Taiwan', nameVi: 'Đài Loan' },
  { code: 'TH', flag: '🇹🇭', nameEn: 'Thailand', nameVi: 'Thái Lan' },
  { code: 'TN', flag: '🇹🇳', nameEn: 'Tunisia', nameVi: 'Tunisia' },
  { code: 'TR', flag: '🇹🇷', nameEn: 'Turkey', nameVi: 'Thổ Nhĩ Kỳ' },
  { code: 'UA', flag: '🇺🇦', nameEn: 'Ukraine', nameVi: 'Ukraina' },
  { code: 'AE', flag: '🇦🇪', nameEn: 'United Arab Emirates', nameVi: 'Các Tiểu vương quốc Ả Rập Thống nhất' },
  { code: 'UY', flag: '🇺🇾', nameEn: 'Uruguay', nameVi: 'Uruguay' },
  { code: 'UZ', flag: '🇺🇿', nameEn: 'Uzbekistan', nameVi: 'Uzbekistan' },
  { code: 'VE', flag: '🇻🇪', nameEn: 'Venezuela', nameVi: 'Venezuela' },
  { code: 'ZM', flag: '🇿🇲', nameEn: 'Zambia', nameVi: 'Zambia' },
  { code: 'ZW', flag: '🇿🇼', nameEn: 'Zimbabwe', nameVi: 'Zimbabwe' },
] as const;

const COUNTRY_CODE_SET = new Set(COUNTRIES.map((c) => c.code));

const TIMEZONE_TO_COUNTRY: Readonly<Record<string, string>> = {
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Hanoi': 'VN',
  'Asia/Singapore': 'SG',
  'Asia/Bangkok': 'TH',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Manila': 'PH',
  'Asia/Jakarta': 'ID',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Phnom_Penh': 'KH',
  'Asia/Vientiane': 'LA',
  'Asia/Taipei': 'TW',
  'Asia/Hong_Kong': 'HK',
  'Asia/Shanghai': 'CN',
  'Asia/Kolkata': 'IN',
  'Asia/Dubai': 'AE',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Europe/Warsaw': 'PL',
  'Europe/Amsterdam': 'NL',
  'Europe/Stockholm': 'SE',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Pacific/Auckland': 'NZ',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Sao_Paulo': 'BR',
  'America/Mexico_City': 'MX',
};

export interface CountryDetectionHints {
  locale?: string;
  timeZone?: string;
  navigatorLanguage?: string;
}

export function getCountryByCode(code: string): CountryInfo | undefined {
  const upper = code.trim().toUpperCase();
  return COUNTRIES.find((c) => c.code === upper);
}

/**
 * Deterministically detects a default country code from browser/request hints
 * without performing any external IP-geolocation network requests.
 */
export function detectDefaultCountryCode(hints: CountryDetectionHints = {}): string {
  if (hints.timeZone) {
    const mapped = TIMEZONE_TO_COUNTRY[hints.timeZone.trim()];
    if (mapped && COUNTRY_CODE_SET.has(mapped)) {
      return mapped;
    }
  }

  const langCandidates = [hints.navigatorLanguage, hints.locale].filter(
    (v): v is string => typeof v === 'string' && v.trim().length > 0
  );

  for (const candidate of langCandidates) {
    const normalized = candidate.trim().replace(/_/g, '-');
    const parts = normalized.split('-');
    if (parts.length >= 2) {
      const region = parts[parts.length - 1]?.toUpperCase();
      if (region && region.length === 2 && COUNTRY_CODE_SET.has(region)) {
        return region;
      }
    }
    const baseLang = parts[0]?.toLowerCase();
    if (baseLang === 'vi') return 'VN';
    if (baseLang === 'ja') return 'JP';
    if (baseLang === 'ko') return 'KR';
    if (baseLang === 'th') return 'TH';
  }

  return 'VN';
}
