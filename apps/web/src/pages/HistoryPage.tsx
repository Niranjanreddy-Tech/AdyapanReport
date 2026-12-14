import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Spinner } from '../components/Spinner.js';
import { Alert } from '../components/Alert.js';
import { Button } from '../components/Button.js';
import { Pagination } from '../components/Pagination.js';
import { StreakBadge, LateBadge } from '../components/StreakBadge.js';
import { kolkataToday, formatDate, formatDateTime } from '../lib/date.js';
import type { CalendarDay, ReportHistoryRow, TeamWithStreak } from '../types/index.js';

/* ── Calendar heatmap ──────────────────────────────────────────────────── */
function CalendarHeatmap({ days }: { days: CalendarDay[] }) {
  return (
    <div className="overflow-x-auto">
      <div className="inline-flex flex-wrap gap-1.5 py-1" style={{ minWidth: 360 }}>
        {days.map((d) => {
          const color = d.both
            ? d.late
              ? 'bg-amber-400 text-amber-950 font-bold'
              : 'bg-emerald-500 text-white font-bold'
            : d.morning || d.eod
            ? 'bg-amber-200 text-amber-900'
            : 'bg-rose-100 border border-rose-300 text-rose-700';
          return (
            <div
              key={d.date}
              className={`h-7 w-7 rounded-md ${color} flex items-center justify-center text-xs`}
              title={`${d.date}${d.both ? ' ✅' : d.morning ? ' 🌅' : d.eod ? ' 🌇' : ' ✕ Missed'}${d.late ? ' ⚠️' : ''}`}
            >
              {d.late && d.both ? '!' : !d.both && !d.morning && !d.eod ? '✕' : ''}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-emerald-500 inline-block" />
          <strong className="text-emerald-800">Full day (✓)</strong>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-400 inline-block" />
          <strong className="text-amber-800">Full day (late)</strong>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-amber-200 inline-block" />
          Partial
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-rose-100 border border-rose-300 inline-block" />
          <strong className="text-rose-700">Missed (✕)</strong>
        </span>
      </div>
    </div>
  );
}

/* ── History row ───────────────────────────────────────────────────────── */
function HistoryRow({ r, navigate }: { r: ReportHistoryRow; navigate: (p: string) => void }) {
  return (
    <tr className="hover:bg-paper/60 cursor-pointer transition" onClick={() => navigate(`/reports/${r.id}`)}>
      <td className="px-4 py-3">
        <p className="text-sm font-semibold text-ink">{r.team_name}</p>
        <p className="text-xs text-ink-muted">{r.submitter_name ?? '—'}</p>
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
            r.report_type === 'morning'
              ? 'border-amber-300 bg-amber-50 text-amber-800'
              : 'border-brand-300 bg-brand-50 text-brand-800'
          }`}
        >
          {r.report_type === 'morning' ? '🌅 Morning' : '🌇 EOD'}
        </span>
      </td>
      <td className="px-4 py-3">
        <p className="text-sm font-medium text-ink">{formatDate(r.reporting_date)}</p>
        <p className="text-xs text-ink-muted">{r.submitted_at_ist ? `${r.submitted_at_ist} IST` : formatDateTime(r.submitted_at)}</p>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
            ✓ Submitted
          </span>
          {r.late_flag && <LateBadge />}
          <StreakBadge streak={r.current_streak} size="sm" />
          {r.revision_number > 0 && (
            <span className="rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800">
              rev {r.revision_number}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        <span className="text-xs font-bold text-brand-600 hover:text-brand-700">View →</span>
      </td>
    </tr>
  );
}

/* ── Main Page ─────────────────────────────────────────────────────────── */
export function HistoryPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const today = kolkataToday();
  const initialTeamId = searchParams.get('teamId') ?? '';

  const [teams, setTeams] = useState<TeamWithStreak[]>([]);
  const [selectedTeam, setSelectedTeam] = useState(initialTeamId);
  const [reportType, setReportType] = useState('');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(`${today}T00:00:00Z`);
    return new Date(d.getTime() - 29 * 86_400_000).toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(today);
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState<ReportHistoryRow[]>([]);
  const [total, setTotal] = useState(0);
  const [calendar, setCalendar] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramTeam = searchParams.get('teamId');
    if (paramTeam) {
      setSelectedTeam(paramTeam);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => {
    api.teams().then((r) => {
      setTeams(r.teams);
      if (!selectedTeam && !searchParams.get('teamId') && r.teams[0]) setSelectedTeam(r.teams[0].id);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [hist, cal] = await Promise.all([
        api.history({ teamId: selectedTeam || undefined, dateFrom, dateTo, reportType: reportType || undefined, page, pageSize: 20 }),
        selectedTeam ? api.teamCalendar(selectedTeam) : Promise.resolve({ calendar: [] }),
      ]);
      setRows(hist.rows);
      setTotal(hist.total);
      setCalendar(cal.calendar);
    } catch {
      setError('Could not load history. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [selectedTeam, dateFrom, dateTo, reportType, page]);

  useEffect(() => { void load(); }, [load]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  return (
    <PageShell maxWidth="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="step-label">Report history</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">Every report, every day.</h1>
          <p className="mt-1 text-ink-muted">Date, time, submitter, streak and late flags — full timeline.</p>
        </div>
        <Link to="/dashboard" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Dashboard</Link>
      </div>

      {/* Filters */}
      <div className="card mt-5 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">Team</span>
          <select className="input-base py-2.5 text-sm" value={selectedTeam} onChange={(e) => { setSelectedTeam(e.target.value); setPage(1); }}>
            <option value="">All teams</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">Type</span>
          <select className="input-base py-2.5 text-sm" value={reportType} onChange={(e) => { setReportType(e.target.value); setPage(1); }}>
            <option value="">All</option>
            <option value="morning">Morning</option>
            <option value="eod">EOD</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">From</span>
          <input type="date" className="input-base py-2.5 text-sm" value={dateFrom} max={dateTo} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">To</span>
          <input type="date" className="input-base py-2.5 text-sm" value={dateTo} min={dateFrom} max={today} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} />
        </label>
        <div className="flex items-end">
          <Button variant="outline" onClick={() => void load()} className="w-full py-2.5 text-sm">Refresh</Button>
        </div>
      </div>

      {error && <Alert tone="error" className="mt-4">{error}</Alert>}

      {/* Calendar heatmap */}
      {selectedTeam && calendar.length > 0 && (
        <div className="card mt-5 p-5">
          <h2 className="mb-3 text-base font-bold text-ink">35-day activity heatmap</h2>
          <CalendarHeatmap days={calendar} />
        </div>
      )}

      {/* History table */}
      <div className="card mt-5 overflow-hidden">
        <div className="flex items-center justify-between border-b border-beige-200 px-5 py-4">
          <h2 className="text-base font-bold text-ink">Submission log</h2>
          <span className="text-xs text-ink-muted">{total} records</span>
        </div>
        {loading ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink-muted">No reports in this range.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-paper text-[11px] uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Team / Submitter</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Date & Time (IST)</th>
                  <th className="px-4 py-3">Flags</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-200">
                {rows.map((r) => <HistoryRow key={r.id} r={r} navigate={navigate} />)}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={20}
          onPageChange={setPage}
          itemLabel="reports"
        />
      </div>
    </PageShell>
  );
}
