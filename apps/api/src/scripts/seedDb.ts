/**
 * Template + question seeder over DATABASE_URL (no Supabase API keys needed).
 *
 * Seeds each team's active morning + EOD templates and their questions using a
 * direct Postgres connection. Idempotent: upserts by (team, report_type) and
 * replaces the active template's questions rather than duplicating.
 *
 * Optionally seeds an owner passcode hash if SEED_OWNER_PASSCODE is set. Note:
 * a passcode seeded this way maps to an identity the backend provisions on
 * first login via the Supabase service role, so the API keys are still needed
 * to actually *use* the passcode — but the template data is fully seeded here.
 *
 * Usage (from apps/api): npm run seed:db
 */
import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { templatesForSlug } from './templateDefinitions.js';

const { Client } = pg;

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set in apps/api/.env');

  await client.connect();
  // eslint-disable-next-line no-console
  console.log('Seeding templates and questions...');

  try {
    const { rows: teams } = await client.query<{ id: string; name: string; slug: string }>(
      'select id, name, slug from teams where is_active = true order by name',
    );

    for (const team of teams) {
      const templates = templatesForSlug(team.slug, team.name);
      for (const tpl of templates) {
        // find existing active template
        const existing = await client.query<{ id: string }>(
          `select id from report_templates
           where team_id = $1 and report_type = $2 and is_active = true limit 1`,
          [team.id, tpl.report_type],
        );

        let templateId: string;
        if (existing.rows[0]) {
          templateId = existing.rows[0].id;
          await client.query(
            'update report_templates set title = $1, description = $2, updated_at = now() where id = $3',
            [tpl.title, tpl.description, templateId],
          );
          await client.query('delete from report_questions where template_id = $1', [templateId]);
        } else {
          const inserted = await client.query<{ id: string }>(
            `insert into report_templates (team_id, report_type, title, description, version, is_active)
             values ($1, $2, $3, $4, 1, true) returning id`,
            [team.id, tpl.report_type, tpl.title, tpl.description],
          );
          templateId = inserted.rows[0].id;
        }

        for (let i = 0; i < tpl.questions.length; i += 1) {
          const q = tpl.questions[i];
          await client.query(
            `insert into report_questions
               (template_id, field_key, label, question_type, validation_config, options, is_required, display_order, is_active)
             values ($1,$2,$3,$4,$5,$6,$7,$8,true)`,
            [
              templateId,
              q.field_key,
              q.label,
              q.question_type,
              JSON.stringify(q.validation_config ?? {}),
              JSON.stringify(q.options ?? []),
              q.is_required ?? false,
              i,
            ],
          );
        }
      }
      // eslint-disable-next-line no-console
      console.log(`  ✓ ${team.name} (${templates.length} templates)`);
    }

    // Optional owner passcode (hashed). Requires PASSCODE_PEPPER to match the
    // running server so exchange works later.
    const ownerPass = process.env.SEED_OWNER_PASSCODE;
    const pepper = process.env.PASSCODE_PEPPER ?? '';
    if (ownerPass) {
      const hash = await bcrypt.hash(ownerPass + pepper, 10);
      await client.query(
        `insert into team_passcodes (team_id, label, passcode_hash, grants_role, is_active)
         values (null, 'Owner Access', $1, 'owner', true)
         on conflict (label) where team_id is null
         do update set passcode_hash = excluded.passcode_hash, is_active = true`,
        [hash],
      );
      // eslint-disable-next-line no-console
      console.log('  ✓ Owner passcode seeded (hashed)');
    }

    // Per-team passcodes from SEED_TEAM_PASSCODE_<SLUG_UPPER_UNDERSCORE>
    let teamPasscodeCount = 0;
    for (const team of teams) {
      const envKey = `SEED_TEAM_PASSCODE_${team.slug.toUpperCase().replace(/-/g, '_')}`;
      const value = process.env[envKey];
      if (!value) continue;
      const hash = await bcrypt.hash(value + pepper, 10);
      const label = `${team.slug} passcode`;
      await client.query(
        `insert into team_passcodes (team_id, label, passcode_hash, grants_role, is_active)
         values ($1, $2, $3, 'member', true)
         on conflict (team_id, label) where team_id is not null do update
           set passcode_hash = excluded.passcode_hash,
               is_active = true`,
        [team.id, label, hash],
      );
      teamPasscodeCount += 1;
    }
    if (teamPasscodeCount > 0) {
      // eslint-disable-next-line no-console
      console.log(`  ✓ ${teamPasscodeCount} team passcodes seeded (hashed)`);
    }

    // eslint-disable-next-line no-console
    console.log('Template seed complete.');
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err?.message ?? err);
  process.exit(1);
});
