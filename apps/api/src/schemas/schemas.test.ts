import { describe, it, expect } from 'vitest';
import { passcodeExchangeBody, patchProfileBody } from './auth.js';
import { isoDate, paginationQuery } from './common.js';
import {
  createReportBody,
  dashboardQuery,
  historyQuery,
  exportQuery,
} from './reports.js';
import { createTeamBody, deleteTeamQuery, questionInput } from './admin.js';

describe('auth schemas', () => {
  describe('passcodeExchangeBody', () => {
    it('accepts valid passcode', () => {
      expect(passcodeExchangeBody.parse({ passcode: 'tech-2026' })).toEqual({ passcode: 'tech-2026' });
    });
    it('rejects empty passcode', () => {
      expect(() => passcodeExchangeBody.parse({ passcode: '' })).toThrow();
    });
    it('rejects missing passcode', () => {
      expect(() => passcodeExchangeBody.parse({})).toThrow();
    });
    it('rejects passcode over 200 chars', () => {
      expect(() => passcodeExchangeBody.parse({ passcode: 'a'.repeat(201) })).toThrow();
    });
  });

  describe('patchProfileBody', () => {
    it('accepts valid name and trims whitespace', () => {
      const result = patchProfileBody.parse({ fullName: '  Rupesh  ' });
      expect(result.fullName).toBe('Rupesh');
    });
    it('rejects empty name', () => {
      expect(() => patchProfileBody.parse({ fullName: '' })).toThrow();
    });
    it('rejects name over 80 chars', () => {
      expect(() => patchProfileBody.parse({ fullName: 'a'.repeat(81) })).toThrow();
    });
  });
});

describe('common schemas', () => {
  it('isoDate accepts YYYY-MM-DD', () => {
    expect(isoDate.parse('2025-01-15')).toBe('2025-01-15');
  });
  it('isoDate rejects invalid format', () => {
    expect(() => isoDate.parse('01/15/2025')).toThrow();
    expect(() => isoDate.parse('2025-1-5')).toThrow();
  });

  it('paginationQuery defaults page and pageSize', () => {
    const result = paginationQuery.parse({});
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
    expect(result.sortDir).toBe('desc');
  });

  it('paginationQuery caps pageSize at 100', () => {
    expect(() => paginationQuery.parse({ pageSize: 101 })).toThrow();
  });

  it('paginationQuery coerces string numbers', () => {
    const result = paginationQuery.parse({ page: '2', pageSize: '10' });
    expect(result.page).toBe(2);
    expect(result.pageSize).toBe(10);
  });
});

describe('report schemas', () => {
  describe('createReportBody', () => {
    const base = {
      teamId: '550e8400-e29b-41d4-a716-446655440000',
      reportType: 'morning',
      answers: { your_name: 'Rupesh' },
    };
    it('accepts valid body', () => {
      const r = createReportBody.parse(base);
      expect(r.reportType).toBe('morning');
      expect(r.allowRevision).toBe(false);
    });
    it('rejects invalid reportType', () => {
      expect(() => createReportBody.parse({ ...base, reportType: 'evening' })).toThrow();
    });
    it('rejects non-UUID teamId', () => {
      expect(() => createReportBody.parse({ ...base, teamId: 'not-a-uuid' })).toThrow();
    });
    it('rejects invalid reportingDate', () => {
      expect(() => createReportBody.parse({ ...base, reportingDate: '24-10-2026' })).toThrow();
    });
  });

  describe('dashboardQuery', () => {
    it('accepts empty query', () => {
      expect(dashboardQuery.parse({})).toEqual({});
    });
    it('accepts valid date range', () => {
      const r = dashboardQuery.parse({ dateFrom: '2025-01-01', dateTo: '2025-01-31' });
      expect(r.dateFrom).toBe('2025-01-01');
    });
    it('rejects invalid date', () => {
      expect(() => dashboardQuery.parse({ dateFrom: 'not-a-date' })).toThrow();
    });
  });

  describe('exportQuery', () => {
    it('accepts pageSize within default max (20)', () => {
      const r = exportQuery.parse({});
      expect(r.pageSize).toBe(20);
      expect(r.page).toBe(1);
    });

    it('accepts valid pageSize up to 100 and caps via transform', () => {
      const r = exportQuery.parse({ pageSize: 100 });
      expect(r.pageSize).toBeLessThanOrEqual(5000);
    });

    it('rejects pageSize over 100 (base validation)', () => {
      // The base paginationQuery caps at 100 — the transform then further caps at 5000
      // meaning input > 100 is rejected by Zod first
      expect(() => exportQuery.parse({ pageSize: 101 })).toThrow();
    });
  });

  describe('historyQuery', () => {
    it('accepts valid reportType', () => {
      const r = historyQuery.parse({ reportType: 'eod' });
      expect(r.reportType).toBe('eod');
    });
    it('rejects invalid reportType', () => {
      expect(() => historyQuery.parse({ reportType: 'weekly' })).toThrow();
    });
  });
});

describe('admin schemas', () => {
  describe('createTeamBody', () => {
    it('accepts valid team name and slug', () => {
      const r = createTeamBody.parse({ name: 'TEAM Alpha', slug: 'team-alpha' });
      expect(r.name).toBe('TEAM Alpha');
    });
    it('rejects slug with uppercase', () => {
      expect(() => createTeamBody.parse({ name: 'X', slug: 'Team-Alpha' })).toThrow();
    });
    it('rejects slug with spaces', () => {
      expect(() => createTeamBody.parse({ name: 'X', slug: 'team alpha' })).toThrow();
    });
  });

  describe('questionInput', () => {
    const base = { field_key: 'my_field', label: 'My Field', question_type: 'short_text' };
    it('accepts valid question', () => {
      const r = questionInput.parse(base);
      expect(r.is_required).toBe(false);
      expect(r.display_order).toBe(0);
    });
    it('rejects field_key with uppercase', () => {
      expect(() => questionInput.parse({ ...base, field_key: 'MyField' })).toThrow();
    });
    it('rejects field_key with spaces', () => {
      expect(() => questionInput.parse({ ...base, field_key: 'my field' })).toThrow();
    });
    it('rejects invalid question_type', () => {
      expect(() => questionInput.parse({ ...base, question_type: 'checkbox' })).toThrow();
    });
  });

  describe('deleteTeamQuery', () => {
    it('defaults permanent to false', () => {
      expect(deleteTeamQuery.parse({})).toEqual({ permanent: false });
    });
    it('parses permanent=true and permanent=false', () => {
      expect(deleteTeamQuery.parse({ permanent: 'true' })).toEqual({ permanent: true });
      expect(deleteTeamQuery.parse({ permanent: 'false' })).toEqual({ permanent: false });
    });
    it('rejects invalid permanent value', () => {
      expect(() => deleteTeamQuery.parse({ permanent: 'yes' })).toThrow();
    });
  });
});
