import { describe, it, expect } from 'vitest';
import { isAllowedOrigin } from './app.js';

describe('CORS origin allowlist', () => {
  it('allows production and Vercel deployment origins', () => {
    expect(isAllowedOrigin('https://report.adyapan.com')).toBe(true);
    expect(isAllowedOrigin('https://www.report.adyapan.com')).toBe(true);
    expect(isAllowedOrigin('https://adyapan-report-tawny.vercel.app')).toBe(true);
    expect(isAllowedOrigin('https://adyapan-report-kx3x.vercel.app')).toBe(true);
    expect(isAllowedOrigin('https://adyapan-report-g4srt4y42-niranjanreddy0230-5464.vercel.app')).toBe(true);
    expect(isAllowedOrigin('https://adyapan-report-abc123-niranjanreddy0230-5464.vercel.app')).toBe(true);
  });

  it('allows localhost in non-prod', () => {
    expect(isAllowedOrigin('http://localhost:5173')).toBe(true);
  });

  it('rejects unrelated origins and deprecated vercel apps', () => {
    expect(isAllowedOrigin('https://evil-site.com')).toBe(false);
    expect(isAllowedOrigin('https://someone-else.vercel.app')).toBe(false);
    expect(isAllowedOrigin('https://adyapanreport.vercel.app')).toBe(false);
  });
});
