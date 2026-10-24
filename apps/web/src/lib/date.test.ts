import { describe, it, expect } from 'vitest';
import { kolkataToday, formatDate, formatDateTime } from './date.js';

describe('kolkataToday', () => {
  it('returns a YYYY-MM-DD string', () => {
    const today = kolkataToday();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('returns a recent date (within 2 days of UTC)', () => {
    const today = kolkataToday();
    const utcDate = new Date().toISOString().slice(0, 10);
    const diff = Math.abs(
      new Date(today).getTime() - new Date(utcDate).getTime(),
    );
    expect(diff).toBeLessThanOrEqual(2 * 86_400_000);
  });
});

describe('formatDate', () => {
  it('formats an ISO date string to a readable format', () => {
    const result = formatDate('2025-01-15');
    // Should contain day, month, year in some form
    expect(result).toMatch(/2025/);
    expect(result).toMatch(/Jan|15|January/i);
  });

  it('handles invalid date gracefully', () => {
    const result = formatDate('not-a-date');
    expect(typeof result).toBe('string');
  });
});

describe('formatDateTime', () => {
  it('formats an ISO datetime string', () => {
    const result = formatDateTime('2025-01-15T07:30:00.000Z');
    expect(result).toMatch(/2025/);
    expect(typeof result).toBe('string');
  });
});
