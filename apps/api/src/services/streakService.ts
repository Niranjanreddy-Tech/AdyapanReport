/**
 * Streak service — Snapchat-style daily fire streak per team.
 *
 * A streak day is any calendar day (Asia/Kolkata) where the team submitted
 * BOTH a morning AND an EOD report. If either is missing the streak resets to 0
 * the next day. Submitting only one type that day keeps the streak "alive" until
 * midnight IST, giving teams until EOD to complete the pair.
 *
 * Called after every successful report save.
 */

import { query } from '../lib/db.js';
import { kolkataBusinessDate } from '../lib/datetime.js';
import { logger } from '../lib/logger.js';
import { createNotification } from './notificationService.js';

interface TeamStreak {
  team_id: string;
  current_streak: number;
  longest_streak: number;
  last_streak_date: string | null;
}

/** Returns the IST HH:MM string for a UTC timestamp. */
export function toIstTime(utcIso: string): string {
  const d = new Date(utcIso);
  const shifted = new Date(d.getTime() + (5 * 60 + 30) * 60_000);
  const h = shifted.getUTCHours().toString().padStart(2, '0');
  const m = shifted.getUTCMinutes().toString().padStart(2, '0');
  return `${h}:${m}`;
}

/** Returns YYYY-MM-DD in IST for a UTC timestamp. */
export function toIstDate(utcIso: string): string {
  const d = new Date(utcIso);
  const shifted = new Date(d.getTime() + (5 * 60 + 30) * 60_000);
  return shifted.toISOString().slice(0, 10);
}

/**
 * Recalculates the streak for a team based on the just-submitted report date.
 * Called inside reportService after a successful insert/revise.
 */
export async function recalcStreak(teamId: string, reportingDate: string): Promise<void> {
  try {
    // Check if BOTH morning and EOD are now submitted for this date
    const both = await query<{ cnt: string }>(
      `select count(distinct report_type)::text as cnt
       from reports
       where team_id = $1 and reporting_date = $2`,
      [teamId, reportingDate],
    );
    const bothDone = Number(both[0]?.cnt ?? 0) >= 2;

    // Load current streak row
    const rows = await query<TeamStreak>(
      'select * from team_streaks where team_id = $1 limit 1',
      [teamId],
    );
    const existing = rows[0];

    if (!bothDone) {
      // Only one report so far today — ensure streak row exists but don't advance
      if (!existing) {
        await query(
          'insert into team_streaks (team_id, current_streak, longest_streak) values ($1, 0, 0) on conflict (team_id) do nothing',
          [teamId],
        );
      }
      return;
    }

    // Both reports submitted for this date — advance the streak
    const today = reportingDate;

    if (!existing) {
      await query(
        `insert into team_streaks (team_id, current_streak, longest_streak, last_streak_date)
         values ($1, 1, 1, $2)
         on conflict (team_id) do update
           set current_streak  = 1,
               longest_streak  = greatest(team_streaks.longest_streak, 1),
               last_streak_date = $2,
               updated_at       = now()`,
        [teamId, today],
      );
      return;
    }

    const last = existing.last_streak_date;
    let newStreak: number;

    if (last === today) {
      // Already counted today (e.g. revision) — no change
      return;
    }

    if (last) {
      const lastMs = new Date(`${last}T00:00:00Z`).getTime();
      const todayMs = new Date(`${today}T00:00:00Z`).getTime();
      const diffDays = Math.round((todayMs - lastMs) / 86_400_000);
      // consecutive day = diff of 1
      newStreak = diffDays === 1 ? existing.current_streak + 1 : 1;
    } else {
      newStreak = 1;
    }

    const longest = Math.max(existing.longest_streak, newStreak);

    await query(
      `update team_streaks
       set current_streak   = $1,
           longest_streak   = $2,
           last_streak_date = $3,
           updated_at       = now()
       where team_id = $4`,
      [newStreak, longest, today, teamId],
    );

    // Fire milestone notification at 3, 7, 14, 21, 30, 50, 100
    const MILESTONES = [3, 7, 14, 21, 30, 50, 100];
    if (MILESTONES.includes(newStreak)) {
      await createNotification({
        teamId,
        type: 'streak_milestone',
        title: `🔥 ${newStreak}-day streak!`,
        body: `This team has submitted both morning & EOD reports for ${newStreak} days in a row. Keep it up!`,
      });
    }
  } catch (err) {
    // Never let streak calc break the main request
    logger.warn({ err, teamId }, 'streak recalc failed');
  }
}

/** Returns streak data for a list of team ids. */
export async function getStreaksForTeams(teamIds: string[]): Promise<TeamStreak[]> {
  if (teamIds.length === 0) return [];
  return query<TeamStreak>(
    'select * from team_streaks where team_id = any($1)',
    [teamIds],
  );
}

/** Returns the leaderboard (all teams, sorted by current streak desc). */
export async function getStreakLeaderboard(): Promise<
  Array<TeamStreak & { team_name: string; team_slug: string }>
> {
  return query(
    `select ts.*, t.name as team_name, t.slug as team_slug
     from team_streaks ts
     join teams t on t.id = ts.team_id
     where t.is_active = true
     order by ts.current_streak desc, ts.longest_streak desc`,
  );
}
