import { z } from 'zod';
import { isTemplateKey, type TemplateKey } from '@/features/templates/registry';
import type { VisualStyleKey } from '@/features/templates/schemas';

export const COMMUNITY_DEFAULT_LIMIT = 30;
export const COMMUNITY_MAX_LIMIT = 40;

export const CommunitySearchParamsSchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  tag: z.string().trim().max(80).optional().default(''),
  template: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((val) => val === '' || isTemplateKey(val), {
      message: 'Unknown template key',
    }),
  locale: z.enum(['all', 'vi', 'en']).optional().default('all'),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(COMMUNITY_MAX_LIMIT)
    .optional()
    .default(COMMUNITY_DEFAULT_LIMIT),
});

export type CommunitySearchParams = z.infer<typeof CommunitySearchParamsSchema>;

export interface CommunityTagDto {
  id: string;
  slug: string;
  category: 'age' | 'subject' | 'topic';
  labelVi: string;
  labelEn: string;
  sortOrder: number;
}

export interface CommunityAuthorDto {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  isVerifiedCreator: boolean;
  createdAt: string;
}

export interface CommunityActivityItem {
  id: string;
  title: string;
  slug: string;
  instruction: string;
  defaultTemplateKey: TemplateKey;
  defaultVisualStyleKey: VisualStyleKey;
  locale: 'vi' | 'en';
  likeCount: number;
  playCount: number;
  tags: CommunityTagDto[];
  author: CommunityAuthorDto | null;
  createdAt: string;
}

export interface CommunitySearchResult {
  items: CommunityActivityItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TeacherProfileWithActivities {
  teacher: CommunityAuthorDto;
  activities: CommunityActivityItem[];
  totalLikes: number;
  totalPlays: number;
}

/**
 * Normalizes Vietnamese/Latin text for accent-insensitive search matching.
 * Strips combining diacritics and converts đ/Đ to d so both accented and
 * unaccented queries match `search_vector` (`unaccent`) and offline samples.
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}
