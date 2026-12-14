import { query } from '../lib/db.js';
import { serverError } from '../lib/errors.js';
import { kolkataBusinessDate } from '../lib/datetime.js';
import type { AnswerValue, Report, Team } from '../types/domain.js';

interface SummaryFilters {
  dateFrom?: string;
  dateTo?: string;
  teamId?: string;
}

function numeric(v: AnswerValue | undefined): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v);
  return 0;
}

/** Sums any answer whose field_key contains one of the hints across reports. */
function sumByHints(reports: Report[], hints: string[]): number {
  let total = 0;
  for (const r of reports) {
    for (const [key, value] of Object.entries(r.answers)) {
      if (hints.some((h) => key.includes(h))) total += numeric(value);
    }
  }
  return total;
}

export async function getSummary(filters: SummaryFilters) {
  const today = kolkataBusinessDate();
  const from = filters.dateFrom ?? today;
  const to = filters.dateTo ?? today;

  let reports: Report[];
  let teams: Team[];
  try {
    reports = filters.teamId
      ? await query<Report>(
          'select * from reports where reporting_date >= $1 and reporting_date <= $2 and team_id = $3',
          [from, to, filters.teamId],
        )
      : await query<Report>(
          'select * from reports where reporting_date >= $1 and reporting_date <= $2',
          [from, to],
        );
    teams = await query<Team>('select * from teams where is_active = true');
  } catch {
    throw serverError('Failed to compute dashboard summary');
  }
  const teamCount = filters.teamId ? 1 : teams.length;

  const morning = reports.filter((r) => r.report_type === 'morning');
  const eod = reports.filter((r) => r.report_type === 'eod');

  // Expected = one morning + one eod per active team per day in range.
  const dayCount = daysBetween(from, to);
  const expectedPerType = teamCount * dayCount;

  return {
    range: { from, to },
    totals: {
      reportsToday: reports.filter((r) => String(r.reporting_date).slice(0, 10) === today).length,
      reportsInRange: reports.length,
    },
    morning: {
      submitted: morning.length,
      expected: expectedPerType,
      pending: Math.max(0, expectedPerType - morning.length),
    },
    eod: {
      submitted: eod.length,
      expected: expectedPerType,
      pending: Math.max(0, expectedPerType - eod.length),
    },
    attendance: {
      present: sumByHints(reports, ['present']),
      absent: sumByHints(reports, ['absent']),
      lateLogins: sumByHints(reports, ['late']),
    },
    sales: {
      leadsGenerated: sumByHints(eod, ['leads_generated', 'leads']),
      paymentsReceived: sumByHints(eod, ['payments_received', 'payments']),
      revenueReceived: sumByHints(eod, ['revenue_generated', 'revenue_received']),
      revenueProjected: sumByHints(eod, ['revenue_projected']),
      pendingPayment: sumByHints(eod, ['pending_payment']),
    },
    tech: {
      tasksCompleted: sumByHints(eod, ['tasks_completed']),
      tasksPending: sumByHints(eod, ['pending_tasks', 'tasks_pending']),
      deploymentsCompleted: sumByHints(eod, ['deployments_completed', 'deployments']),
    },
    hr: {
      resignations: sumByHints(reports, ['resignation']),
      hiringAccepted: sumByHints(eod, ['people_accepted', 'accepted']),
      tposReached: sumByHints(eod, ['tpos_reached', 'tpo_reached']),
    },
  };
}

export async function getTeamStatus(filters: SummaryFilters) {
  const today = kolkataBusinessDate();
  const date = filters.dateFrom ?? today;

  let teams: Team[];
  let rows: { team_id: string; report_type: string }[];
  try {
    teams = await query<Team>('select * from teams where is_active = true order by name');
    rows = await query<{ team_id: string; report_type: string }>(
      'select team_id, report_type from reports where reporting_date = $1',
      [date],
    );
  } catch {
    throw serverError('Failed to load team status');
  }

  return teams.map((t) => {
    const forTeam = rows.filter((r) => r.team_id === t.id);
    return {
      teamId: t.id,
      teamName: t.name,
      slug: t.slug,
      morningSubmitted: forTeam.some((r) => r.report_type === 'morning'),
      eodSubmitted: forTeam.some((r) => r.report_type === 'eod'),
    };
  });
}

function daysBetween(from: string, to: string): number {
  const a = new Date(`${from}T00:00:00Z`).getTime();
  const b = new Date(`${to}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 1;
  return Math.floor((b - a) / 86_400_000) + 1;
}

// ---------------------------------------------------------------------------
// Rich analytics for the owner dashboard
// ---------------------------------------------------------------------------

/** Vertical grouping used for attendance + section tables. */
const VERTICAL_BY_SLUG: Record<string, string> = {
  'hr-team': 'HR',
  'tech-team': 'Tech',
  'postsales-ops': 'Postsales and Ops',
  manager: 'Managers',
};
function verticalFor(slug: string): string {
  if (VERTICAL_BY_SLUG[slug]) return VERTICAL_BY_SLUG[slug];
  // Everything else (TEAM *) is a Sales / Lead Gen vertical
  return 'Sales';
}

function firstNumber(answers: Record<string, AnswerValue>, hints: string[]): number {
  for (const [key, value] of Object.entries(answers)) {
    if (hints.some((h) => key.includes(h))) return numeric(value);
  }
  return 0;
}
function firstString(answers: Record<string, AnswerValue>, hints: string[]): string {
  for (const [key, value] of Object.entries(answers)) {
    if (hints.some((h) => key.includes(h)) && typeof value === 'string' && value.trim()) {
      return value;
    }
  }
  return '';
}

export interface TeamPerformanceRow {
  teamId: string;
  teamName: string;
  slug: string;
  vertical: string;
  submitterName: string;
  working: number;
  leads: number;
  payments: number;
  revenueGenerated: number;
  revenueProjected: number;
  pendingPayment: number;
  target: number;
  targetMet: boolean;
  morningSubmitted: boolean;
  eodSubmitted: boolean;
}

/**
 * One combined analytics payload driving the whole owner dashboard.
 * Everything is computed from persisted reports for the given business date
 * (defaults to today in Asia/Kolkata). A 7-day trend is also returned.
 */
export async function getAnalytics(filters: SummaryFilters) {
  const today = kolkataBusinessDate();
  const from = filters.dateFrom ?? today;
  const to = filters.dateTo ?? from;

  let teams: Team[];
  let reports: Report[];
  try {
    teams = await query<Team>('select * from teams where is_active = true order by name');
    reports = await query<Report>(
      'select * from reports where reporting_date >= $1 and reporting_date <= $2 order by reporting_date desc',
      [from, to],
    );
  } catch {
    throw serverError('Failed to load analytics');
  }
  if (filters.teamId) teams = teams.filter((t) => t.id === filters.teamId);
  if (filters.teamId) reports = reports.filter((r) => r.team_id === filters.teamId);

  const reportsByTeam = new Map<string, Report[]>();
  for (const r of reports) {
    const list = reportsByTeam.get(r.team_id) ?? [];
    list.push(r);
    reportsByTeam.set(r.team_id, list);
  }

  // Per-team performance (aggregated over [from, to]; missing status checked on `to`)
  const performance: TeamPerformanceRow[] = teams.map((t) => {
    const teamReports = reportsByTeam.get(t.id) ?? [];
    const mornings = teamReports.filter((r) => r.report_type === 'morning');
    const eods = teamReports.filter((r) => r.report_type === 'eod');
    const latestMorning = mornings[0];
    const latestEod = eods[0];
    const latestSrc = latestEod?.answers ?? latestMorning?.answers ?? {};

    const sumEod = (hints: string[]) => eods.reduce((acc, r) => acc + firstNumber(r.answers, hints), 0);
    const target =
      mornings.reduce(
        (acc, r) => acc + firstNumber(r.answers, ['sales_target', 'target', 'next_hiring_target']),
        0,
      ) || eods.reduce((acc, r) => acc + firstNumber(r.answers, ['target']), 0);
    const payments = sumEod(['payments_received', 'payments']);

    return {
      teamId: t.id,
      teamName: t.name,
      slug: t.slug,
      vertical: verticalFor(t.slug),
      submitterName: firstString(latestSrc, ['your_name', 'name']),
      working: firstNumber(latestSrc, ['people_working', 'total_working_people', 'total_employees_working', 'total_strength']),
      leads: sumEod(['leads_generated', 'leads']),
      payments,
      revenueGenerated: sumEod(['revenue_generated', 'revenue_received']),
      revenueProjected: sumEod(['revenue_projected']),
      pendingPayment: sumEod(['pending_payment']),
      target,
      targetMet: target > 0 ? payments >= target : false,
      morningSubmitted: mornings.some((r) => String(r.reporting_date).slice(0, 10) === to),
      eodSubmitted: eods.some((r) => String(r.reporting_date).slice(0, 10) === to),
    };
  });

  // Missing-report tracking (on `to` date)
  const morningMissing = teams.filter((t) => !performance.find((p) => p.teamId === t.id)?.morningSubmitted);
  const eodMissing = teams.filter((t) => !performance.find((p) => p.teamId === t.id)?.eodSubmitted);

  // Vertical-wise login (morning) attendance
  const verticals = ['Sales', 'Lead Gen', 'HR', 'Postsales and Ops', 'Tech'];
  const attendanceByVertical = verticals.map((v) => {
    let present = 0;
    let absent = 0;
    const absentTeams: string[] = [];
    for (const t of teams) {
      // Lead Gen shares the Sales vertical teams; count both into Sales + Lead Gen
      const matches =
        verticalFor(t.slug) === v || (v === 'Lead Gen' && verticalFor(t.slug) === 'Sales');
      if (!matches) continue;
      const mornings = (reportsByTeam.get(t.id) ?? []).filter((r) => r.report_type === 'morning');
      for (const morning of mornings) {
        const p =
          v === 'Lead Gen'
            ? firstNumber(morning.answers, ['working_on_lead_gen'])
            : firstNumber(morning.answers, ['present', 'working_on_sales', 'total_working_people', 'total_employees_working']);
        const a = firstNumber(morning.answers, ['absent', 'casual_leave', 'half_day']);
        present += p;
        absent += a;
        if (a > 0 && !absentTeams.includes(t.name)) absentTeams.push(t.name);
      }
    }
    return { vertical: v, present, absent, absentTeams };
  });

  // Section tables
  const salesTable = performance.filter((p) => p.vertical === 'Sales');
  const leadGenTable = performance
    .filter((p) => p.vertical === 'Sales')
    .map((p) => ({
      teamId: p.teamId,
      teamName: p.teamName,
      submitterName: p.submitterName,
      working: p.working,
      leads: p.leads,
      qualified: p.leads, // qualified tracked as leads unless a separate field exists
      campaigns: 0,
      whatsappGroups: 0,
      participants: 0,
    }));
  const managersTable = performance
    .filter((p) => p.vertical === 'Managers')
    .map((p) => ({ teamName: p.teamName, submitterName: p.submitterName, payments: p.payments, revenueGenerated: p.revenueGenerated }));

  // Status cards for support verticals
  const statusCards = teams
    .filter((t) => ['HR', 'Postsales and Ops', 'Tech'].includes(verticalFor(t.slug)))
    .map((t) => {
      const p = performance.find((x) => x.teamId === t.id);
      return {
        teamName: t.name,
        vertical: verticalFor(t.slug),
        status: p?.morningSubmitted || p?.eodSubmitted ? 'Submitted' : 'Not submitted',
      };
    });

  // Revenue comparison (Sales vs Postsales/Ops)
  const sum = (rows: TeamPerformanceRow[], k: keyof TeamPerformanceRow) =>
    rows.reduce((acc, r) => acc + (typeof r[k] === 'number' ? (r[k] as number) : 0), 0);
  const postsales = performance.filter((p) => p.vertical === 'Postsales and Ops');
  const revenueComparison = {
    salesRevenue: sum(salesTable, 'revenueGenerated'),
    postsalesRevenue: sum(postsales, 'revenueGenerated'),
    salesPending: sum(salesTable, 'pendingPayment'),
    postsalesPending: sum(postsales, 'pendingPayment'),
  };

  const totals = {
    morningSubmitted: performance.filter((p) => p.morningSubmitted).length,
    eodSubmitted: performance.filter((p) => p.eodSubmitted).length,
    salesWorking: sum(salesTable, 'working'),
    payments: sum(performance, 'payments'),
    revenueGenerated: sum(performance, 'revenueGenerated'),
    revenueProjected: sum(performance, 'revenueProjected'),
    pendingPayment: sum(performance, 'pendingPayment'),
    targetMet: performance.filter((p) => p.targetMet).length,
    targetTeams: performance.filter((p) => p.target > 0).length,
  };

  const trend = await getSubmissionTrend(to, filters.teamId);

  return {
    date: to,
    generatedAt: new Date().toISOString(),
    teamCount: teams.length,
    totals,
    performance,
    salesTable,
    leadGenTable,
    managersTable,
    statusCards,
    attendanceByVertical,
    revenueComparison,
    missing: {
      morning: morningMissing.map((t) => ({ teamId: t.id, teamName: t.name })),
      eod: eodMissing.map((t) => ({ teamId: t.id, teamName: t.name })),
    },
    trend,
  };
}

/** Last 7 business days of morning/eod submission counts, ending on `endDate`. */
async function getSubmissionTrend(endDate: string, teamId?: string) {
  const end = new Date(`${endDate}T00:00:00Z`);
  const start = new Date(end.getTime() - 6 * 86_400_000);
  const startStr = start.toISOString().slice(0, 10);

  let rows: { reporting_date: string; report_type: string }[];
  try {
    rows = teamId
      ? await query<{ reporting_date: string; report_type: string }>(
          'select reporting_date, report_type from reports where reporting_date >= $1 and reporting_date <= $2 and team_id = $3',
          [startStr, endDate, teamId],
        )
      : await query<{ reporting_date: string; report_type: string }>(
          'select reporting_date, report_type from reports where reporting_date >= $1 and reporting_date <= $2',
          [startStr, endDate],
        );
  } catch {
    throw serverError('Failed to load trend');
  }

  const days: { date: string; morning: number; eod: number }[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(start.getTime() + i * 86_400_000).toISOString().slice(0, 10);
    days.push({
      date: d,
      morning: rows.filter((r) => String(r.reporting_date).slice(0, 10) === d && r.report_type === 'morning').length,
      eod: rows.filter((r) => String(r.reporting_date).slice(0, 10) === d && r.report_type === 'eod').length,
    });
  }
  return days;
}
