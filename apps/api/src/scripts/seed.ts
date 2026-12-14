/**
 * Idempotent seed script.
 * - Ensures the 14 teams exist (also handled by supabase/seed.sql).
 * - Creates/updates the active morning + eod templates and their questions
 *   for every team. Safe to re-run: it upserts by (team, report_type) and
 *   replaces questions for the active template rather than duplicating.
 * - Seeds hashed team passcodes from PASSCODE_* env (optional). Passcodes are
 *   NEVER stored in plain text.
 *
 * Usage: npm run seed  (from apps/api), requires apps/api/.env configured.
 */
import 'dotenv/config';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { hashPasscode } from '../services/passcodeService.js';
import { templatesForSlug, type SeedTemplate } from './templateDefinitions.js';

const adminClient = getSupabaseAdmin();
if (!adminClient) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required to run seed.ts');
}
const supabaseAdmin = adminClient;

const TEAMS: { name: string; slug: string }[] = [
  { name: 'TEAM Manpreet', slug: 'team-manpreet' },
  { name: 'TEAM Prabhjot', slug: 'team-prabhjot' },
  { name: 'TEAM Harry', slug: 'team-harry' },
  { name: 'TEAM Vineeth', slug: 'team-vineeth' },
  { name: 'TEAM Priyanshu', slug: 'team-priyanshu' },
  { name: 'TEAM Shreyashi', slug: 'team-shreyashi' },
  { name: 'TEAM Hustlers', slug: 'team-hustlers' },
  { name: 'TEAM Azad', slug: 'team-azad' },
  { name: 'TEAM Anurag', slug: 'team-anurag' },
  { name: 'TEAM Hemant', slug: 'team-hemant' },
  { name: 'HR Team', slug: 'hr-team' },
  { name: 'Postsales and Ops', slug: 'postsales-ops' },
  { name: 'Tech Team', slug: 'tech-team' },
  { name: "I'm a Manager", slug: 'manager' },
];

async function upsertTeam(name: string, slug: string): Promise<string> {
  const { data, error } = await supabaseAdmin
    .from('teams')
    .upsert({ name, slug, is_active: true }, { onConflict: 'slug' })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

async function upsertTemplate(teamId: string, tpl: SeedTemplate): Promise<void> {
  // Find existing active template for team+type
  const { data: existing } = await supabaseAdmin
    .from('report_templates')
    .select('id, version')
    .eq('team_id', teamId)
    .eq('report_type', tpl.report_type)
    .eq('is_active', true)
    .maybeSingle();

  let templateId: string;
  if (existing) {
    templateId = existing.id as string;
    await supabaseAdmin
      .from('report_templates')
      .update({ title: tpl.title, description: tpl.description })
      .eq('id', templateId);
    // Replace questions to stay in sync with definitions
    await supabaseAdmin.from('report_questions').delete().eq('template_id', templateId);
  } else {
    const { data, error } = await supabaseAdmin
      .from('report_templates')
      .insert({
        team_id: teamId,
        report_type: tpl.report_type,
        title: tpl.title,
        description: tpl.description,
        version: 1,
        is_active: true,
      })
      .select('id')
      .single();
    if (error) throw error;
    templateId = data.id as string;
  }

  const rows = tpl.questions.map((q, i) => ({
    template_id: templateId,
    field_key: q.field_key,
    label: q.label,
    question_type: q.question_type,
    validation_config: q.validation_config ?? {},
    options: q.options ?? [],
    is_required: q.is_required ?? false,
    display_order: i,
    is_active: true,
  }));
  const { error: qErr } = await supabaseAdmin.from('report_questions').insert(rows);
  if (qErr) throw qErr;
}

async function seedPasscodes(teamIdBySlug: Record<string, string>): Promise<void> {
  // Owner passcode from env (optional). Example: SEED_OWNER_PASSCODE=...
  const ownerPass = process.env.SEED_OWNER_PASSCODE;
  if (ownerPass) {
    const hash = await hashPasscode(ownerPass);
    await supabaseAdmin
      .from('team_passcodes')
      .upsert(
        {
          team_id: null,
          label: 'Owner Access',
          passcode_hash: hash,
          grants_role: 'owner',
          is_active: true,
        },
        { onConflict: 'label' },
      )
      .select();
  }

  // Per-team passcode: SEED_TEAM_PASSCODE_<SLUG_UPPER_UNDERSCORE>
  for (const { slug } of TEAMS) {
    const envKey = `SEED_TEAM_PASSCODE_${slug.toUpperCase().replace(/-/g, '_')}`;
    const value = process.env[envKey];
    if (!value) continue;
    const hash = await hashPasscode(value);
    await supabaseAdmin.from('team_passcodes').upsert(
      {
        team_id: teamIdBySlug[slug],
        label: `${slug} passcode`,
        passcode_hash: hash,
        grants_role: 'member',
        is_active: true,
      },
      { onConflict: 'label' },
    );
  }
}

async function main() {
  // eslint-disable-next-line no-console
  console.log('Seeding teams, templates and questions...');
  const teamIdBySlug: Record<string, string> = {};

  for (const { name, slug } of TEAMS) {
    const teamId = await upsertTeam(name, slug);
    teamIdBySlug[slug] = teamId;
    const templates = templatesForSlug(slug, name);
    for (const tpl of templates) {
      await upsertTemplate(teamId, tpl);
    }
    // eslint-disable-next-line no-console
    console.log(`  ✓ ${name} (${templates.length} templates)`);
  }

  await seedPasscodes(teamIdBySlug);
  // eslint-disable-next-line no-console
  console.log('Seed complete.');
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed:', err?.message ?? err);
  process.exit(1);
});
