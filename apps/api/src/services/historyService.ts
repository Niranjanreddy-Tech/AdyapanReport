/**
 * History & summary service.
 *
 * - Team history: every report for a team with date/time/type/submitter/streak/late
 * - Weekly summary: last 7 days, per-team morning+EOD submitted counts
 * - Monthly summary: calendar grid (35 days), per-day submitted pair status
 */
import { query } from '../lib/db.js';
import { kolkataBusinessDate } from '../lib/datetime.js';

export interface ReportHistoryRow {
  id: string;
  team_id: string;
  team_name: string;
  report_type: string;
  reporting_date: string;
  submitted_at: string;
  submitted_at_ist: string | null;
  late_flag: boolean;
  status: string;
  revision_number: number;
  submitter_name: string | null;
  current_streak: number;
  longest_streak: number;
}

/** Full paginated history for one or all teams (with streak snapshot). */
export async function getTeamHistory(opts: {
  teamId?: string;
  teamIds?: string[];
  dateFrom?: string;
  dateTo?: string;
  reportType?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ rows: ReportHistoryRow[]; total: number }> {
  const page = opts.page ?? 1;
  const size = opts.pageSize ?? 30;
  const offset = (page - 1) * size;

  const where: string[] = [];
  const params: unknown[] = [];

  if (opts.teamId) {
    params.push(opts.teamId);
    where.push(`r.team_id = $${params.length}`);
  } else if (opts.teamIds !== undefined) {
    if (opts.teamIds.length === 0) {
      where.push('1 = 0');
    } else {
      params.push(opts.teamIds);
      where.push(`r.team_id = any($${params.length})`);
    }
  }
  if (opts.dateFrom) {
    params.push(opts.dateFrom);
    where.push(`r.reporting_date >= $${params.length}`);
  }
  if (opts.dateTo) {
    params.push(opts.dateTo);
    where.push(`r.reporting_date <= $${params.length}`);
  }
  if (opts.reportType) {
    params.push(opts.reportType);
    where.push(`r.report_type = $${params.length}`);
  }

  const whereSql = where.length ? `where ${where.join(' and ')}` : '';

  const countRows = await query<{ cnt: string }>(
    `select count(*)::text as cnt
     from reports r
     join teams t on t.id = r.team_id
     ${whereSql}`,
    params,
  );
  const total = Number(countRows[0]?.cnt ?? 0);

  const rows = await query<ReportHistoryRow>(
    `select r.id, r.team_id, t.name as team_name,
            r.report_type, r.reporting_date::text as reporting_date,
            r.submitted_at, r.submitted_at_ist,
            r.late_flag, r.status, r.revision_number,
            p.full_name as submitter_name,
            coalesce(ts.current_streak, 0) as current_streak,
            coalesce(ts.longest_streak,  0) as longest_streak
     from reports r
     join teams t on t.id = r.team_id
     left join profiles p on p.id = r.submitted_by
     left join team_streaks ts on ts.team_id = r.team_id
     ${whereSql}
     order by r.reporting_date desc, r.submitted_at desc
     limit $${params.length + 1} offset $${params.length + 2}`,
    [...params, size, offset],
  );

  return { rows, total };
}

// ---------------------------------------------------------------------------
// Calendar heatmap helpers
// ---------------------------------------------------------------------------

export interface CalendarDay {
  date: string;          // YYYY-MM-DD
  morning: boolean;
  eod: boolean;
  both: boolean;         // full day — counts for streak
  late: boolean;         // any late flag that day
}

function toDateStr(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val.slice(0, 10);
  if (val instanceof Date) {
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

/** Returns a 35-day (or custom) calendar heatmap for a team. */
export async function getTeamCalendar(teamId: string, endDate?: string): Promise<CalendarDay[]> {
  const end = endDate ?? kolkataBusinessDate();
  const endMs = new Date(`${end}T00:00:00Z`).getTime();
  const startMs = endMs - 34 * 86_400_000;
  const startDate = new Date(startMs).toISOString().slice(0, 10);

  const rows = await query<{
    reporting_date: string;
    report_type: string;
    late_flag: boolean;
  }>(
    `select reporting_date::text as reporting_date, report_type, late_flag
     from reports
     where team_id = $1 and reporting_date >= $2 and reporting_date <= $3`,
    [teamId, startDate, end],
  );

  const days: CalendarDay[] = [];
  for (let i = 0; i < 35; i++) {
    const d = new Date(startMs + i * 86_400_000).toISOString().slice(0, 10);
    const dayRows = rows.filter((r) => toDateStr(r.reporting_date) === d);
    const morning = dayRows.some((r) => r.report_type === 'morning');
    const eod = dayRows.some((r) => r.report_type === 'eod');
    days.push({
      date: d,
      morning,
      eod,
      both: morning && eod,
      late: dayRows.some((r) => r.late_flag),
    });
  }
  return days;
}

// ---------------------------------------------------------------------------
// Weekly summary (last 7 days)
// ---------------------------------------------------------------------------

export interface WeeklyTeamRow {
  team_id: string;
  team_name: string;
  current_streak: number;
  days: Array<{
    date: string;
    morning: boolean;
    eod: boolean;
    both: boolean;
    late: boolean;
  }>;
  totalBothDays: number;
  totalMissed: number;
}

export async function getWeeklySummary(endDate?: string): Promise<WeeklyTeamRow[]> {
  const end = endDate ?? kolkataBusinessDate();
  const endMs = new Date(`${end}T00:00:00Z`).getTime();
  const startDate = new Date(endMs - 6 * 86_400_000).toISOString().slice(0, 10);

  const [teams, reports, streaks] = await Promise.all([
    query<{ id: string; name: string }>('select id, name from teams where is_active = true order by name'),
    query<{ team_id: string; reporting_date: string; report_type: string; late_flag: boolean }>(
      `select team_id, reporting_date::text as reporting_date, report_type, late_flag
       from reports where reporting_date >= $1 and reporting_date <= $2`,
      [startDate, end],
    ),
    query<{ team_id: string; current_streak: number }>(
      'select team_id, current_streak from team_streaks',
    ),
  ]);

  const streakMap = new Map(streaks.map((s) => [s.team_id, s.current_streak]));
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    dates.push(new Date(endMs - (6 - i) * 86_400_000).toISOString().slice(0, 10));
  }

  return teams.map((t) => {
    const teamReports = reports.filter((r) => r.team_id === t.id);
    const days = dates.map((date) => {
      const dr = teamReports.filter((r) => toDateStr(r.reporting_date) === date);
      const morning = dr.some((r) => r.report_type === 'morning');
      const eod = dr.some((r) => r.report_type === 'eod');
      return { date, morning, eod, both: morning && eod, late: dr.some((r) => r.late_flag) };
    });
    const totalBothDays = days.filter((d) => d.both).length;
    return {
      team_id: t.id,
      team_name: t.name,
      current_streak: streakMap.get(t.id) ?? 0,
      days,
      totalBothDays,
      totalMissed: 7 - totalBothDays,
    };
  });
}

// ---------------------------------------------------------------------------
// Monthly summary (last 30 days rolled up per team)
// ---------------------------------------------------------------------------

export interface MonthlyTeamRow {
  team_id: string;
  team_name: string;
  current_streak: number;
  longest_streak: number;
  totalDays: number;
  bothDays: number;
  morningOnly: number;
  eodOnly: number;
  missedDays: number;
  lateDays: number;
  completionPct: number;
}

export async function getMonthlySummary(endDate?: string): Promise<MonthlyTeamRow[]> {
  const end = endDate ?? kolkataBusinessDate();
  const endMs = new Date(`${end}T00:00:00Z`).getTime();
  const startDate = new Date(endMs - 29 * 86_400_000).toISOString().slice(0, 10);
  const totalDays = 30;

  const [teams, reports, streaks] = await Promise.all([
    query<{ id: string; name: string }>('select id, name from teams where is_active = true order by name'),
    query<{ team_id: string; reporting_date: string; report_type: string; late_flag: boolean }>(
      `select team_id, reporting_date::text as reporting_date, report_type, late_flag
       from reports where reporting_date >= $1 and reporting_date <= $2`,
      [startDate, end],
    ),
    query<{ team_id: string; current_streak: number; longest_streak: number }>(
      'select team_id, current_streak, longest_streak from team_streaks',
    ),
  ]);

  const streakMap = new Map(streaks.map((s) => [s.team_id, s]));

  // Build a set of all business dates in the range
  const allDates: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    allDates.push(new Date(endMs - (totalDays - 1 - i) * 86_400_000).toISOString().slice(0, 10));
  }

  return teams.map((t) => {
    const teamReports = reports.filter((r) => r.team_id === t.id);
    let bothDays = 0, morningOnly = 0, eodOnly = 0, lateDays = 0;

    for (const date of allDates) {
      const dr = teamReports.filter((r) => toDateStr(r.reporting_date) === date);
      const m = dr.some((r) => r.report_type === 'morning');
      const e = dr.some((r) => r.report_type === 'eod');
      if (m && e) bothDays++;
      else if (m) morningOnly++;
      else if (e) eodOnly++;
      if (dr.some((r) => r.late_flag)) lateDays++;
    }

    const missedDays = totalDays - bothDays - morningOnly - eodOnly;
    const sk = streakMap.get(t.id);
    return {
      team_id: t.id,
      team_name: t.name,
      current_streak: sk?.current_streak ?? 0,
      longest_streak: sk?.longest_streak ?? 0,
      totalDays,
      bothDays,
      morningOnly,
      eodOnly,
      missedDays,
      lateDays,
      completionPct: Math.round((bothDays / totalDays) * 100),
    };
  });
}
