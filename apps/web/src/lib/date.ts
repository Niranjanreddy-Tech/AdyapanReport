/** YYYY-MM-DD for "today" in Asia/Kolkata, computed in the browser. */
export function kolkataToday(): string {
  const now = new Date();
  const shifted = new Date(now.getTime() + (5 * 60 + 30) * 60_000);
  return shifted.toISOString().slice(0, 10);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  });
}
