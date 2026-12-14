import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),

  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_JWT_SECRET: z.string().min(1).optional(),

  PASSCODE_PEPPER: z.string().min(1),
  SESSION_SECRET: z.string().min(16),

  CORS_ORIGINS: z.string().default('http://localhost:5173'),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),

  // Used by the pg pool for ALL database operations at runtime.
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid postgres:// connection string'),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // Do not print values, only which keys are invalid.
  const keys = parsed.error.issues.map((i) => i.path.join('.')).join(', ');
  // eslint-disable-next-line no-console
  console.error(`[config] Invalid or missing environment variables: ${keys}`);
  throw new Error(`Invalid or missing environment configuration: ${keys}`);
}

export const env = parsed.data;

export const corsOrigins = env.CORS_ORIGINS.split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const isProd = env.NODE_ENV === 'production';
export const isTest = env.NODE_ENV === 'test';
