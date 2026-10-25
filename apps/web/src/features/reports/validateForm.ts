import type { AnswerValue, ReportQuestion } from '../../types/index.js';

export interface FieldErrors {
  [fieldKey: string]: string;
}

function present(value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true; // numbers (incl. 0) and booleans
}

/** Mirrors the server validation so users get instant feedback. */
export function validateForm(
  questions: ReportQuestion[],
  answers: Record<string, AnswerValue>,
): FieldErrors {
  const errors: FieldErrors = {};

  for (const q of questions) {
    if (!q.is_active) continue;
    const value = answers[q.field_key];

    if (q.is_required && !present(value)) {
      errors[q.field_key] = `${q.label} is required`;
      continue;
    }
    if (!present(value)) continue;

    const cfg = q.validation_config ?? {};

    if (q.question_type === 'integer' || q.question_type === 'decimal' || q.question_type === 'currency') {
      const num = typeof value === 'number' ? value : Number(value);
      if (Number.isNaN(num)) {
        errors[q.field_key] = `${q.label} must be a number`;
        continue;
      }
      if (q.question_type === 'integer' && !Number.isInteger(num)) {
        errors[q.field_key] = `${q.label} must be a whole number`;
        continue;
      }
      if ((q.question_type === 'currency' || q.question_type === 'decimal') && num < 0) {
        errors[q.field_key] = `${q.label} cannot be negative`;
        continue;
      }
      if (typeof cfg.min === 'number' && num < cfg.min) {
        errors[q.field_key] = `${q.label} must be at least ${cfg.min}`;
        continue;
      }
      if (typeof cfg.max === 'number' && num > cfg.max) {
        errors[q.field_key] = `${q.label} must be at most ${cfg.max}`;
        continue;
      }
      if (num === 0 && cfg.requireExplanationOnZero && cfg.requireExplanationField) {
        const explanation = answers[cfg.requireExplanationField];
        if (typeof explanation !== 'string' || explanation.trim().length === 0) {
          errors[cfg.requireExplanationField] = `Please explain why ${q.label} is zero`;
        }
      }
    }

    if (q.question_type === 'short_text' || q.question_type === 'long_text') {
      if (typeof value === 'string' && cfg.maxLength && value.length > cfg.maxLength) {
        errors[q.field_key] = `${q.label} must be at most ${cfg.maxLength} characters`;
      }
      // Name fields must contain letters only — no numbers allowed
      const isNameField = q.field_key === 'your_name' || (q.label.toLowerCase().includes('name') && !q.field_key.includes('group'));
      if (isNameField && typeof value === 'string' && /\d/.test(value)) {
        errors[q.field_key] = `${q.label} must contain letters only (no numbers allowed)`;
      }
    }
  }

  return errors;
}
