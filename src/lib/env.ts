import 'server-only';

import { z } from 'zod';
import {
  getPublicEnv,
  isDemoMode,
  isSupabaseConfigured,
  type PublicEnv,
} from './public-env';

export { getPublicEnv, isDemoMode, isSupabaseConfigured, type PublicEnv };

const ServerEnvSchema = z.object({
  supabaseServiceRoleKey: z.string().min(1).optional(),
  geminiApiKey: z.string().min(1).optional(),
  geminiModel: z.string().min(1).default('gemini-2.5-flash'),
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

function normalizeOptionalSecret(value: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Reads server-only secrets safely without throwing at build time when
 * optional services (Supabase / Gemini) are unconfigured.
 */
export function getServerEnv(): ServerEnv {
  return ServerEnvSchema.parse({
    supabaseServiceRoleKey: normalizeOptionalSecret(process.env.SUPABASE_SERVICE_ROLE_KEY),
    geminiApiKey: normalizeOptionalSecret(process.env.GEMINI_API_KEY),
    geminiModel:
      normalizeOptionalSecret(process.env.GEMINI_MODEL) ?? 'gemini-2.5-flash',
  });
}

export function isSupabaseAdminConfigured(): boolean {
  if (!isSupabaseConfigured()) {
    return false;
  }
  return Boolean(getServerEnv().supabaseServiceRoleKey);
}
