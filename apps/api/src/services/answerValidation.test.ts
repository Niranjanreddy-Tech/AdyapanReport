import { describe, expect, it } from 'vitest';
import { validateAnswers } from './answerValidation.js';
import type { ReportQuestion } from '../types/domain.js';

function q(partial: Partial<ReportQuestion> & Pick<ReportQuestion, 'field_key' | 'label' | 'question_type'>): ReportQuestion {
  return {
    id: partial.field_key,
    template_id: 't',
    validation_config: {},
    options: [],
    is_required: false,
    display_order: 0,
    is_active: true,
    ...partial,
  };
}

describe('validateAnswers', () => {
  it('flags missing required fields', () => {
    const questions = [q({ field_key: 'your_name', label: 'Your name', question_type: 'short_text', is_required: true })];
    const { issues } = validateAnswers(questions, {});
    expect(issues).toHaveLength(1);
    expect(issues[0].field).toBe('your_name');
  });

  it('accepts zero as a valid present numeric value', () => {
    const questions = [q({ field_key: 'count', label: 'Count', question_type: 'integer', is_required: true })];
    const { issues, answers } = validateAnswers(questions, { count: 0 });
    expect(issues).toHaveLength(0);
    expect(answers.count).toBe(0);
  });

  it('requires explanation when a zero-value metric demands it', () => {
    const questions = [
      q({
        field_key: 'leads',
        label: 'Leads',
        question_type: 'integer',
        is_required: true,
        validation_config: { requireExplanationOnZero: true, requireExplanationField: 'leads_reason' },
      }),
      q({ field_key: 'leads_reason', label: 'Reason', question_type: 'long_text' }),
    ];
    const bad = validateAnswers(questions, { leads: 0, leads_reason: '' });
    expect(bad.issues.some((i) => i.field === 'leads_reason')).toBe(true);

    const good = validateAnswers(questions, { leads: 0, leads_reason: 'Holiday, no inbound' });
    expect(good.issues).toHaveLength(0);
  });

  it('rejects negative currency amounts', () => {
    const questions = [q({ field_key: 'revenue', label: 'Revenue', question_type: 'currency', is_required: true })];
    const { issues } = validateAnswers(questions, { revenue: -5 });
    expect(issues.some((i) => i.field === 'revenue')).toBe(true);
  });

  it('enforces integer type', () => {
    const questions = [q({ field_key: 'n', label: 'N', question_type: 'integer', is_required: true })];
    const { issues } = validateAnswers(questions, { n: 3.5 });
    expect(issues.some((i) => i.field === 'n')).toBe(true);
  });

  it('validates dropdown selection against options', () => {
    const questions = [q({ field_key: 'pick', label: 'Pick', question_type: 'dropdown', options: ['a', 'b'], is_required: true })];
    expect(validateAnswers(questions, { pick: 'c' }).issues).toHaveLength(1);
    expect(validateAnswers(questions, { pick: 'a' }).issues).toHaveLength(0);
  });

  it('validates multi_select values', () => {
    const questions = [q({ field_key: 'tags', label: 'Tags', question_type: 'multi_select', options: ['x', 'y'] })];
    expect(validateAnswers(questions, { tags: ['x', 'z'] }).issues).toHaveLength(1);
    expect(validateAnswers(questions, { tags: ['x', 'y'] }).issues).toHaveLength(0);
  });

  it('ignores unknown keys not in the template', () => {
    const questions = [q({ field_key: 'your_name', label: 'Your name', question_type: 'short_text', is_required: true })];
    const { answers } = validateAnswers(questions, { your_name: 'A', injected: 'x' });
    expect(answers).not.toHaveProperty('injected');
  });
});
