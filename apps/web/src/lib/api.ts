import { clearSession, loadToken } from './session.js';
import type {
  AppNotification,
  CalendarDay,
  DashboardAnalytics,
  DashboardSummary,
  Me,
  MonthlyTeamRow,
  Pagination,
  Report,
  ReportHistoryRow,
  ReportRevision,
  ReportTemplate,
  StreakLeaderboardRow,
  Team,
  TeamStatusRow,
  TeamWithStreak,
  WeeklyTeamRow,
} from '../types/index.js';

const BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';

export class ApiRequestError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  // Send token as header (works cross-origin even when cookies are blocked)
  const token = loadToken();
  if (token) headers.set('x-team-session', token);
  // Also send cookie if available (credentials: 'include')
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    throw new ApiRequestError(0, 'network_error', 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 401) {
    clearSession();
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');
  if (!res.ok) {
    if (isJson) {
      const body = (await res.json()) as { error?: { code?: string; message?: string; details?: unknown } };
      throw new ApiRequestError(
        res.status,
        body.error?.code ?? 'error',
        body.error?.message ?? 'Request failed',
        body.error?.details,
      );
    }
    throw new ApiRequestError(res.status, 'error', `Request failed (${res.status})`);
  }

  if (res.status === 204) return undefined as T;
  return (isJson ? await res.json() : await res.text()) as T;
}

export const api = {
  // Auth
  exchangePasscode: (passcode: string) =>
    request<{ session: string; role: string; teamIds: string[]; isOwner: boolean }>(
      '/api/auth/passcode',
      { method: 'POST', body: JSON.stringify({ passcode }) },
    ),
  me: () => request<Me>('/api/auth/me'),
  signOut: () => request<{ ok: boolean }>('/api/auth/signout', { method: 'POST' }),
  updateProfile: (fullName: string) =>
    request<{ ok: boolean; fullName: string }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName }),
    }),

  // Teams + templates
  teams: () => request<{ teams: TeamWithStreak[] }>('/api/teams'),
  teamTemplates: (teamId: string) =>
    request<{ templates: ReportTemplate[] }>(`/api/teams/${teamId}/templates`),

  // Reports
  createReport: (body: {
    teamId: string;
    reportType: string;
    reportingDate?: string;
    answers: Record<string, unknown>;
    allowRevision?: boolean;
  }) =>
    request<{ report: Report; revised: boolean; message: string }>('/api/reports', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  listReports: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, String(v));
    });
    return request<{ reports: Report[]; pagination: Pagination }>(`/api/reports?${qs.toString()}`);
  },
  getReport: (id: string) =>
    request<{ report: Report; revisions: ReportRevision[] }>(`/api/reports/${id}`),
  reviseReport: (id: string, body: { answers: Record<string, unknown>; reason?: string }) =>
    request<{ report: Report; message: string }>(`/api/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  // Dashboard
  dashboardSummary: (params: { dateFrom?: string; dateTo?: string; teamId?: string }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
    return request<{ summary: DashboardSummary }>(`/api/dashboard/summary?${qs.toString()}`);
  },
  teamStatus: (params: { dateFrom?: string }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
    return request<{ teamStatus: TeamStatusRow[] }>(`/api/dashboard/team-status?${qs.toString()}`);
  },
  analytics: (params: { dateFrom?: string; dateTo?: string; teamId?: string }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
    return request<{ analytics: DashboardAnalytics }>(`/api/dashboard/analytics?${qs.toString()}`);
  },
  exportUrl: (params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
    return `${BASE}/api/exports/reports?${qs.toString()}`;
  },

  // Admin templates / teams
  createTemplate: (body: unknown) =>
    request<{ template: ReportTemplate }>('/api/admin/templates', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateTemplate: (id: string, body: unknown) =>
    request<{ template: ReportTemplate }>(`/api/admin/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getTemplate: (id: string) => request<{ template: ReportTemplate }>(`/api/admin/templates/${id}`),

  createTeam: (body: { name: string; slug: string }) =>
    request<{ team: Team }>('/api/admin/teams', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateTeam: (teamId: string, body: { name?: string; is_active?: boolean }) =>
    request<{ team: Team }>(`/api/admin/teams/${teamId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteTeam: (teamId: string, permanent = false) =>
    request<{
      ok: boolean;
      mode: 'deleted' | 'archived';
      teamId: string;
      teamName: string;
      reportCount: number;
      message: string;
    }>(`/api/admin/teams/${teamId}${permanent ? '?permanent=true' : ''}`, {
      method: 'DELETE',
    }),
  setTeamPasscode: (teamId: string, passcode: string, label?: string) =>
    request<{ ok: boolean; label: string }>(`/api/admin/teams/${teamId}/passcode`, {
      method: 'POST',
      body: JSON.stringify({ passcode, label }),
    }),
  revokeTeamPasscode: (teamId: string) =>
    request<{ ok: boolean; teamId: string }>(`/api/admin/teams/${teamId}/passcode`, {
      method: 'DELETE',
    }),
  getTeamPasscodes: () =>
    request<{
      passcodes: Array<{
        team_id: string | null;
        team_name: string | null;
        team_slug: string | null;
        label: string | null;
        grants_role: string;
        is_active: boolean;
        created_at: string | null;
        hasPasscode: boolean;
      }>;
    }>('/api/admin/teams/passcodes'),

  // Notifications
  notifications: (params?: { unreadOnly?: boolean; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.unreadOnly) qs.set('unreadOnly', 'true');
    if (params?.limit) qs.set('limit', String(params.limit));
    return request<{ notifications: AppNotification[]; unreadCount: number }>(
      `/api/notifications?${qs.toString()}`,
    );
  },
  markNotificationsRead: (ids?: string[]) =>
    request<{ ok: boolean }>('/api/notifications/mark-read', {
      method: 'PATCH',
      body: JSON.stringify(ids ? { ids } : { all: true }),
    }),
  clearNotifications: (opts?: { ids?: string[]; all?: boolean }) =>
    request<{ ok: boolean }>('/api/notifications', {
      method: 'DELETE',
      body: JSON.stringify(opts ?? { all: true }),
    }),

  // Streaks
  streakLeaderboard: () =>
    request<{ leaderboard: StreakLeaderboardRow[] }>('/api/dashboard/leaderboard'),

  // History
  history: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v !== undefined && qs.set(k, String(v)));
    return request<{ rows: ReportHistoryRow[]; total: number }>(`/api/history?${qs.toString()}`);
  },
  teamCalendar: (teamId: string, end?: string) => {
    const qs = end ? `?end=${end}` : '';
    return request<{ calendar: CalendarDay[] }>(`/api/teams/${teamId}/calendar${qs}`);
  },

  // Weekly / monthly
  weeklySummary: (end?: string) => {
    const qs = end ? `?end=${end}` : '';
    return request<{ summary: WeeklyTeamRow[] }>(`/api/dashboard/weekly${qs}`);
  },
  monthlySummary: (end?: string) => {
    const qs = end ? `?end=${end}` : '';
    return request<{ summary: MonthlyTeamRow[] }>(`/api/dashboard/monthly${qs}`);
  },
};

export const apiBase = BASE;
