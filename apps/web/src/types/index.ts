export type AppRole = 'owner' | 'admin' | 'manager' | 'member';
export type ReportType = 'morning' | 'eod';
export type ReportStatus = 'submitted' | 'revised';
export type QuestionType =
  | 'short_text'
  | 'long_text'
  | 'integer'
  | 'decimal'
  | 'currency'
  | 'date'
  | 'dropdown'
  | 'yes_no'
  | 'multi_select';

export interface Team {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  created_at: string;
}

export interface QuestionValidationConfig {
  min?: number;
  max?: number;
  maxLength?: number;
  requireExplanationOnZero?: boolean;
  requireExplanationField?: string;
}

export interface ReportQuestion {
  id: string;
  template_id: string;
  field_key: string;
  label: string;
  question_type: QuestionType;
  validation_config: QuestionValidationConfig;
  options: string[];
  is_required: boolean;
  display_order: number;
  is_active: boolean;
}

export interface ReportTemplate {
  id: string;
  team_id: string;
  report_type: ReportType;
  title: string;
  description: string | null;
  version: number;
  is_active: boolean;
  questions: ReportQuestion[];
}

export type AnswerValue = string | number | boolean | string[] | null;

export interface Report {
  id: string;
  team_id: string;
  template_id: string | null;
  submitted_by: string;
  report_type: ReportType;
  reporting_date: string;
  status: ReportStatus;
  answers: Record<string, AnswerValue>;
  revision_number: number;
  late_flag: boolean;
  submitted_at_ist: string | null;
  submitted_at: string;
  updated_at: string;
}

export interface ReportRevision {
  id: string;
  report_id: string;
  revision_number: number;
  previous_answers: Record<string, AnswerValue>;
  revised_answers: Record<string, AnswerValue>;
  revised_by: string | null;
  reason: string | null;
  created_at: string;
}

export interface Me {
  userId: string;
  role: AppRole;
  fullName: string | null;
  isActive: boolean;
  teamIds: string[];
  isOwner: boolean;
}

export interface DashboardSummary {
  range: { from: string; to: string };
  totals: { reportsToday: number; reportsInRange: number };
  morning: { submitted: number; expected: number; pending: number };
  eod: { submitted: number; expected: number; pending: number };
  attendance: { present: number; absent: number; lateLogins: number };
  sales: {
    leadsGenerated: number;
    paymentsReceived: number;
    revenueReceived: number;
    revenueProjected: number;
    pendingPayment: number;
  };
  tech: { tasksCompleted: number; tasksPending: number; deploymentsCompleted: number };
  hr: { resignations: number; hiringAccepted: number; tposReached: number };
}

export interface TeamStatusRow {
  teamId: string;
  teamName: string;
  slug: string;
  morningSubmitted: boolean;
  eodSubmitted: boolean;
}

export interface TeamWithStreak extends Team {
  current_streak: number;
  longest_streak: number;
  last_streak_date: string | null;
}

export interface AppNotification {
  id: string;
  team_id: string | null;
  report_id: string | null;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
  team_name?: string;
}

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

export interface CalendarDay {
  date: string;
  morning: boolean;
  eod: boolean;
  both: boolean;
  late: boolean;
}

export interface WeeklyTeamRow {
  team_id: string;
  team_name: string;
  current_streak: number;
  days: { date: string; morning: boolean; eod: boolean; both: boolean; late: boolean }[];
  totalBothDays: number;
  totalMissed: number;
}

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

export interface StreakLeaderboardRow {
  team_id: string;
  team_name: string;
  team_slug: string;
  current_streak: number;
  longest_streak: number;
  last_streak_date: string | null;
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

export interface DashboardAnalytics {
  date: string;
  generatedAt: string;
  teamCount: number;
  totals: {
    morningSubmitted: number;
    eodSubmitted: number;
    salesWorking: number;
    payments: number;
    revenueGenerated: number;
    revenueProjected: number;
    pendingPayment: number;
    targetMet: number;
    targetTeams: number;
  };
  performance: TeamPerformanceRow[];
  salesTable: TeamPerformanceRow[];
  leadGenTable: Array<{
    teamId: string;
    teamName: string;
    submitterName: string;
    working: number;
    leads: number;
    qualified: number;
    campaigns: number;
    whatsappGroups: number;
    participants: number;
  }>;
  managersTable: Array<{
    teamName: string;
    submitterName: string;
    payments: number;
    revenueGenerated: number;
  }>;
  statusCards: Array<{ teamName: string; vertical: string; status: string }>;
  attendanceByVertical: Array<{
    vertical: string;
    present: number;
    absent: number;
    absentTeams: string[];
  }>;
  revenueComparison: {
    salesRevenue: number;
    postsalesRevenue: number;
    salesPending: number;
    postsalesPending: number;
  };
  missing: {
    morning: Array<{ teamId: string; teamName: string }>;
    eod: Array<{ teamId: string; teamName: string }>;
  };
  trend: Array<{ date: string; morning: number; eod: number }>;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}
