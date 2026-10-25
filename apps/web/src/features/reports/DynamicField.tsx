import { Field } from '../../components/Field.js';
import type { AnswerValue, ReportQuestion } from '../../types/index.js';

interface Props {
  question: ReportQuestion;
  value: AnswerValue | undefined;
  error?: string;
  onChange: (fieldKey: string, value: AnswerValue) => void;
}

export function DynamicField({ question: q, value, error, onChange }: Props) {
  const id = `field-${q.field_key}`;
  const set = (v: AnswerValue) => onChange(q.field_key, v);

  const hint = (() => {
    const parts: string[] = [];
    if (q.validation_config?.min !== undefined) parts.push(`min ${q.validation_config.min}`);
    if (q.validation_config?.max !== undefined) parts.push(`max ${q.validation_config.max}`);
    if (q.question_type === 'currency') parts.push('amount in INR');
    return parts.length ? parts.join(' · ') : undefined;
  })();

  return (
    <Field label={q.label} htmlFor={id} required={q.is_required} error={error} hint={hint}>
      {renderControl()}
    </Field>
  );

  function renderControl() {
    switch (q.question_type) {
      case 'long_text':
        return (
          <textarea
            id={id}
            className="input-base min-h-[96px] resize-y"
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => set(e.target.value)}
          />
        );
      case 'integer':
      case 'decimal':
      case 'currency':
        return (
          <div className="relative">
            {q.question_type === 'currency' && (
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-ink-muted">₹</span>
            )}
            <input
              id={id}
              type="number"
              inputMode={q.question_type === 'integer' ? 'numeric' : 'decimal'}
              step={q.question_type === 'integer' ? 1 : 'any'}
              min={q.validation_config?.min ?? 0}
              max={q.validation_config?.max}
              onKeyDown={(e) => {
                if (['e', 'E', '+', '-'].includes(e.key)) {
                  e.preventDefault();
                }
              }}
              className={`input-base ${q.question_type === 'currency' ? 'pl-8' : ''}`}
              value={value === null || value === undefined ? '' : String(value)}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '') {
                  set(null);
                } else {
                  const parsed = Number(val);
                  set(Number.isNaN(parsed) ? null : parsed);
                }
              }}
            />
          </div>
        );
      case 'date':
        return (
          <input
            id={id}
            type="date"
            className="input-base"
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => set(e.target.value)}
          />
        );
      case 'yes_no':
        return (
          <div className="flex gap-2">
            {[
              { label: 'Yes', v: true },
              { label: 'No', v: false },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => set(opt.v)}
                className={`flex-1 rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  value === opt.v
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-beige-300 bg-white text-ink-soft hover:border-brand-300'
                }`}
                aria-pressed={value === opt.v}
              >
                {opt.label}
              </button>
            ))}
          </div>
        );
      case 'dropdown':
        return (
          <select
            id={id}
            className="input-base"
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => set(e.target.value || null)}
          >
            <option value="">Select…</option>
            {q.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        );
      case 'multi_select': {
        const selected = Array.isArray(value) ? value : [];
        return (
          <div className="flex flex-wrap gap-2" role="group" aria-labelledby={id}>
            {q.options.map((o) => {
              const on = selected.includes(o);
              return (
                <button
                  key={o}
                  type="button"
                  onClick={() => set(on ? selected.filter((s) => s !== o) : [...selected, o])}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
                    on
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-beige-300 bg-white text-ink-soft hover:border-brand-300'
                  }`}
                  aria-pressed={on}
                >
                  {o}
                </button>
              );
            })}
          </div>
        );
      }
      case 'short_text':
      default: {
        const isNameField = q.field_key === 'your_name' || (q.label.toLowerCase().includes('name') && !q.field_key.includes('group'));
        return (
          <input
            id={id}
            type="text"
            className="input-base"
            placeholder={isNameField ? 'Enter name (letters only)' : undefined}
            value={typeof value === 'string' ? value : ''}
            onKeyDown={
              isNameField
                ? (e) => {
                    // Block numeric keys (0-9)
                    if (/^[0-9]$/.test(e.key)) {
                      e.preventDefault();
                    }
                  }
                : undefined
            }
            onChange={(e) => {
              if (isNameField) {
                // Strip out any digits that might be pasted
                const clean = e.target.value.replace(/[0-9]/g, '');
                set(clean);
              } else {
                set(e.target.value);
              }
            }}
          />
        );
      }
    }
  }
}
