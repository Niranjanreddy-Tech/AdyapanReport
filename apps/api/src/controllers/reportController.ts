import type { Request, Response } from 'express';
import {
  createOrReviseReport,
  getReportById,
  listReports,
  reviseReport,
} from '../services/reportService.js';
import { assertTeamAccess } from '../middleware/auth.js';
import type { CreateReportBody, ListReportsQuery } from '../schemas/reports.js';

export async function postReport(req: Request, res: Response) {
  const body = req.body as CreateReportBody;
  assertTeamAccess(req.principal!, body.teamId);
  const result = await createOrReviseReport(req.principal!, body);
  res.status(result.revised ? 200 : 201).json({
    report: result.report,
    revised: result.revised,
    message: result.revised
      ? 'Report revised and saved successfully'
      : 'Report submitted and saved successfully',
  });
}

export async function getReports(req: Request, res: Response) {
  const result = await listReports(req.principal!, req.query as unknown as ListReportsQuery);
  res.json({
    reports: result.rows,
    pagination: {
      page: result.page,
      pageSize: result.pageSize,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / result.pageSize)),
    },
  });
}

export async function getReport(req: Request, res: Response) {
  const { reportId } = req.params as { reportId: string };
  const { report, revisions } = await getReportById(req.principal!, reportId);
  res.json({ report, revisions });
}

export async function patchReport(req: Request, res: Response) {
  const { reportId } = req.params as { reportId: string };
  const report = await reviseReport(req.principal!, reportId, req.body);
  res.json({ report, message: 'Report revised successfully' });
}
