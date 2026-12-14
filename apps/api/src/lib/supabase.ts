import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

let cachedAdmin: SupabaseClient | null | undefined;

/**
 * Lazily creates the service-role client (BACKEND ONLY) when Supabase credentials
 * are configured. Returns null when running solely over DATABASE_URL.
 */
export function getSupabaseAdmin(): SupabaseClient | null {
  if (cachedAdmin !== undefined) return cachedAdmin;
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    cachedAdmin = null;
    return null;
  }
  cachedAdmin = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedAdmin;
}

/**
 * Creates a client scoped to a user's JWT. Useful if we want RLS-enforced
 * reads on behalf of a user. Kept available for least-privilege operations.
 */
export function supabaseForToken(accessToken: string): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
