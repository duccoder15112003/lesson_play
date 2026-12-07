import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getPublicEnv } from '@/lib/public-env';
import type { Database } from './types';

let cachedBrowserClient: SupabaseClient<Database> | null = null;

/**
 * Returns a browser Supabase client, or `null` when Supabase env vars are unconfigured.
 */
export function createSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (cachedBrowserClient !== null) {
    return cachedBrowserClient;
  }

  cachedBrowserClient = createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
  return cachedBrowserClient;
}
