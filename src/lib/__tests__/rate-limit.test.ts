import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { checkRateLimit, resetInMemoryRateLimits } from '@/lib/rate-limit';

describe('rate limiter (in-memory fallback)', () => {
  beforeEach(() => {
    resetInMemoryRateLimits();
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
  });

  it('allows up to limit requests and blocks subsequent calls in the window', async () => {
    const key = 'test-ip:community';
    const r1 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });
    const r2 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });
    const r3 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });

  it('denies non-positive limits immediately', async () => {
    const res = await checkRateLimit({ key: 'zero-limit', limit: 0, windowSeconds: 60 });
    expect(res.allowed).toBe(false);
    expect(res.remaining).toBe(0);
  });
});
