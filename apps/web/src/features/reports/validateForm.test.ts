import { describe, expect, it } from 'vitest';
import { validateForm } from './validateForm.js';
import type { ReportQuestion } from '../../types/index.js';

function q(p: Partial<ReportQuestion> & Pick<ReportQuestion, 'field_key' | 'label' | 'question_type'>): ReportQuestion {
  return {
    id: p.field_key,
    template_id: 't',
    validation_config: {},
    options: [],
    is_required: false,
    display_order: 0,
    is_active: true,
    ...p,
  };
}

describe('validateForm (client)', () => {
  it('requires required fields', () => {
    const errs = validateForm([q({ field_key: 'name', label: 'Name', question_type: 'short_text', is_required: true })], {});
    expect(errs.name).toBeTruthy();
  });

  it('accepts zero for numbers', () => {
    const errs = validateForm([q({ field_key: 'n', label: 'N', question_type: 'integer', is_required: true })], { n: 0 });
    expect(errs.n).toBeUndefined();
  });

  it('requires zero explanation when configured', () => {
    const questions = [
      q({ field_key: 'leads', label: 'Leads', question_type: 'integer', is_required: true, validation_config: { requireExplanationOnZero: true, requireExplanationField: 'reason' } }),
      q({ field_key: 'reason', label: 'Reason', question_type: 'long_text' }),
    ];
    expect(validateForm(questions, { leads: 0, reason: '' }).reason).toBeTruthy();
    expect(validateForm(questions, { leads: 0, reason: 'none today' }).reason).toBeUndefined();
  });

  it('rejects negative currency', () => {
    const errs = validateForm([q({ field_key: 'rev', label: 'Revenue', question_type: 'currency', is_required: true })], { rev: -1 });
    expect(errs.rev).toBeTruthy();
  });
});
