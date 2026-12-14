import type { Request, Response } from 'express';
import { listTeamsForPrincipal, createTeam, updateTeam, deleteTeam } from '../services/teamService.js';
import { getTemplatesForTeam } from '../services/templateService.js';
import { assertTeamAccess } from '../middleware/auth.js';
import { recordAudit } from '../services/auditService.js';
import { query } from '../lib/db.js';
import { hashPasscode } from '../services/passcodeService.js';
import { badRequest } from '../lib/errors.js';

export async function getTeams(req: Request, res: Response) {
  const teams = await listTeamsForPrincipal(req.principal!);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({ teams });
}

export async function getTeamTemplates(req: Request, res: Response) {
  const { teamId } = req.params as { teamId: string };
  assertTeamAccess(req.principal!, teamId);
  const templates = await getTemplatesForTeam(teamId);
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({ templates });
}

export async function postTeam(req: Request, res: Response) {
  const team = await createTeam(req.body);
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'team.create',
    resourceType: 'team',
    resourceId: team.id,
    metadata: { slug: team.slug },
  });
  res.status(201).json({ team });
}

export async function patchTeam(req: Request, res: Response) {
  const { teamId } = req.params as { teamId: string };
  const team = await updateTeam(teamId, req.body);
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'team.update',
    resourceType: 'team',
    resourceId: teamId,
  });
  res.json({ team });
}

export async function deleteTeamHandler(req: Request, res: Response) {
  const { teamId } = req.params as { teamId: string };
  const permanent = Boolean((req.query as { permanent?: boolean }).permanent);
  const result = await deleteTeam(teamId, { permanent });
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'team.delete',
    resourceType: 'team',
    resourceId: teamId,
    metadata: { mode: result.mode, teamName: result.teamName, reportCount: result.reportCount },
  });
  res.json({
    ok: true,
    ...result,
    message:
      result.mode === 'deleted'
        ? `Team "${result.teamName}" was permanently deleted.`
        : `Team "${result.teamName}" was archived and its passcode disabled (${result.reportCount} historical reports preserved).`,
  });
}

export async function deleteTeamPasscode(req: Request, res: Response) {
  const { teamId } = req.params as { teamId: string };
  if (teamId === 'owner') {
    throw badRequest('Owner passcode cannot be removed.');
  }
  await query('update team_passcodes set is_active = false where team_id = $1', [teamId]);
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'team.passcode_revoke',
    resourceType: 'team',
    resourceId: teamId,
  });
  res.json({ ok: true, teamId });
}

/**
 * POST /api/admin/teams/:teamId/passcode
 * Body: { passcode: string }
 * Sets (or replaces) the member passcode for a team.
 * Owner can also use this with teamId = "owner" to reset the owner passcode.
 */
export async function postTeamPasscode(req: Request, res: Response) {
  const { teamId } = req.params as { teamId: string };
  const { passcode, label } = req.body as { passcode?: string; label?: string };

  if (!passcode || typeof passcode !== 'string' || passcode.trim().length < 4) {
    throw badRequest('Passcode must be at least 4 characters.');
  }

  const trimmed = passcode.trim();
  const hash = await hashPasscode(trimmed);

  // Verify team exists (unless owner reset)
  if (teamId !== 'owner') {
    const teams = await query<{ id: string; name: string }>(
      'select id, name from teams where id = $1 and is_active = true limit 1',
      [teamId],
    );
    if (!teams[0]) throw badRequest('Team not found.');

    const passcodeLabel = label?.trim() || `${teams[0].name} passcode`;

    await query(
      `insert into team_passcodes (team_id, label, passcode_hash, grants_role, is_active)
       values ($1, $2, $3, 'member', true)
       on conflict (team_id, label) where team_id is not null do update
         set passcode_hash = excluded.passcode_hash,
             is_active     = true`,
      [teamId, passcodeLabel, hash],
    );

    await recordAudit({
      actorUserId: req.principal!.userId,
      action: 'team.passcode_set',
      resourceType: 'team',
      resourceId: teamId,
      metadata: { label: passcodeLabel },
    });

    res.json({ ok: true, teamId, label: passcodeLabel });
    return;
  }

  // Owner passcode reset
  await query(
    `insert into team_passcodes (team_id, label, passcode_hash, grants_role, is_active)
     values (null, 'Owner Access', $1, 'owner', true)
     on conflict (label) do update set passcode_hash = excluded.passcode_hash, is_active = true`,
    [hash],
  );
  await recordAudit({
    actorUserId: req.principal!.userId,
    action: 'owner.passcode_reset',
    resourceType: 'passcode',
    resourceId: null,
  });
  res.json({ ok: true, label: 'Owner Access' });
}

/**
 * GET /api/admin/teams/passcodes
 * Returns all teams with whether they have an active passcode set (never returns the hash).
 */
export async function getTeamPasscodes(req: Request, res: Response) {
  const rows = await query<{
    team_id: string | null;
    team_name: string | null;
    team_slug: string | null;
    label: string;
    grants_role: string;
    is_active: boolean;
    created_at: string;
  }>(
    `select tp.team_id, t.name as team_name, t.slug as team_slug,
            tp.label, tp.grants_role, tp.is_active, tp.created_at
     from team_passcodes tp
     left join teams t on t.id = tp.team_id
     where tp.is_active = true
       and (tp.team_id is null or t.is_active = true)
     order by tp.grants_role desc, coalesce(t.name, 'zzz')`,
  );

  // Also list teams that have NO passcode yet
  const teamsAll = await query<{ id: string; name: string; slug: string }>(
    'select id, name, slug from teams where is_active = true order by name',
  );

  const hasPasscode = new Set(rows.filter((r) => r.team_id).map((r) => r.team_id));

  const missing = teamsAll
    .filter((t) => !hasPasscode.has(t.id))
    .map((t) => ({
      team_id: t.id,
      team_name: t.name,
      team_slug: t.slug,
      label: null,
      grants_role: 'member',
      is_active: false,
      created_at: null,
      hasPasscode: false,
    }));

  const existing = rows.map((r) => ({ ...r, hasPasscode: true }));

  res.json({ passcodes: [...existing, ...missing] });
}
