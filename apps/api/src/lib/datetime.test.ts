import { describe, expect, it } from 'vitest';
import { kolkataBusinessDate, isValidIsoDate } from './datetime.js';

describe('kolkataBusinessDate', () => {
  it('rolls over to the next day late UTC evening', () => {
    // 2025-01-01T19:00:00Z => 2025-01-02 00:30 IST
    const d = kolkataBusinessDate(new Date('2025-01-01T19:00:00Z'));
    expect(d).toBe('2025-01-02');
  });

  it('stays same day in the afternoon UTC', () => {
    const d = kolkataBusinessDate(new Date('2025-01-01T06:00:00Z'));
    expect(d).toBe('2025-01-01');
  });
});

describe('isValidIsoDate', () => {
  it('accepts valid dates', () => {
    expect(isValidIsoDate('2025-02-28')).toBe(true);
  });
  it('rejects malformed and impossible dates', () => {
    expect(isValidIsoDate('2025-13-01')).toBe(false);
    expect(isValidIsoDate('25-1-1')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);
  });
});
