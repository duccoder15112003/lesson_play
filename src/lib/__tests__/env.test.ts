import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  getPublicEnv,
  getServerEnv,
  isDemoMode,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from '@/lib/env';

describe('env configuration helpers', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('falls back safely when Supabase and Gemini env vars are unset', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('GEMINI_API_KEY', '');
    vi.stubEnv('GEMINI_MODEL', '');

    const pub = getPublicEnv();
    expect(pub.appUrl).toBe('http://localhost:3000');
    expect(pub.supabaseUrl).toBeUndefined();
    expect(pub.supabaseAnonKey).toBeUndefined();
    expect(pub.demoMode).toBe(false);
    expect(isSupabaseConfigured()).toBe(false);
    expect(isSupabaseAdminConfigured()).toBe(false);
    expect(isDemoMode()).toBe(false);

    const srv = getServerEnv();
    expect(srv.supabaseServiceRoleKey).toBeUndefined();
    expect(srv.geminiApiKey).toBeUndefined();
    expect(srv.geminiModel).toBe('gemini-2.5-flash');
  });

  it('detects configured Supabase and demo mode accurately', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key-123');
    vi.stubEnv('NEXT_PUBLIC_DEMO_MODE', 'true');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-role-secret');

    expect(isSupabaseConfigured()).toBe(true);
    expect(isSupabaseAdminConfigured()).toBe(true);
    expect(isDemoMode()).toBe(true);
  });
});
