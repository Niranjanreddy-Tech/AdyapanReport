/**
 * OpenAPI 3.0 specification for the Adyapan Daily Reports API.
 * Served as JSON at GET /api/docs/openapi.json
 * Rendered as Swagger UI at GET /api/docs
 */
export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Adyapan Daily Reports API',
    version: '1.0.0',
    description:
      'Internal reporting API for Adyapan Edutech. All routes except /health and /auth/passcode require authentication via HttpOnly session cookie or x-team-session header.',
    contact: { name: 'Adyapan Tech', url: 'https://report.adyapan.com' },
  },
  servers: [
    { url: 'https://adyapan-report-kx3x.vercel.app', description: 'Production' },
    { url: 'http://localhost:4000', description: 'Local development' },
  ],
  tags: [
    { name: 'Auth', description: 'Authentication and session management' },
    { name: 'Teams', description: 'Team listing and template access' },
    { name: 'Reports', description: 'Submit, list and revise reports' },
    { name: 'Dashboard', description: 'Owner/admin analytics (restricted)' },
    { name: 'History', description: 'Report history and calendar heatmap' },
    { name: 'Notifications', description: 'Real-time notification stream and management' },
    { name: 'Admin', description: 'Template and team management (owner/admin only)' },
    { name: 'Health', description: 'Health check endpoints' },
  ],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'adyapan_session',
        description: 'HttpOnly session cookie set by POST /api/auth/passcode',
      },
      headerAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'x-team-session',
        description: 'Alternative: pass the session token as a header',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'unauthorized' },
              message: { type: 'string', example: 'Authentication required' },
              details: { type: 'array', items: { type: 'object' }, nullable: true },
            },
          },
        },
      },
      Team: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'TEAM Harry' },
          slug: { type: 'string', example: 'team-harry' },
          is_active: { type: 'boolean' },
          current_streak: { type: 'integer', example: 5 },
          longest_streak: { type: 'integer', example: 10 },
          last_streak_date: { type: 'string', format: 'date', nullable: true },
        },
      },
      Report: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          team_id: { type: 'string', format: 'uuid' },
          report_type: { type: 'string', enum: ['morning', 'eod'] },
          reporting_date: { type: 'string', format: 'date' },
          status: { type: 'string', enum: ['submitted', 'revised'] },
          answers: { type: 'object', additionalProperties: true },
          revision_number: { type: 'integer' },
          late_flag: { type: 'boolean' },
          submitted_at_ist: { type: 'string', example: '09:30', nullable: true },
          submitted_at: { type: 'string', format: 'date-time' },
        },
      },
      Me: {
        type: 'object',
        properties: {
          userId: { type: 'string', format: 'uuid' },
          role: { type: 'string', enum: ['owner', 'admin', 'manager', 'member'] },
          fullName: { type: 'string', nullable: true },
          isActive: { type: 'boolean' },
          teamIds: { type: 'array', items: { type: 'string', format: 'uuid' } },
          isOwner: { type: 'boolean' },
        },
      },
      Notification: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          team_id: { type: 'string', format: 'uuid', nullable: true },
          team_name: { type: 'string', nullable: true },
          type: { type: 'string', example: 'report_submitted' },
          title: { type: 'string' },
          body: { type: 'string', nullable: true },
          is_read: { type: 'boolean' },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          pageSize: { type: 'integer' },
          total: { type: 'integer' },
          totalPages: { type: 'integer' },
        },
      },
    },
  },
  security: [{ cookieAuth: [] }, { headerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        security: [],
        responses: { '200': { description: 'Service healthy', content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string', example: 'ok' }, timestamp: { type: 'string', format: 'date-time' } } } } } } },
      },
    },
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'API health check',
        security: [],
        responses: { '200': { description: 'API healthy' } },
      },
    },
    '/api/auth/passcode': {
      post: {
        tags: ['Auth'],
        summary: 'Exchange passcode for session',
        description: 'Verifies the passcode (bcrypt+pepper) and sets an HttpOnly session cookie. Also returns the token in the body for header-based clients.',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['passcode'], properties: { passcode: { type: 'string', minLength: 1, maxLength: 200, example: 'tech-2026' } } } } },
        },
        responses: {
          '200': { description: 'Session created', content: { 'application/json': { schema: { type: 'object', properties: { session: { type: 'string' }, role: { type: 'string' }, teamIds: { type: 'array', items: { type: 'string' } }, isOwner: { type: 'boolean' } } } } } },
          '400': { description: 'Validation error' },
          '401': { description: 'Invalid passcode' },
          '429': { description: 'Too many attempts' },
        },
      },
    },
    '/api/auth/signout': {
      post: {
        tags: ['Auth'],
        summary: 'Sign out (clears session cookie)',
        responses: { '200': { description: 'Signed out' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get current user profile',
        responses: {
          '200': { description: 'Current user', content: { 'application/json': { schema: { $ref: '#/components/schemas/Me' } } } },
          '401': { description: 'Not authenticated' },
        },
      },
    },
    '/api/auth/profile': {
      patch: {
        tags: ['Auth'],
        summary: 'Update display name',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['fullName'], properties: { fullName: { type: 'string', minLength: 1, maxLength: 80 } } } } } },
        responses: { '200': { description: 'Name updated' }, '400': { description: 'Validation error' }, '401': { description: 'Not authenticated' } },
      },
    },
    '/api/teams': {
      get: {
        tags: ['Teams'],
        summary: 'List authorized teams (with streak data)',
        description: 'Returns teams the principal is authorized for. Owners see all teams. Each team includes current_streak and longest_streak.',
        responses: {
          '200': { description: 'Team list', content: { 'application/json': { schema: { type: 'object', properties: { teams: { type: 'array', items: { $ref: '#/components/schemas/Team' } } } } } } },
          '401': { description: 'Not authenticated' },
        },
      },
    },
    '/api/teams/{teamId}/templates': {
      get: {
        tags: ['Teams'],
        summary: 'Get active templates for a team',
        parameters: [{ name: 'teamId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Templates with questions' }, '401': { description: 'Not authenticated' }, '403': { description: 'Not authorized for this team' } },
      },
    },
    '/api/reports': {
      get: {
        tags: ['Reports'],
        summary: 'List reports (filtered, paginated)',
        parameters: [
          { name: 'teamId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'reportType', in: 'query', schema: { type: 'string', enum: ['morning', 'eod'] } },
          { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 20, maximum: 100 } },
        ],
        responses: {
          '200': { description: 'Report list with pagination', content: { 'application/json': { schema: { type: 'object', properties: { reports: { type: 'array', items: { $ref: '#/components/schemas/Report' } }, pagination: { $ref: '#/components/schemas/Pagination' } } } } } },
          '401': { description: 'Not authenticated' },
        },
      },
      post: {
        tags: ['Reports'],
        summary: 'Submit a report',
        description: 'Submits a new morning or EOD report. Returns 409 if a report already exists for that team/date/type (use allowRevision:true to revise).',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['teamId', 'reportType', 'answers'], properties: { teamId: { type: 'string', format: 'uuid' }, reportType: { type: 'string', enum: ['morning', 'eod'] }, reportingDate: { type: 'string', format: 'date' }, answers: { type: 'object' }, allowRevision: { type: 'boolean', default: false } } } } },
        },
        responses: {
          '201': { description: 'Report saved' },
          '400': { description: 'Validation error' },
          '401': { description: 'Not authenticated' },
          '403': { description: 'Not authorized for this team' },
          '409': { description: 'Duplicate report (use allowRevision:true)' },
        },
      },
    },
    '/api/reports/{reportId}': {
      get: {
        tags: ['Reports'],
        summary: 'Get report by ID (with revision history)',
        parameters: [{ name: 'reportId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Report and revisions' }, '403': { description: 'Not authorized' }, '404': { description: 'Not found' } },
      },
      patch: {
        tags: ['Reports'],
        summary: 'Revise a report',
        parameters: [{ name: 'reportId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['answers'], properties: { answers: { type: 'object' }, reason: { type: 'string', maxLength: 500 } } } } } },
        responses: { '200': { description: 'Report revised' }, '403': { description: 'Not authorized' }, '404': { description: 'Not found' } },
      },
    },
    '/api/dashboard/analytics': {
      get: {
        tags: ['Dashboard'],
        summary: 'Full analytics payload (owner/admin)',
        description: 'Returns the complete dashboard data: missing reports, attendance, revenue, streaks, targets, and 7-day trend.',
        parameters: [
          { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'teamId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'Analytics data' }, '401': { description: 'Not authenticated' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/dashboard/leaderboard': {
      get: {
        tags: ['Dashboard'],
        summary: 'Streak leaderboard (owner/admin)',
        responses: { '200': { description: 'Teams ranked by streak' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/dashboard/weekly': {
      get: {
        tags: ['Dashboard'],
        summary: 'Weekly summary — 7 days per team (owner/admin)',
        responses: { '200': { description: 'Weekly completion grid' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/dashboard/monthly': {
      get: {
        tags: ['Dashboard'],
        summary: 'Monthly summary — 30 days per team (owner/admin)',
        responses: { '200': { description: 'Monthly summary with completion %' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/exports/reports': {
      get: {
        tags: ['Dashboard'],
        summary: 'Export reports as CSV (owner/admin)',
        description: 'Returns a UTF-8 BOM CSV with all answer keys unioned across all returned reports.',
        parameters: [
          { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'teamId', in: 'query', schema: { type: 'string', format: 'uuid' } },
        ],
        responses: { '200': { description: 'CSV file', content: { 'text/csv': { schema: { type: 'string' } } } }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/history': {
      get: {
        tags: ['History'],
        summary: 'Full report history with submitter, IST time, late flag, streak',
        parameters: [
          { name: 'teamId', in: 'query', schema: { type: 'string', format: 'uuid' } },
          { name: 'dateFrom', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'dateTo', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'reportType', in: 'query', schema: { type: 'string', enum: ['morning', 'eod'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
        ],
        responses: { '200': { description: 'History rows with pagination' }, '401': { description: 'Not authenticated' } },
      },
    },
    '/api/teams/{teamId}/calendar': {
      get: {
        tags: ['History'],
        summary: '35-day activity heatmap for a team',
        parameters: [
          { name: 'teamId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'end', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: { '200': { description: '35 CalendarDay objects {date, morning, eod, both, late}' } },
      },
    },
    '/api/notifications': {
      get: {
        tags: ['Notifications'],
        summary: 'List notifications (owner/admin)',
        parameters: [
          { name: 'unreadOnly', in: 'query', schema: { type: 'boolean' } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 50, maximum: 100 } },
        ],
        responses: { '200': { description: 'Notification list + unread count', content: { 'application/json': { schema: { type: 'object', properties: { notifications: { type: 'array', items: { $ref: '#/components/schemas/Notification' } }, unreadCount: { type: 'integer' } } } } } }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/notifications/stream': {
      get: {
        tags: ['Notifications'],
        summary: 'SSE stream — real-time notification events (owner/admin)',
        description: 'Returns a text/event-stream. Events: `init` (on connect), `notification` (new notification), `unread_count` (after mark-read). Heartbeat every 25s.',
        responses: { '200': { description: 'SSE stream', content: { 'text/event-stream': { schema: { type: 'string' } } } }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/notifications/mark-read': {
      patch: {
        tags: ['Notifications'],
        summary: 'Mark notifications as read (owner/admin)',
        requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { ids: { type: 'array', items: { type: 'string', format: 'uuid' } }, all: { type: 'boolean' } } } } } },
        responses: { '200': { description: 'Marked read' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/admin/templates': {
      post: {
        tags: ['Admin'],
        summary: 'Create a new form template (owner/admin)',
        responses: { '201': { description: 'Template created' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/admin/templates/{templateId}': {
      get: {
        tags: ['Admin'],
        summary: 'Get template by ID including all questions',
        parameters: [{ name: 'templateId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Template with questions' }, '404': { description: 'Not found' } },
      },
      patch: {
        tags: ['Admin'],
        summary: 'Update template title/questions (owner/admin)',
        parameters: [{ name: 'templateId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Updated template' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/admin/teams': {
      post: {
        tags: ['Admin'],
        summary: 'Create a new team (owner/admin)',
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name', 'slug'], properties: { name: { type: 'string' }, slug: { type: 'string', pattern: '^[a-z0-9-]+$' } } } } } },
        responses: { '201': { description: 'Team created' }, '400': { description: 'Duplicate slug' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/admin/teams/{teamId}': {
      patch: {
        tags: ['Admin'],
        summary: 'Update team name/active status (owner/admin)',
        parameters: [{ name: 'teamId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Team updated' }, '403': { description: 'Owner/admin only' } },
      },
      delete: {
        tags: ['Admin'],
        summary: 'Delete or archive a team (owner/admin)',
        parameters: [
          { name: 'teamId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
          { name: 'permanent', in: 'query', schema: { type: 'boolean', default: false } },
        ],
        responses: { '200': { description: 'Team deleted or archived' }, '403': { description: 'Owner/admin only' }, '404': { description: 'Team not found' } },
      },
    },
    '/api/admin/teams/{teamId}/passcode': {
      post: {
        tags: ['Admin'],
        summary: 'Set or reset team passcode (owner/admin)',
        parameters: [{ name: 'teamId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['passcode'], properties: { passcode: { type: 'string', minLength: 4 }, label: { type: 'string' } } } } } },
        responses: { '200': { description: 'Passcode set' }, '400': { description: 'Too short' }, '403': { description: 'Owner/admin only' } },
      },
      delete: {
        tags: ['Admin'],
        summary: 'Revoke team passcode (owner/admin)',
        parameters: [{ name: 'teamId', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
        responses: { '200': { description: 'Passcode revoked' }, '403': { description: 'Owner/admin only' } },
      },
    },
    '/api/admin/teams/passcodes': {
      get: {
        tags: ['Admin'],
        summary: 'List all teams with passcode status (owner/admin)',
        description: 'Returns all teams and whether they have an active passcode. Never returns the hash.',
        responses: { '200': { description: 'Passcode status per team' }, '403': { description: 'Owner/admin only' } },
      },
    },
  },
};
