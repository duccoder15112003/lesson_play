export const BRAND = {
  name: 'LessonPlay',
  shortName: 'LessonPlay',
  tagline: {
    en: 'Create better lessons quicker',
    vi: 'Tạo bài giảng tương tác nhanh hơn',
  },
  heroHeadline: {
    en: 'More teaching, less prep.',
    vi: 'Dạy nhiều hơn, soạn bài nhẹ hơn.',
  },
  description: {
    en: 'Interactive classroom activities, printables, and student assignments in minutes.',
    vi: 'Nền tảng tạo học liệu tương tác, phiếu bài tập in và bài giao học sinh trong vài phút.',
  },
  url: 'https://lessonplay.app',
  supportEmail: 'support@lessonplay.app',
  copyright: `© ${new Date().getFullYear()} LessonPlay. All rights reserved.`,
  social: {
    facebook: 'https://facebook.com',
    pinterest: 'https://pinterest.com',
    youtube: 'https://youtube.com',
  },
  oembedProviderName: 'LessonPlay',
  problemBaseUrl: 'https://lessonplay.app/problems',
} as const;

export type BrandConfig = typeof BRAND;
