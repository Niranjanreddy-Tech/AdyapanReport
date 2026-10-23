import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

/**
 * Service-role client. BACKEND ONLY. Bypasses RLS; all authorization is
 * enforced in application middleware/services. Never ship this key to a client.
 */
export const supabaseAdmin: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);

/**
 * Creates a client scoped to a user's JWT. Useful if we want RLS-enforced
 * reads on behalf of a user. Kept available for least-privilege operations.
 */
export function supabaseForToken(accessToken: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
