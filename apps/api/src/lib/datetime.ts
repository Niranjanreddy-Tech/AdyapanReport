/**
 * Business date helpers. The reporting business day is defined in Asia/Kolkata
 * (UTC+5:30, no DST). Timestamps elsewhere are stored in UTC.
 */
const KOLKATA_OFFSET_MINUTES = 5 * 60 + 30;

/** Returns YYYY-MM-DD for "now" (or a given instant) in Asia/Kolkata. */
export function kolkataBusinessDate(instant: Date = new Date()): string {
  const shifted = new Date(instant.getTime() + KOLKATA_OFFSET_MINUTES * 60_000);
  return shifted.toISOString().slice(0, 10);
}

/** Validates a YYYY-MM-DD string. */
export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
