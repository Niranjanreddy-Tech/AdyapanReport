import { query, getPool } from '../lib/db.js';
import { badRequest, conflict, forbidden, notFound, serverError } from '../lib/errors.js';
import { kolkataBusinessDate, isValidIsoDate } from '../lib/datetime.js';
import { validateAnswers } from './answerValidation.js';
import { getActiveTemplate } from './templateService.js';
import { recordAudit } from './auditService.js';
import { recalcStreak, toIstTime } from './streakService.js';
import { createNotification } from './notificationService.js';
import type { AuthPrincipal, Report, ReportRevision, ReportType } from '../types/domain.js';
import type { CreateReportBody, ListReportsQuery } from '../schemas/reports.js';

/** IST cutoff for morning reports — after this time = late */
const MORNING_LATE_CUTOFF_IST = '11:45';

function isLate(reportType: string, submittedAtIst: string): boolean {
  if (reportType !== 'morning') return false;
  return submittedAtIst > MORNING_LATE_CUTOFF_IST; // lexicographic HH:MM comparison works
}

function canReadAllTeams(principal: AuthPrincipal): boolean {
  return principal.role === 'owner' || principal.role === 'admin';
}

export async function createOrReviseReport(
  principal: AuthPrincipal,
  input: CreateReportBody,
): Promise<{ report: Report; revised: boolean }> {
  const reportingDate = input.reportingDate ?? kolkataBusinessDate();
  if (!isValidIsoDate(reportingDate)) throw badRequest('Invalid reporting date');

  const template = await getActiveTemplate(input.teamId, input.reportType as ReportType);
  if (!template) throw badRequest('No active report template configured for this team');

  const { issues, answers } = validateAnswers(template.questions, input.answers);
  if (issues.length > 0) throw badRequest('Report validation failed', issues);

  const existingRows = await query<Report>(
    `select * from reports
     where team_id = $1 and submitted_by = $2 and reporting_date = $3 and report_type = $4 limit 1`,
    [input.teamId, principal.userId, reportingDate, input.reportType],
  );
  const existing = existingRows[0];

  if (existing) {
    if (!input.allowRevision) {
      throw conflict('You already submitted this report for today', {
        reportId: existing.id,
        revisionNumber: existing.revision_number,
      });
    }
    return {
      report: await reviseExisting(principal, existing, answers, 'Resubmission'),
      revised: true,
    };
  }

  let created: Report[];
  try {
    const nowUtc = new Date().toISOString();
    const submittedAtIst = toIstTime(nowUtc);
    const lateFlag = isLate(input.reportType, submittedAtIst);

    created = await query<Report>(
      `insert into reports
         (team_id, template_id, submitted_by, report_type, reporting_date,
          status, answers, revision_number, late_flag, submitted_at_ist)
       values ($1,$2,$3,$4,$5,'submitted',$6,0,$7,$8) returning *`,
      [input.teamId, template.id, principal.userId, input.reportType, reportingDate,
       JSON.stringify(answers), lateFlag, submittedAtIst],
    );
  } catch (err) {
    if ((err as { code?: string }).code === '23505') {
      throw conflict('A report for this team/date/type already exists');
    }
    throw serverError('Failed to save report');
  }

  await recordAudit({
    actorUserId: principal.userId,
    action: 'report.create',
    resourceType: 'report',
    resourceId: created[0].id,
    metadata: { teamId: input.teamId, reportType: input.reportType, reportingDate },
  });

  // Fire-and-forget streak recalc + notification (never block the response)
  const report = created[0];
  void recalcStreak(input.teamId, reportingDate);
  void createNotification({
    teamId: input.teamId,
    reportId: report.id,
    type: report.late_flag ? 'report_late' : 'report_submitted',
    title: report.late_flag
      ? `⚠️ Late morning report`
      : `✅ Report submitted`,
    body: `${report.report_type === 'morning' ? 'Morning' : 'EOD'} report for ${reportingDate} at ${report.submitted_at_ist ?? ''}`,
  });

  return { report, revised: false };
}

async function reviseExisting(
  principal: AuthPrincipal,
  existing: Report,
  newAnswers: Report['answers'],
  reason: string,
): Promise<Report> {
  const nextRevision = existing.revision_number + 1;
  const client = await getPool().connect();
  try {
    await client.query('begin');
    await client.query(
      `insert into report_revisions (report_id, revision_number, previous_answers, revised_answers, revised_by, reason)
       values ($1,$2,$3,$4,$5,$6)`,
      [existing.id, nextRevision, JSON.stringify(existing.answers), JSON.stringify(newAnswers), principal.userId, reason],
    );
    const updated = await client.query<Report>(
      `update reports set answers = $1, status = 'revised', revision_number = $2 where id = $3 returning *`,
      [JSON.stringify(newAnswers), nextRevision, existing.id],
    );
    await client.query('commit');

    await recordAudit({
      actorUserId: principal.userId,
      action: 'report.revise',
      resourceType: 'report',
      resourceId: existing.id,
      metadata: { revisionNumber: nextRevision },
    });

    return updated.rows[0];
  } catch (err) {
    await client.query('rollback');
    throw serverError('Failed to revise report');
  } finally {
    client.release();
  }
}

export async function reviseReport(
  principal: AuthPrincipal,
  reportId: string,
  input: { answers: Report['answers']; reason?: string },
): Promise<Report> {
  const rows = await query<Report>('select * from reports where id = $1 limit 1', [reportId]);
  const report = rows[0];
  if (!report) throw notFound('Report not found');

  const isOwnerAdmin = canReadAllTeams(principal);
  if (report.submitted_by !== principal.userId && !isOwnerAdmin) {
    throw forbidden('You cannot revise this report');
  }

  const template = await getActiveTemplate(report.team_id, report.report_type);
  if (!template) throw badRequest('No active template to validate against');

  const { issues, answers } = validateAnswers(template.questions, input.answers);
  if (issues.length > 0) throw badRequest('Report validation failed', issues);

  return reviseExisting(principal, report, answers, input.reason ?? 'Manual revision');
}

export async function getReportById(
  principal: AuthPrincipal,
  reportId: string,
): Promise<{ report: Report; revisions: ReportRevision[] }> {
  const rows = await query<Report>('select * from reports where id = $1 limit 1', [reportId]);
  const report = rows[0];
  if (!report) throw notFound('Report not found');

  const allowed =
    canReadAllTeams(principal) ||
    report.submitted_by === principal.userId ||
    principal.teamIds.includes(report.team_id);
  if (!allowed) throw forbidden('You cannot view this report');

  const revisions = await query<ReportRevision>(
    'select * from report_revisions where report_id = $1 order by revision_number asc',
    [reportId],
  );

  return { report, revisions };
}

export interface ListResult {
  rows: Report[];
  total: number;
  page: number;
  pageSize: number;
}

export async function listReports(
  principal: AuthPrincipal,
  q: ListReportsQuery,
): Promise<ListResult> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (!canReadAllTeams(principal)) {
    const teamList = principal.teamIds.length ? principal.teamIds : ['00000000-0000-0000-0000-000000000000'];
    params.push(principal.userId);
    const selfIdx = params.length;
    params.push(teamList);
    const teamsIdx = params.length;
    where.push(`(submitted_by = $${selfIdx} or team_id = any($${teamsIdx}))`);
  }
  if (q.teamId) {
    params.push(q.teamId);
    where.push(`team_id = $${params.length}`);
  }
  if (q.reportType) {
    params.push(q.reportType);
    where.push(`report_type = $${params.length}`);
  }
  if (q.status) {
    params.push(q.status);
    where.push(`status = $${params.length}`);
  }
  if (q.submittedBy) {
    // H5: Non-owners may only filter by their own userId to prevent IDOR
    const allowedId = canReadAllTeams(principal) ? q.submittedBy : principal.userId;
    params.push(allowedId);
    where.push(`submitted_by = $${params.length}`);
  }
  if (q.dateFrom) {
    params.push(q.dateFrom);
    where.push(`reporting_date >= $${params.length}`);
  }
  if (q.dateTo) {
    params.push(q.dateTo);
    where.push(`reporting_date <= $${params.length}`);
  }
  if (q.search) {
    params.push(`%${q.search.toLowerCase()}%`);
    where.push(`(lower(report_type) like $${params.length} or lower(answers::text) like $${params.length})`);
  }

  const whereSql = where.length ? `where ${where.join(' and ')}` : '';
  const sortBy =
    q.sortBy && ['reporting_date', 'submitted_at', 'report_type'].includes(q.sortBy)
      ? q.sortBy
      : 'reporting_date';
  const sortDir = q.sortDir === 'asc' ? 'asc' : 'desc';

  let total = 0;
  let rows: Report[];
  try {
    const countRows = await query<{ count: string }>(
      `select count(*)::text as count from reports ${whereSql}`,
      params,
    );
    total = Number(countRows[0]?.count ?? 0);

    const limit = q.pageSize;
    const offset = (q.page - 1) * q.pageSize;
    const pagedParams = [...params, limit, offset];
    rows = await query<Report>(
      `select * from reports ${whereSql} order by ${sortBy} ${sortDir}
       limit $${pagedParams.length - 1} offset $${pagedParams.length}`,
      pagedParams,
    );
  } catch {
    throw serverError('Failed to list reports');
  }

  return { rows, total, page: q.page, pageSize: q.pageSize };
}
