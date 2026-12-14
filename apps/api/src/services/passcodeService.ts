import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { query } from '../lib/db.js';
import { env } from '../config/env.js';
import { serverError, unauthorized } from '../lib/errors.js';
import { AppError } from '../lib/errors.js';
import { signTeamSession } from '../lib/sessionToken.js';
import { recordAudit } from './auditService.js';
import { logger } from '../lib/logger.js';
import type { AppRole } from '../types/domain.js';

interface PasscodeRow {
  id: string;
  team_id: string | null;
  label: string;
  passcode_hash: string;
  grants_role: AppRole;
  is_active: boolean;
}

/**
 * Per-IP brute-force protection.
 * Max MAX_ATTEMPTS in WINDOW_MS before a 429 is returned.
 * Attempts are stored in the DB so they survive restarts and work across
 * multiple server instances.
 */
const MAX_ATTEMPTS = 10;          // attempts per window
const WINDOW_MS    = 15 * 60_000; // 15 minutes

async function checkAndRecordAttempt(ip: string): Promise<void> {
  const windowStart = new Date(Date.now() - WINDOW_MS).toISOString();
  const rows = await query<{ cnt: string }>(
    `select count(*)::text as cnt from passcode_attempts
     where ip_address = $1 and attempted_at > $2`,
    [ip, windowStart],
  );
  const count = Number(rows[0]?.cnt ?? 0);
  if (count >= MAX_ATTEMPTS) {
    throw new AppError(
      429,
      'rate_limited',
      `Too many failed attempts. Try again in 15 minutes.`,
    );
  }
  // Record this attempt
  await query(
    'insert into passcode_attempts (ip_address) values ($1)',
    [ip],
  );
  // Purge old rows lazily (non-blocking)
  query(
    'delete from passcode_attempts where attempted_at < $1',
    [new Date(Date.now() - WINDOW_MS * 2).toISOString()],
  ).catch((e: unknown) => logger.warn({ err: e }, 'attempt cleanup failed'));
}

async function clearAttempts(ip: string): Promise<void> {
  await query('delete from passcode_attempts where ip_address = $1', [ip]).catch(() => undefined);
}

interface PasscodeRow {
  id: string;
  team_id: string | null;
  label: string;
  passcode_hash: string;
  grants_role: AppRole;
  is_active: boolean;
}

/**
 * Exchanges a shared passcode for a short-lived, server-signed session.
 * Includes per-IP brute-force lockout (10 attempts / 15 min).
 */
export async function exchangePasscode(rawPasscode: string, ip = 'unknown'): Promise<{
  session: string;
  role: AppRole;
  teamIds: string[];
  isOwner: boolean;
}> {
  // ── 1. Check rate limit before doing any crypto ──────────────────────────
  await checkAndRecordAttempt(ip);

  let rows: PasscodeRow[];
  try {
    rows = await query<PasscodeRow>(
      `select tp.*
       from team_passcodes tp
       left join teams t on t.id = tp.team_id
       where tp.is_active = true
         and (tp.team_id is null or t.is_active = true)`,
    );
  } catch {
    throw serverError('Failed to verify passcode');
  }

  const peppered = rawPasscode + env.PASSCODE_PEPPER;

  let matched: PasscodeRow | null = null;
  for (const row of rows) {
    // eslint-disable-next-line no-await-in-loop
    if (await bcrypt.compare(peppered, row.passcode_hash)) {
      matched = row;
      break;
    }
  }

  if (!matched) {
    // Leave the attempt recorded (already done above)
    throw unauthorized('Invalid passcode');
  }

  // ── 2. Success — clear attempt history for this IP ───────────────────────
  void clearAttempts(ip);

  const systemKey =
    matched.grants_role === 'owner' || matched.grants_role === 'admin'
      ? 'owner'
      : `team:${matched.team_id ?? matched.label}`;

  // Clean display name from the passcode label — strip slug chars
  const rawLabel = matched.label.replace(/\s*passcode$/i, '').replace(/-/g, ' ').trim();
  const displayName = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1) ||
    (matched.grants_role === 'owner' ? 'Owner' : 'Member');

  const profileId = await resolveSystemProfile(systemKey, displayName, matched.grants_role);

  // Determine granted teams
  let teamIds: string[] = [];
  if (matched.grants_role === 'owner' || matched.grants_role === 'admin') {
    const teams = await query<{ id: string }>('select id from teams where is_active = true');
    teamIds = teams.map((t) => t.id);
  } else if (matched.team_id) {
    teamIds = [matched.team_id];
    // Ensure the system identity is a member of its team so RLS/service checks pass.
    await ensureMembership(profileId, matched.team_id);
  }

  const session = signTeamSession({
    sub: profileId,
    role: matched.grants_role,
    teamIds,
    kind: 'team_session',
  });

  await recordAudit({
    actorUserId: profileId,
    action: 'auth.passcode_exchange',
    resourceType: 'passcode',
    resourceId: matched.id,
    metadata: { label: matched.label, role: matched.grants_role },
  });

  return {
    session,
    role: matched.grants_role,
    teamIds,
    isOwner: matched.grants_role === 'owner' || matched.grants_role === 'admin',
  };
}

/**
 * Resolves (or creates) a profile row for a passcode identity, keyed by a
 * stable system_key. No Supabase Auth user is required.
 */
async function resolveSystemProfile(
  systemKey: string,
  displayName: string,
  role: AppRole,
): Promise<string> {
  const existing = await query<{ id: string; full_name: string | null }>(
    'select id, full_name from profiles where system_key = $1 limit 1',
    [systemKey],
  );
  if (existing[0]) {
    // Update role but preserve any custom name the user already set
    await query(
      'update profiles set role = $1, is_active = true, updated_at = now() where id = $2',
      [role, existing[0].id],
    );
    return existing[0].id;
  }

  const id = randomUUID();
  await query(
    `insert into profiles (id, full_name, role, is_active, system_key)
     values ($1, $2, $3, true, $4)
     on conflict (system_key) do update
       set role = excluded.role, is_active = true
     returning id`,
    [id, displayName, role, systemKey],
  );
  const created = await query<{ id: string }>(
    'select id from profiles where system_key = $1 limit 1',
    [systemKey],
  );
  return created[0]?.id ?? id;
}

async function ensureMembership(userId: string, teamId: string): Promise<void> {
  await query(
    `insert into team_memberships (team_id, user_id, membership_role)
     values ($1, $2, 'member')
     on conflict (team_id, user_id) do nothing`,
    [teamId, userId],
  );
}

/** Utility used by the seed script to hash a passcode consistently. */
export async function hashPasscode(raw: string): Promise<string> {
  return bcrypt.hash(raw + env.PASSCODE_PEPPER, 10);
}
