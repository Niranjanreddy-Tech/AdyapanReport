import type { Request, Response } from 'express';
import { getAnalytics, getSummary, getTeamStatus } from '../services/dashboardService.js';
import { listReports } from '../services/reportService.js';
import { reportsToCsv } from '../services/exportService.js';
import { query as dbQuery } from '../lib/db.js';
import type { ListReportsQuery } from '../schemas/reports.js';
import type { Team } from '../types/domain.js';

export async function getDashboardSummary(req: Request, res: Response) {
  const q = req.query as { dateFrom?: string; dateTo?: string; teamId?: string };
  const summary = await getSummary(q);
  res.json({ summary });
}

export async function getDashboardTeamStatus(req: Request, res: Response) {
  const q = req.query as { dateFrom?: string; teamId?: string };
  const teamStatus = await getTeamStatus(q);
  res.json({ teamStatus });
}

export async function getDashboardAnalytics(req: Request, res: Response) {
  const q = req.query as { dateFrom?: string; dateTo?: string; teamId?: string };
  const analytics = await getAnalytics(q);
  res.json({ analytics });
}

export async function getReportsExport(req: Request, res: Response) {
  // Export everything matching filters (owner/admin only route)
  const query = {
    ...(req.query as unknown as ListReportsQuery),
    page: 1,
    pageSize: 1000,
  } as ListReportsQuery;
  const result = await listReports(req.principal!, query);

  const teamsData = await dbQuery<Pick<Team, 'id' | 'name'>>('select id, name from teams');
  const teamNames: Record<string, string> = {};
  for (const t of teamsData) {
    teamNames[t.id] = t.name;
  }

  const csv = reportsToCsv(result.rows, teamNames);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="adyapan-reports-${new Date().toISOString().slice(0, 10)}.csv"`,
  );
  res.send(csv);
}
