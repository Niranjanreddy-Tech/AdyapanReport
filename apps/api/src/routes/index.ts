import { Router } from 'express';
import { authenticate, requireAuth, requireOwnerAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimit.js';

import { passcodeExchangeBody, patchProfileBody } from '../schemas/auth.js';
import {
  listReportsQuery, createReportBody, updateReportBody, reportIdParam,
  dashboardQuery, historyQuery, calendarQuery, exportQuery,
} from '../schemas/reports.js';
import {
  createTemplateBody,
  updateTemplateBody,
  templateIdParam,
  createTeamBody,
  updateTeamBody,
  teamIdParam,
  deleteTeamQuery,
} from '../schemas/admin.js';

import { getMe, postPasscodeExchange, patchProfile, postSignOut } from '../controllers/authController.js';
import {
  getTeams,
  getTeamTemplates,
  patchTeam,
  postTeam,
  deleteTeamHandler,
  postTeamPasscode,
  deleteTeamPasscode,
  getTeamPasscodes,
} from '../controllers/teamController.js';
import { getHistory, getCalendar, getWeekly, getMonthly, getLeaderboard } from '../controllers/historyController.js';
import { getNotifications, patchMarkRead, deleteNotificationsHandler } from '../controllers/notificationController.js';
import {
  getReport,
  getReports,
  patchReport,
  postReport,
} from '../controllers/reportController.js';
import {
  getDashboardAnalytics,
  getDashboardSummary,
  getDashboardTeamStatus,
  getReportsExport,
} from '../controllers/dashboardController.js';
import {
  getTemplate,
  patchTemplate,
  postTemplate,
} from '../controllers/templateController.js';

export const router = Router();

// ---- Auth ----
router.post(
  '/auth/passcode',
  authLimiter,
  validate({ body: passcodeExchangeBody }),
  asyncHandler(postPasscodeExchange),
);
router.get('/auth/me', authenticate, requireAuth, asyncHandler(getMe));
router.patch('/auth/profile', authenticate, requireAuth, validate({ body: patchProfileBody }), asyncHandler(patchProfile));
router.post('/auth/signout', asyncHandler(postSignOut));

// ---- Teams (authenticated) ----
router.get('/teams', authenticate, requireAuth, asyncHandler(getTeams));
router.get(
  '/teams/:teamId/templates',
  authenticate,
  requireAuth,
  validate({ params: teamIdParam }),
  asyncHandler(getTeamTemplates),
);

// ---- Reports ----
router.get(
  '/reports',
  authenticate,
  requireAuth,
  validate({ query: listReportsQuery }),
  asyncHandler(getReports),
);
router.get(
  '/reports/:reportId',
  authenticate,
  requireAuth,
  validate({ params: reportIdParam }),
  asyncHandler(getReport),
);
router.post(
  '/reports',
  authenticate,
  requireAuth,
  validate({ body: createReportBody }),
  asyncHandler(postReport),
);
router.patch(
  '/reports/:reportId',
  authenticate,
  requireAuth,
  validate({ params: reportIdParam, body: updateReportBody }),
  asyncHandler(patchReport),
);

// ---- Dashboard (owner/admin) ----
router.get('/dashboard/summary', authenticate, requireOwnerAdmin, validate({ query: dashboardQuery }), asyncHandler(getDashboardSummary));
router.get('/dashboard/team-status', authenticate, requireOwnerAdmin, validate({ query: dashboardQuery }), asyncHandler(getDashboardTeamStatus));
router.get('/dashboard/analytics', authenticate, requireOwnerAdmin, validate({ query: dashboardQuery }), asyncHandler(getDashboardAnalytics));
router.get('/exports/reports', authenticate, requireOwnerAdmin, validate({ query: exportQuery }), asyncHandler(getReportsExport));

// ---- Admin templates/teams (owner/admin) ----
router.get(
  '/admin/templates/:templateId',
  authenticate,
  requireOwnerAdmin,
  validate({ params: templateIdParam }),
  asyncHandler(getTemplate),
);
router.post(
  '/admin/templates',
  authenticate,
  requireOwnerAdmin,
  validate({ body: createTemplateBody }),
  asyncHandler(postTemplate),
);
router.patch(
  '/admin/templates/:templateId',
  authenticate,
  requireOwnerAdmin,
  validate({ params: templateIdParam, body: updateTemplateBody }),
  asyncHandler(patchTemplate),
);
router.post(
  '/admin/teams',
  authenticate,
  requireOwnerAdmin,
  validate({ body: createTeamBody }),
  asyncHandler(postTeam),
);
router.patch(
  '/admin/teams/:teamId',
  authenticate,
  requireOwnerAdmin,
  validate({ params: teamIdParam, body: updateTeamBody }),
  asyncHandler(patchTeam),
);
router.delete(
  '/admin/teams/:teamId',
  authenticate,
  requireOwnerAdmin,
  validate({ params: teamIdParam, query: deleteTeamQuery }),
  asyncHandler(deleteTeamHandler),
);
// Passcode management
router.get('/admin/teams/passcodes', authenticate, requireOwnerAdmin, asyncHandler(getTeamPasscodes));
router.post('/admin/teams/:teamId/passcode', authenticate, requireOwnerAdmin, asyncHandler(postTeamPasscode));
router.delete('/admin/teams/:teamId/passcode', authenticate, requireOwnerAdmin, validate({ params: teamIdParam }), asyncHandler(deleteTeamPasscode));

// ---- History + calendar (authenticated members) ----
router.get('/history', authenticate, requireAuth, validate({ query: historyQuery }), asyncHandler(getHistory));
router.get('/teams/:teamId/calendar', authenticate, requireAuth, validate({ params: teamIdParam, query: calendarQuery }), asyncHandler(getCalendar));
// ---- Weekly / monthly summaries (owner/admin) ----
router.get('/dashboard/leaderboard', authenticate, requireOwnerAdmin, asyncHandler(getLeaderboard));
router.get('/dashboard/weekly', authenticate, requireOwnerAdmin, validate({ query: dashboardQuery }), asyncHandler(getWeekly));
router.get('/dashboard/monthly', authenticate, requireOwnerAdmin, validate({ query: dashboardQuery }), asyncHandler(getMonthly));

import { streamNotifications } from '../controllers/sseController.js';

// ---- Notifications (owner/admin) ----
router.get('/notifications', authenticate, requireOwnerAdmin, asyncHandler(getNotifications));
router.patch('/notifications/mark-read', authenticate, requireOwnerAdmin, asyncHandler(patchMarkRead));
router.delete('/notifications', authenticate, requireOwnerAdmin, asyncHandler(deleteNotificationsHandler));
// SSE stream — kept separate from asyncHandler because it never resolves
router.get('/notifications/stream', authenticate, requireOwnerAdmin, (req, res) => {
  void streamNotifications(req, res);
});
