import type {
  AnswerValue,
  ReportQuestion,
} from '../types/domain.js';

export interface ValidationIssue {
  field: string;
  message: string;
}

/**
 * Validates a set of answers against a template's active questions.
 * Rules:
 *  - required fields must be present and non-empty (0 counts as present)
 *  - numeric fields must be valid numbers; currency/decimal must be >= 0
 *  - min/max/maxLength honoured from validation_config
 *  - requireExplanationOnZero: if the numeric answer is 0, the referenced
 *    explanation field must be a non-empty string
 *  - dropdown/multi_select values must be within options
 * Returns the sanitized answers (only known active field keys) and issues.
 */
export function validateAnswers(
  questions: ReportQuestion[],
  rawAnswers: Record<string, AnswerValue>,
): { issues: ValidationIssue[]; answers: Record<string, AnswerValue> } {
  const issues: ValidationIssue[] = [];
  const answers: Record<string, AnswerValue> = {};
  const active = questions.filter((q) => q.is_active);

  for (const q of active) {
    const value = rawAnswers[q.field_key];
    const present = isPresent(value);

    if (q.is_required && !present) {
      issues.push({ field: q.field_key, message: `${q.label} is required` });
      continue;
    }
    if (!present) {
      answers[q.field_key] = value === undefined ? null : value;
      continue;
    }

    const cfg = q.validation_config ?? {};

    switch (q.question_type) {
      case 'short_text':
      case 'long_text': {
        if (typeof value !== 'string') {
          issues.push({ field: q.field_key, message: `${q.label} must be text` });
          break;
        }
        if (cfg.maxLength && value.length > cfg.maxLength) {
          issues.push({
            field: q.field_key,
            message: `${q.label} must be at most ${cfg.maxLength} characters`,
          });
        }
        // Name fields must contain letters only — no numbers allowed
        const isNameField = q.field_key === 'your_name' || (q.label.toLowerCase().includes('name') && !q.field_key.includes('group'));
        if (isNameField && /\d/.test(value)) {
          issues.push({
            field: q.field_key,
            message: `${q.label} must contain letters only (no numbers allowed)`,
          });
        }
        answers[q.field_key] = value;
        break;
      }
      case 'integer':
      case 'decimal':
      case 'currency': {
        const num = typeof value === 'number' ? value : Number(value);
        if (Number.isNaN(num)) {
          issues.push({ field: q.field_key, message: `${q.label} must be a number` });
          break;
        }
        if (q.question_type === 'integer' && !Number.isInteger(num)) {
          issues.push({ field: q.field_key, message: `${q.label} must be a whole number` });
          break;
        }
        if ((q.question_type === 'currency' || q.question_type === 'decimal') && num < 0) {
          issues.push({ field: q.field_key, message: `${q.label} cannot be negative` });
          break;
        }
        if (typeof cfg.min === 'number' && num < cfg.min) {
          issues.push({ field: q.field_key, message: `${q.label} must be >= ${cfg.min}` });
          break;
        }
        if (typeof cfg.max === 'number' && num > cfg.max) {
          issues.push({ field: q.field_key, message: `${q.label} must be <= ${cfg.max}` });
          break;
        }
        // Zero-value explanation requirement
        if (num === 0 && cfg.requireExplanationOnZero && cfg.requireExplanationField) {
          const explanation = rawAnswers[cfg.requireExplanationField];
          if (typeof explanation !== 'string' || explanation.trim().length === 0) {
            issues.push({
              field: cfg.requireExplanationField,
              message: `Please explain why ${q.label} is zero`,
            });
          }
        }
        answers[q.field_key] = num;
        break;
      }
      case 'date': {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          issues.push({ field: q.field_key, message: `${q.label} must be a valid date` });
          break;
        }
        answers[q.field_key] = value;
        break;
      }
      case 'yes_no': {
        if (typeof value !== 'boolean') {
          issues.push({ field: q.field_key, message: `${q.label} must be yes or no` });
          break;
        }
        answers[q.field_key] = value;
        break;
      }
      case 'dropdown': {
        if (typeof value !== 'string' || !q.options.includes(value)) {
          issues.push({ field: q.field_key, message: `${q.label} has an invalid selection` });
          break;
        }
        answers[q.field_key] = value;
        break;
      }
      case 'multi_select': {
        if (!Array.isArray(value) || value.some((v) => !q.options.includes(v))) {
          issues.push({ field: q.field_key, message: `${q.label} has an invalid selection` });
          break;
        }
        answers[q.field_key] = value;
        break;
      }
      default:
        issues.push({ field: q.field_key, message: `Unsupported question type` });
    }
  }

  return { issues, answers };
}

function isPresent(value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  // numbers (including 0) and booleans count as present
  return true;
}
