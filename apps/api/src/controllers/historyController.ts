import type { Request, Response } from 'express';
import {
  getTeamHistory,
  getTeamCalendar,
  getWeeklySummary,
  getMonthlySummary,
} from '../services/historyService.js';
import { getStreakLeaderboard } from '../services/streakService.js';
import { assertTeamAccess } from '../middleware/auth.js';

export async function getHistory(req: Request, res: Response) {
  const q = req.query as {
    teamId?: string;
    dateFrom?: string;
    dateTo?: string;
    reportType?: string;
    page?: string;
    pageSize?: string;
  };
  const isOwner = req.principal?.role === 'owner' || req.principal?.role === 'admin';

  let filterTeamId = q.teamId;
  let filterTeamIds: string[] | undefined = undefined;

  if (isOwner) {
    filterTeamId = q.teamId;
  } else {
    // Non-owner: CAN ONLY see their own team(s)
    if (filterTeamId) {
      assertTeamAccess(req.principal!, filterTeamId);
    } else {
      filterTeamIds = req.principal?.teamIds ?? [];
    }
  }

  const { rows, total } = await getTeamHistory({
    teamId: filterTeamId,
    teamIds: filterTeamIds,
    dateFrom: q.dateFrom,
    dateTo: q.dateTo,
    reportType: q.reportType,
    page: Number(q.page ?? 1),
    pageSize: Number(q.pageSize ?? 30),
  });
  res.json({ rows, total });
}

export async function getCalendar(req: Request, res: Response) {
  const { teamId } = req.params as { teamId: string };
  assertTeamAccess(req.principal!, teamId);
  const { end } = req.query as { end?: string };
  const calendar = await getTeamCalendar(teamId, end);
  res.json({ calendar });
}

export async function getWeekly(req: Request, res: Response) {
  const { end } = req.query as { end?: string };
  const summary = await getWeeklySummary(end);
  res.json({ summary });
}

export async function getMonthly(req: Request, res: Response) {
  const { end } = req.query as { end?: string };
  const summary = await getMonthlySummary(end);
  res.json({ summary });
}

export async function getLeaderboard(req: Request, res: Response) {
  const leaderboard = await getStreakLeaderboard();
  res.json({ leaderboard });
}
