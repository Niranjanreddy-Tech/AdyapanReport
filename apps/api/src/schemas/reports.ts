import { z } from 'zod';
import { isoDate, paginationQuery, uuid } from './common.js';

export const answerValue = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.array(z.string()),
  z.null(),
]);

export const dashboardQuery = z.object({
  dateFrom: isoDate.optional(),
  dateTo: isoDate.optional(),
  teamId: uuid.optional(),
});

export const historyQuery = paginationQuery.extend({
  teamId: uuid.optional(),
  dateFrom: isoDate.optional(),
  dateTo: isoDate.optional(),
  reportType: z.enum(['morning', 'eod']).optional(),
});

export const calendarQuery = z.object({
  end: isoDate.optional(),
});

/** Export: cap at 5000 rows max to prevent memory blow-up */
export const exportQuery = paginationQuery.extend({
  teamId: uuid.optional(),
  reportType: z.enum(['morning', 'eod']).optional(),
  status: z.enum(['submitted', 'revised']).optional(),
  dateFrom: isoDate.optional(),
  dateTo: isoDate.optional(),
}).transform((q) => ({ ...q, page: 1, pageSize: Math.min(q.pageSize, 5000) }));

export const createReportBody = z.object({
  teamId: uuid,
  reportType: z.enum(['morning', 'eod']),
  reportingDate: isoDate.optional(),
  answers: z.record(answerValue),
  allowRevision: z.boolean().optional().default(false),
});

export const updateReportBody = z.object({
  answers: z.record(answerValue),
  reason: z.string().max(500).optional(),
});

export const listReportsQuery = paginationQuery.extend({
  teamId: uuid.optional(),
  reportType: z.enum(['morning', 'eod']).optional(),
  status: z.enum(['submitted', 'revised']).optional(),
  submittedBy: uuid.optional(),
  dateFrom: isoDate.optional(),
  dateTo: isoDate.optional(),
  search: z.string().max(200).optional(),
});

export const reportIdParam = z.object({ reportId: uuid });
export const teamIdParam = z.object({ teamId: uuid });

export type CreateReportBody = z.infer<typeof createReportBody>;
export type UpdateReportBody = z.infer<typeof updateReportBody>;
export type ListReportsQuery = z.infer<typeof listReportsQuery>;
