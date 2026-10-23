import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

/**
 * Shared Postgres pool over DATABASE_URL (Supabase pooler).
 *
 * This lets the backend verify passcodes, resolve identities and read/write
 * reports directly in Postgres without depending on the Supabase service-role
 * API key. RLS is bypassed here (pooler connects as the postgres role), so all
 * authorization is enforced in application middleware/services — same contract
 * the service-role client had.
 */
let pool: pg.Pool | null = null;

export function getPool(): pg.Pool {
  if (!pool) {
    if (!env.DATABASE_URL) {
      throw new Error('DATABASE_URL is required for database access');
    }
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10,
    });
  }
  return pool;
}

/** Convenience query helper returning rows typed as T. */
export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await getPool().query(text, params);
  return result.rows as T[];
}
