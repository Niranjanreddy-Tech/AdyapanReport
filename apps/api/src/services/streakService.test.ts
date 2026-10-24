import { describe, it, expect } from 'vitest';
import { toIstTime, toIstDate } from './streakService.js';

// Only testing the pure utility functions — DB-backed recalcStreak
// requires a live database and is covered in integration tests.

describe('toIstTime', () => {
  it('converts UTC midnight to 05:30 IST', () => {
    expect(toIstTime('2025-01-01T00:00:00.000Z')).toBe('05:30');
  });

  it('converts UTC 07:15 to 12:45 IST', () => {
    expect(toIstTime('2025-01-01T07:15:00.000Z')).toBe('12:45');
  });

  it('pads single-digit hours and minutes', () => {
    expect(toIstTime('2025-01-01T00:05:00.000Z')).toBe('05:35');
  });

  it('handles late-night UTC that crosses into next IST day', () => {
    // 2025-01-01T19:00:00Z = 00:30 on Jan 2 IST
    const result = toIstTime('2025-01-01T19:00:00.000Z');
    expect(result).toBe('00:30');
  });
});

describe('toIstDate', () => {
  it('stays on same date for morning UTC', () => {
    expect(toIstDate('2025-01-01T06:00:00.000Z')).toBe('2025-01-01');
  });

  it('rolls forward when late UTC crosses midnight IST', () => {
    expect(toIstDate('2025-01-01T19:00:00.000Z')).toBe('2025-01-02');
  });
});

describe('late flag threshold (11:45 IST)', () => {
  // The MORNING_LATE_CUTOFF_IST is '11:45' in reportService.
  // We test that toIstTime correctly converts UTC to IST for boundary values.
  it('11:44 IST is before cutoff (not late)', () => {
    // 11:44 IST = 06:14 UTC
    const ist = toIstTime('2025-01-01T06:14:00.000Z');
    expect(ist < '11:45').toBe(true);
  });

  it('11:45 IST exactly is the cutoff (late)', () => {
    // 11:45 IST = 06:15 UTC
    const ist = toIstTime('2025-01-01T06:15:00.000Z');
    expect(ist >= '11:45').toBe(true);
  });

  it('13:00 IST is after cutoff (late)', () => {
    // 13:00 IST = 07:30 UTC
    const ist = toIstTime('2025-01-01T07:30:00.000Z');
    expect(ist > '11:45').toBe(true);
  });
});
