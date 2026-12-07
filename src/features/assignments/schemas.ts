import { z } from 'zod';
import { isTemplateKey } from '@/features/templates/registry';
import {
  ActivitySettingsSchema,
  FontKeySchema,
  VisualStyleKeySchema,
} from '@/features/templates/schemas';
import { ItemResponseInputSchema } from '@/features/templates/scoring';

export const ACCESS_CODE_LENGTH = 8;
export const ACCESS_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ACCESS_CODE_PATTERN = /^[A-Z2-9]{6,16}$/;

export const REGISTRATION_MODES = ['enter_name', 'anonymous'] as const;
export type RegistrationMode = (typeof REGISTRATION_MODES)[number];

export const ASSIGNMENT_STATUSES = ['active', 'closed'] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const SUBMISSION_RATE_LIMIT = {
  limit: 20,
  windowSeconds: 60,
} as const;

export const CreateAssignmentInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  templateKey: z
    .string()
    .refine(isTemplateKey, { message: 'Unknown template key' })
    .optional(),
  visualStyleKey: VisualStyleKeySchema.optional(),
  fontKey: FontKeySchema.optional(),
  lockedSettings: ActivitySettingsSchema.optional(),
  registrationMode: z.enum(REGISTRATION_MODES).default('enter_name'),
  deadlineAt: z
    .string()
    .trim()
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: 'Invalid deadline timestamp',
    })
    .nullable()
    .optional(),
  showAnswers: z.boolean().default(true),
  showLeaderboard: z.boolean().default(true),
  allowRestart: z.boolean().default(true),
});

export type CreateAssignmentInput = z.infer<typeof CreateAssignmentInputSchema>;

export const UpdateAssignmentStatusSchema = z.object({
  status: z.enum(ASSIGNMENT_STATUSES),
});

export type UpdateAssignmentStatusInput = z.infer<typeof UpdateAssignmentStatusSchema>;

export const CreateSubmissionInputSchema = z.object({
  studentName: z.string().trim().max(60).optional(),
  durationMs: z.number().int().min(0).max(86_400_000),
  itemResponses: z.array(ItemResponseInputSchema).max(200).default([]),
  score: z.number().int().min(0).max(100_000).optional(),
  maxScore: z.number().int().min(0).max(100_000).optional(),
});

export type CreateSubmissionInput = z.infer<typeof CreateSubmissionInputSchema>;

export function normalizeAccessCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}

export function isAssignmentExpired(
  deadlineAt: string | null,
  nowMs: number = Date.now()
): boolean {
  if (!deadlineAt) {
    return false;
  }
  const parsed = Date.parse(deadlineAt);
  if (Number.isNaN(parsed)) {
    return false;
  }
  return parsed <= nowMs;
}
