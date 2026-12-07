import 'server-only';

import { logger } from './logger';
import { createSupabaseAdminClient } from './supabase/admin';

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: string;
}

interface MemoryRateBucket {
  count: number;
  expiresAtMs: number;
}

const MAX_MEMORY_BUCKETS = 10_000;
const memoryBuckets = new Map<string, MemoryRateBucket>();

function pruneExpiredMemoryBuckets(nowMs: number): void {
  if (memoryBuckets.size < MAX_MEMORY_BUCKETS) {
    return;
  }
  for (const [bucketKey, bucket] of memoryBuckets.entries()) {
    if (bucket.expiresAtMs <= nowMs) {
      memoryBuckets.delete(bucketKey);
    }
  }
  // If still above cap after removing expired entries, evict oldest entries.
  while (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
    const oldestKey = memoryBuckets.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    memoryBuckets.delete(oldestKey);
  }
}

export function resetInMemoryRateLimits(): void {
  memoryBuckets.clear();
}

function checkInMemoryRateLimit(options: RateLimitOptions): RateLimitResult {
  const nowMs = Date.now();
  if (options.limit <= 0 || options.windowSeconds <= 0) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(nowMs).toISOString(),
    };
  }

  const existing = memoryBuckets.get(options.key);
  if (!existing || existing.expiresAtMs <= nowMs) {
    pruneExpiredMemoryBuckets(nowMs);
    const expiresAtMs = nowMs + options.windowSeconds * 1000;
    memoryBuckets.set(options.key, { count: 1, expiresAtMs });
    return {
      allowed: true,
      remaining: Math.max(0, options.limit - 1),
      resetAt: new Date(expiresAtMs).toISOString(),
    };
  }

  if (existing.count >= options.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(existing.expiresAtMs).toISOString(),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.count),
    resetAt: new Date(existing.expiresAtMs).toISOString(),
  };
}

/**
 * Checks and increments rate limit atomically via Supabase RPC when configured,
 * falling back to a bounded in-memory sliding/fixed window in tests or offline dev.
 */
export async function checkRateLimit(
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return checkInMemoryRateLimit(options);
  }

  const { data, error } = await admin.rpc('check_and_increment_rate_limit', {
    p_key: options.key,
    p_limit: options.limit,
    p_window_seconds: options.windowSeconds,
  });

  if (error || !data || data.length === 0) {
    logger.warn('Rate-limit RPC failed, falling back to in-memory window', {
      key: options.key,
      errorMessage: error?.message ?? 'empty_rpc_result',
    });
    return checkInMemoryRateLimit(options);
  }

  const row = data[0];
  if (!row) {
    return checkInMemoryRateLimit(options);
  }

  return {
    allowed: row.allowed,
    remaining: row.remaining,
    resetAt: row.reset_at,
  };
}
