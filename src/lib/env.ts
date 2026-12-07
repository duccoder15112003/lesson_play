import 'server-only';

import { z } from 'zod';
import {
  getPublicEnv,
  isDemoMode,
  isSupabaseConfigured,
  type PublicEnv,
} from './public-env';

export { getPublicEnv, isDemoMode, isSupabaseConfigured, type PublicEnv };

export const DEFAULT_NVIDIA_MODEL = 'nvidia/nemotron-3.5-bolt-e4b';
export const DEFAULT_NVIDIA_API_URL =
  'https://integrate.api.nvidia.com/v1/chat/completions';

const ServerEnvSchema = z.object({
  supabaseServiceRoleKey: z.string().min(1).optional(),
  nvidiaApiKey: z.string().min(1).optional(),
  nvidiaModel: z.string().min(1).default(DEFAULT_NVIDIA_MODEL),
  nvidiaApiUrl: z
    .string()
    .url()
    .refine((value) => value.startsWith('https://'), {
      message: 'NVIDIA_API_URL must use https',
    })
    .default(DEFAULT_NVIDIA_API_URL),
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
 * optional services (Supabase / NVIDIA) are unconfigured.
 */
export function getServerEnv(): ServerEnv {
  return ServerEnvSchema.parse({
    supabaseServiceRoleKey: normalizeOptionalSecret(process.env.SUPABASE_SERVICE_ROLE_KEY),
    nvidiaApiKey: normalizeOptionalSecret(process.env.NVIDIA_API_KEY),
    nvidiaModel:
      normalizeOptionalSecret(process.env.NVIDIA_MODEL) ?? DEFAULT_NVIDIA_MODEL,
    nvidiaApiUrl:
      normalizeOptionalSecret(process.env.NVIDIA_API_URL) ??
      DEFAULT_NVIDIA_API_URL,
  });
}

export function isSupabaseAdminConfigured(): boolean {
  if (!isSupabaseConfigured()) {
    return false;
  }
  return Boolean(getServerEnv().supabaseServiceRoleKey);
}
