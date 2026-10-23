import { query } from '../lib/db.js';
import { badRequest, notFound, serverError } from '../lib/errors.js';
import type { AuthPrincipal, Team } from '../types/domain.js';

export interface TeamWithStreak extends Team {
  current_streak: number;
  longest_streak: number;
  last_streak_date: string | null;
}

export async function listTeamsForPrincipal(principal: AuthPrincipal): Promise<TeamWithStreak[]> {
  let teams: TeamWithStreak[];
  try {
    teams = await query<TeamWithStreak>(
      `select t.*,
              coalesce(ts.current_streak, 0) as current_streak,
              coalesce(ts.longest_streak,  0) as longest_streak,
              ts.last_streak_date
       from teams t
       left join team_streaks ts on ts.team_id = t.id
       where t.is_active = true
       order by t.name`,
    );
  } catch {
    throw serverError('Failed to load teams');
  }

  if (principal.role === 'owner' || principal.role === 'admin') return teams;
  return teams.filter((t) => principal.teamIds.includes(t.id));
}

export async function createTeam(input: { name: string; slug: string }): Promise<Team> {
  try {
    const rows = await query<Team>(
      'insert into teams (name, slug) values ($1, $2) returning *',
      [input.name, input.slug],
    );
    return rows[0];
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      throw badRequest('A team with this slug already exists');
    }
    throw serverError('Failed to create team');
  }
}

export async function updateTeam(
  teamId: string,
  patch: { name?: string; is_active?: boolean },
): Promise<Team> {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.name !== undefined) {
    params.push(patch.name);
    sets.push(`name = $${params.length}`);
  }
  if (patch.is_active !== undefined) {
    params.push(patch.is_active);
    sets.push(`is_active = $${params.length}`);
  }
  if (sets.length === 0) {
    const current = await query<Team>('select * from teams where id = $1', [teamId]);
    if (!current[0]) throw notFound('Team not found');
    return current[0];
  }
  params.push(teamId);
  const rows = await query<Team>(
    `update teams set ${sets.join(', ')} where id = $${params.length} returning *`,
    params,
  );
  if (!rows[0]) throw notFound('Team not found');
  return rows[0];
}
