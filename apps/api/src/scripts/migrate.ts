/**
 * Direct migration runner over DATABASE_URL (Postgres / Supabase pooler).
 *
 * - Applies every supabase/migrations/*.sql in filename order.
 * - Then applies supabase/seed.sql (idempotent team seed).
 * - Records applied files in a `_migrations` table so reruns skip them.
 *   (seed.sql is always re-applied because it is idempotent by design.)
 *
 * Usage (from apps/api): npm run migrate
 * Requires DATABASE_URL in apps/api/.env.
 */
import 'dotenv/config';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const { Client } = pg;

const here = dirname(fileURLToPath(import.meta.url));
// apps/api/src/scripts -> repo root is four levels up
const repoRoot = resolve(here, '../../../..');
const migrationsDir = join(repoRoot, 'supabase', 'migrations');
const seedFile = join(repoRoot, 'supabase', 'seed.sql');

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set. Add it to apps/api/.env (see .env.example).');
  }

  const client = new Client({
    connectionString: databaseUrl,
    // Supabase requires TLS; the pooler cert is trusted by the system store,
    // but we relax verification to avoid self-signed chain issues in dev.
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  // eslint-disable-next-line no-console
  console.log('Connected to database.');

  try {
    await client.query(`
      create table if not exists _migrations (
        filename text primary key,
        applied_at timestamptz not null default now()
      );
    `);

    const files = (await readdir(migrationsDir))
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const { rows } = await client.query('select 1 from _migrations where filename = $1', [file]);
      if (rows.length > 0) {
        // eslint-disable-next-line no-console
        console.log(`  = skip ${file} (already applied)`);
        continue;
      }
      const sql = await readFile(join(migrationsDir, file), 'utf8');
      // eslint-disable-next-line no-console
      console.log(`  + apply ${file}`);
      await client.query('begin');
      try {
        await client.query(sql);
        await client.query('insert into _migrations (filename) values ($1)', [file]);
        await client.query('commit');
      } catch (err) {
        await client.query('rollback');
        throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
      }
    }

    // Always run the idempotent seed
    const seedSql = await readFile(seedFile, 'utf8');
    // eslint-disable-next-line no-console
    console.log('  + apply seed.sql (teams)');
    await client.query(seedSql);

    // eslint-disable-next-line no-console
    console.log('Migrations complete.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Migration failed:', err?.message ?? err);
  process.exit(1);
});
