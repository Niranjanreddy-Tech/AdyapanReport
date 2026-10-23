import type { QuestionType } from '../types/domain.js';

export interface SeedQuestion {
  field_key: string;
  label: string;
  question_type: QuestionType;
  is_required?: boolean;
  options?: string[];
  validation_config?: Record<string, unknown>;
}

export interface SeedTemplate {
  report_type: 'morning' | 'eod';
  title: string;
  description: string;
  questions: SeedQuestion[];
}

// --- Reusable building blocks -------------------------------------------------
const yourName: SeedQuestion = {
  field_key: 'your_name',
  label: 'Your name',
  question_type: 'short_text',
  is_required: true,
};

const remarks: SeedQuestion = {
  field_key: 'additional_remarks',
  label: 'Additional remarks',
  question_type: 'long_text',
};

// --- Sales / Lead Generation --------------------------------------------------
const salesMorning: SeedTemplate = {
  report_type: 'morning',
  title: 'Login (Morning) Report',
  description: "Team strength, allocation and today's plan.",
  questions: [
    yourName,
    { field_key: 'total_working_people', label: 'Total working people', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'working_on_sales', label: "Today's working on Sales", question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'working_on_lead_gen', label: "Today's working on Lead Gen", question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'casual_leave_count', label: 'Casual leave count', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'half_day_count', label: 'Half-day count', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'on_leave_names', label: 'On-leave employee names', question_type: 'long_text' },
    { field_key: 'non_responding_names', label: 'Non-responding employee names', question_type: 'long_text' },
    { field_key: 'sales_target', label: "Today's sales target", question_type: 'currency', is_required: true, validation_config: { min: 0 } },
    remarks,
  ],
};

const salesEod: SeedTemplate = {
  report_type: 'eod',
  title: 'Logout (EOD) Report',
  description: 'Results, pipeline, blockers and next actions.',
  questions: [
    yourName,
    { field_key: 'people_working', label: 'Number of people working', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'leads_generated', label: 'Leads generated today', question_type: 'integer', is_required: true, validation_config: { min: 0, requireExplanationOnZero: true, requireExplanationField: 'leads_zero_reason' } },
    { field_key: 'leads_zero_reason', label: 'If zero leads, explain why', question_type: 'long_text' },
    { field_key: 'payments_received', label: 'Payments received count', question_type: 'integer', is_required: true, validation_config: { min: 0, requireExplanationOnZero: true, requireExplanationField: 'payments_zero_reason' } },
    { field_key: 'payments_zero_reason', label: 'If zero payments, explain why', question_type: 'long_text' },
    { field_key: 'revenue_generated', label: 'Revenue generated (INR, new payments)', question_type: 'currency', is_required: true, validation_config: { min: 0 } },
    { field_key: 'revenue_projected', label: 'Revenue projected (INR, new payments)', question_type: 'currency', validation_config: { min: 0 } },
    { field_key: 'pending_payment', label: 'Pending payment amount (INR)', question_type: 'currency', validation_config: { min: 0 } },
    { field_key: 'leads_tomorrow_forms', label: 'Leads planned/generated for tomorrow (Google Forms)', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'whatsapp_groups_created', label: 'WhatsApp groups created for tomorrow', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'whatsapp_participants', label: 'Number of participants in those groups', question_type: 'integer', validation_config: { min: 0 } },
    remarks,
  ],
};

// --- HR -----------------------------------------------------------------------
const hrMorning: SeedTemplate = {
  report_type: 'morning',
  title: 'HR Morning Report',
  description: "Attendance snapshot and the day's plan.",
  questions: [
    yourName,
    { field_key: 'total_employees_working', label: 'Total employees working', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'total_trainees_working', label: 'Total trainees working', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'present', label: 'Present', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'absent', label: 'Absent', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'late_logins', label: 'Late logins', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'trainees_present', label: 'Trainees present', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'trainees_absent', label: 'Trainees absent', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'unauthorized_leaves', label: 'Unauthorized leaves', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'resignations', label: 'Resignations', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'plan_for_day', label: 'Plan for the day', question_type: 'long_text', is_required: true },
  ],
};

const hrEod: SeedTemplate = {
  report_type: 'eod',
  title: 'HR EOD Report',
  description: 'End-of-day attendance, hiring and escalations.',
  questions: [
    yourName,
    { field_key: 'total_employees_working', label: 'Total employees working', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'attendance_summary', label: 'Attendance summary', question_type: 'long_text', is_required: true },
    { field_key: 'pending_joining', label: 'Pending joining', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'employee_issues', label: 'Employee issues and escalations', question_type: 'long_text' },
    { field_key: 'disciplinary_issues', label: 'Disciplinary and attendance issues', question_type: 'long_text' },
    { field_key: 'hr_tasks_completed', label: 'HR tasks completed', question_type: 'long_text' },
    { field_key: 'hr_tasks_pending', label: 'Pending HR tasks', question_type: 'long_text' },
    { field_key: 'next_hiring_date', label: 'Next hiring date', question_type: 'date' },
    { field_key: 'next_hiring_target', label: 'Target for next hiring date', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'people_accepted', label: 'Number of people accepted', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'people_booked_tickets', label: 'Number of people booked tickets', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'tpos_reached', label: 'Number of TPOs reached out', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'tpos_positive', label: 'Number of TPOs positively responded', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'hr_personnel_working', label: 'Number of HR personnel working', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'absent_employees', label: 'Number of absent employees', question_type: 'integer', validation_config: { min: 0 } },
    remarks,
  ],
};

// --- Tech ---------------------------------------------------------------------
const TECH_PROJECTS = [
  'Nexus LMS',
  'Adyapan AI',
  'BEYOND',
  'SentinelSec',
  'Talent5',
  'CRM',
  'HRMS',
  'Other',
];

const techMorning: SeedTemplate = {
  report_type: 'morning',
  title: 'Tech Team Morning Report',
  description: "Capacity, plan, blockers and releases for today.",
  questions: [
    yourName,
    { field_key: 'total_working_people', label: 'Total working people', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'on_leave_names', label: 'On-leave names', question_type: 'long_text' },
    { field_key: 'tasks_planned', label: 'Tasks planned today', question_type: 'long_text', is_required: true },
    { field_key: 'blockers_dependencies', label: 'Blockers and dependencies', question_type: 'long_text' },
    { field_key: 'deployments_planned', label: 'Deployments/releases planned today', question_type: 'long_text' },
    { field_key: 'project_allocation', label: 'Project-wise allocation', question_type: 'multi_select', options: TECH_PROJECTS },
    remarks,
  ],
};

const techEod: SeedTemplate = {
  report_type: 'eod',
  title: 'Tech Team EOD Report',
  description: "Completed work, pending items, deployments and tomorrow's plan.",
  questions: [
    yourName,
    { field_key: 'people_working', label: 'Number of people working', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
    { field_key: 'tasks_completed', label: 'Tasks completed', question_type: 'long_text', is_required: true },
    { field_key: 'pending_tasks', label: 'Pending tasks', question_type: 'long_text' },
    { field_key: 'blockers', label: 'Blockers', question_type: 'long_text' },
    { field_key: 'deployments_completed', label: 'Deployments completed', question_type: 'long_text' },
    { field_key: 'project_status', label: 'Project-wise status', question_type: 'multi_select', options: TECH_PROJECTS },
    { field_key: 'tomorrow_plan', label: "Tomorrow's plan", question_type: 'long_text' },
    remarks,
  ],
};

// --- Generic configurable team template --------------------------------------
function genericMorning(teamLabel: string): SeedTemplate {
  return {
    report_type: 'morning',
    title: 'Login (Morning) Report',
    description: `Team strength, allocation and today's plan for ${teamLabel}.`,
    questions: [
      yourName,
      { field_key: 'total_working_people', label: 'Total working people', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
      { field_key: 'on_leave_names', label: 'On-leave employee names', question_type: 'long_text' },
      { field_key: 'todays_plan', label: "Today's plan", question_type: 'long_text', is_required: true },
      { field_key: 'todays_target', label: "Today's target", question_type: 'short_text' },
      remarks,
    ],
  };
}

function genericEod(teamLabel: string): SeedTemplate {
  return {
    report_type: 'eod',
    title: 'Logout (EOD) Report',
    description: `Results, pipeline, blockers and next actions for ${teamLabel}.`,
    questions: [
      yourName,
      { field_key: 'people_working', label: 'Number of people working', question_type: 'integer', is_required: true, validation_config: { min: 0 } },
      { field_key: 'work_completed', label: 'Work completed today', question_type: 'long_text', is_required: true },
      { field_key: 'pending_work', label: 'Pending work', question_type: 'long_text' },
      { field_key: 'blockers', label: 'Blockers', question_type: 'long_text' },
      { field_key: 'tomorrow_plan', label: "Tomorrow's plan / next actions", question_type: 'long_text' },
      remarks,
    ],
  };
}

const managerMorning: SeedTemplate = {
  report_type: 'morning',
  title: 'Manager Morning Report',
  description: 'Cross-team oversight for the day.',
  questions: [
    yourName,
    { field_key: 'teams_overseen', label: 'Teams overseen today', question_type: 'short_text' },
    { field_key: 'total_strength', label: 'Total team strength', question_type: 'integer', validation_config: { min: 0 } },
    { field_key: 'priorities', label: "Today's priorities", question_type: 'long_text', is_required: true },
    { field_key: 'risks', label: 'Risks / escalations to watch', question_type: 'long_text' },
    remarks,
  ],
};

const managerEod: SeedTemplate = {
  report_type: 'eod',
  title: 'Manager EOD Report',
  description: 'Cross-team results and escalations.',
  questions: [
    yourName,
    { field_key: 'outcomes', label: "Today's outcomes", question_type: 'long_text', is_required: true },
    { field_key: 'escalations', label: 'Escalations raised/resolved', question_type: 'long_text' },
    { field_key: 'blockers', label: 'Cross-team blockers', question_type: 'long_text' },
    { field_key: 'tomorrow_focus', label: "Tomorrow's focus", question_type: 'long_text' },
    remarks,
  ],
};

/**
 * Maps team slug -> its morning + eod templates. Teams not listed fall back to
 * the generic configurable template so every team can diverge later.
 */
export function templatesForSlug(slug: string, name: string): SeedTemplate[] {
  switch (slug) {
    case 'hr-team':
      return [hrMorning, hrEod];
    case 'tech-team':
      return [techMorning, techEod];
    case 'manager':
      return [managerMorning, managerEod];
    // Sales-style teams reuse the sales schema
    case 'team-manpreet':
    case 'team-prabhjot':
    case 'team-harry':
    case 'team-vineeth':
    case 'team-priyanshu':
    case 'team-shreyashi':
    case 'team-hustlers':
    case 'team-azad':
    case 'team-anurag':
    case 'team-hemant':
      return [salesMorning, salesEod];
    case 'postsales-ops':
      return [genericMorning(name), genericEod(name)];
    default:
      return [genericMorning(name), genericEod(name)];
  }
}
