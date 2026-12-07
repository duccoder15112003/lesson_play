import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getPublicEnv, getServerEnv } from '@/lib/env';
import type { Database } from './types';

/**
 * Creates a server-only service-role Supabase client that bypasses RLS.
 * Must NEVER be imported from client components or exposed to the browser.
 * Returns `null` if Supabase URL or service role key is unconfigured.
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> | null {
  const { supabaseUrl } = getPublicEnv();
  const { supabaseServiceRoleKey } = getServerEnv();

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    return null;
  }

  return createClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
