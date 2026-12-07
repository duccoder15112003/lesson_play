import { z } from 'zod';

const PublicEnvSchema = z.object({
  appUrl: z.string().url().default('http://localhost:3000'),
  supabaseUrl: z.string().url().optional(),
  supabaseAnonKey: z.string().min(1).optional(),
  demoMode: z.boolean().default(false),
});

export type PublicEnv = z.infer<typeof PublicEnvSchema>;

function normalizeOptionalUrl(value: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const parsed = z.string().url().safeParse(trimmed);
  return parsed.success ? parsed.data : undefined;
}

function normalizeOptionalString(value: string | undefined): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Reads client-safe `NEXT_PUBLIC_*` variables without throwing during
 * unconfigured local builds or static prerendering.
 */
export function getPublicEnv(): PublicEnv {
  const rawAppUrl = normalizeOptionalUrl(process.env.NEXT_PUBLIC_APP_URL);
  const rawSupabaseUrl = normalizeOptionalUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const rawAnonKey = normalizeOptionalString(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const rawDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE?.trim().toLowerCase() === 'true';

  return PublicEnvSchema.parse({
    appUrl: rawAppUrl ?? 'http://localhost:3000',
    supabaseUrl: rawSupabaseUrl,
    supabaseAnonKey: rawAnonKey,
    demoMode: rawDemoMode,
  });
}

export function isSupabaseConfigured(): boolean {
  const env = getPublicEnv();
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function isDemoMode(): boolean {
  return getPublicEnv().demoMode;
}
