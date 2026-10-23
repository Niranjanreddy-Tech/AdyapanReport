export type AppRole = 'owner' | 'admin' | 'manager' | 'member';
export type ReportType = 'morning' | 'eod';
export type ReportStatus = 'submitted' | 'revised';
export type MembershipRole = 'lead' | 'member';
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

export interface Profile {
  id: string;
  full_name: string | null;
  role: AppRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuestionValidationConfig {
  min?: number;
  max?: number;
  maxLength?: number;
  /** When true and the numeric answer is 0, requireExplanationField must be filled. */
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
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface TemplateWithQuestions extends ReportTemplate {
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

/** Request-scoped authenticated principal. */
export interface AuthPrincipal {
  userId: string;
  role: AppRole;
  isActive: boolean;
  fullName: string | null;
  /** team ids the user may report for (from memberships + passcode grants) */
  teamIds: string[];
  /** original supabase access token, if any */
  accessToken?: string;
}
