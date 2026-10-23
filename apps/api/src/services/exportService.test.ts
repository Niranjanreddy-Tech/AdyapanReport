import { describe, expect, it } from 'vitest';
import { reportsToCsv } from './exportService.js';
import type { Report } from '../types/domain.js';

function makeReport(partial: Partial<Report>): Report {
  return {
    id: 'r1',
    team_id: 't1',
    template_id: 'tpl1',
    submitted_by: 'u1',
    report_type: 'morning',
    reporting_date: '2025-01-01',
    status: 'submitted',
    answers: {},
    revision_number: 0,
    late_flag: false,
    submitted_at_ist: null,
    submitted_at: '2025-01-01T00:00:00.000Z',
    updated_at: '2025-01-01T00:00:00.000Z',
    ...partial,
  };
}

describe('reportsToCsv', () => {
  it('includes a BOM and header row', () => {
    const csv = reportsToCsv([], {});
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('report_id');
  });

  it('escapes commas, quotes and newlines', () => {
    const csv = reportsToCsv(
      [makeReport({ answers: { note: 'a,"b"\nc' } })],
      { t1: 'Team One' },
    );
    expect(csv).toContain('"a,""b""');
    expect(csv).toContain('Team One');
  });

  it('aligns union of answer keys across rows', () => {
    const csv = reportsToCsv(
      [
        makeReport({ id: 'r1', answers: { a: 1 } }),
        makeReport({ id: 'r2', answers: { b: 2 } }),
      ],
      {},
    );
    const header = csv.split('\r\n')[0];
    expect(header).toContain('a');
    expect(header).toContain('b');
  });
});
