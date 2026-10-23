import type { Report } from '../types/domain.js';

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds a CSV from reports. Collects the union of answer keys so every row
 * aligns. Excel opens CSV natively; a UTF-8 BOM is prepended for correct
 * encoding in Excel.
 */
export function reportsToCsv(
  reports: Report[],
  teamNames: Record<string, string>,
): string {
  const answerKeys = new Set<string>();
  for (const r of reports) {
    for (const k of Object.keys(r.answers)) answerKeys.add(k);
  }
  const keys = Array.from(answerKeys).sort();

  const header = [
    'report_id',
    'team',
    'report_type',
    'reporting_date',
    'status',
    'revision_number',
    'submitted_at',
    ...keys,
  ];

  const lines = [header.map(escapeCsv).join(',')];

  for (const r of reports) {
    const row = [
      r.id,
      teamNames[r.team_id] ?? r.team_id,
      r.report_type,
      r.reporting_date,
      r.status,
      r.revision_number,
      r.submitted_at,
      ...keys.map((k) => r.answers[k]),
    ];
    lines.push(row.map(escapeCsv).join(','));
  }

  return '\uFEFF' + lines.join('\r\n');
}
