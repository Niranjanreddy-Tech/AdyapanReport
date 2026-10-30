import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Alert } from '../components/Alert.js';
import { Button } from '../components/Button.js';
import { EmptyState } from '../components/EmptyState.js';
import { BarChart } from '../components/charts/BarChart.js';
import { LineChart } from '../components/charts/LineChart.js';
import { LateBadge } from '../components/StreakBadge.js';
import { Pagination as PaginationControl } from '../components/Pagination.js';
import { MetricTileSkeleton, TableRowSkeleton } from '../components/Skeleton.js';
import { InlineName } from '../components/InlineName.js';
import { AppNav } from '../components/AppNav.js';
import { useAuth } from '../features/authentication/AuthContext.js';
import { kolkataToday, formatDate } from '../lib/date.js';
import type {
  DashboardAnalytics,
  Pagination as PaginationType,
  Report,
  Team,
} from '../types/index.js';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/* ── Live clock (IST) ────────────────────────────────────────────────────── */
function useDashboardClock() {
  const [ist, setIst] = useState(() => new Date(Date.now() + (5 * 60 + 30) * 60_000));
  useEffect(() => {
    const id = setInterval(
      () => setIst(new Date(Date.now() + (5 * 60 + 30) * 60_000)),
      1000,
    );
    return () => clearInterval(id);
  }, []);
  const hh = ist.getUTCHours();
  const mm = String(ist.getUTCMinutes()).padStart(2, '0');
  const ss = String(ist.getUTCSeconds()).padStart(2, '0');
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = String(hh % 12 || 12).padStart(2, '0');
  const timeStr = `${h12}:${mm}:${ss}`;
  const dateStr = ist.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  const greeting = hh < 12 ? 'Good morning' : hh < 17 ? 'Good afternoon' : 'Good evening';
  return { timeStr, ampm, dateStr, greeting };
}

export function DashboardPage() {
  const navigate = useNavigate();
  const today = kolkataToday();
  const { me, updateName } = useAuth();
  const { timeStr, ampm, dateStr, greeting } = useDashboardClock();

  // Clean display name
  function cleanName(raw: string | null): string {
    if (!raw) return 'Admin';
    if (/^[a-z0-9-]+$/.test(raw))
      return raw.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return raw;
  }
  const displayName = cleanName(me?.fullName ?? null);

  const [dateFrom, setDateFrom] = useState(today);
  const [dateTo, setDateTo] = useState(today);
  const [teamId, setTeamId] = useState('');
  const [reportType, setReportType] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const [analytics, setAnalytics] = useState<DashboardAnalytics | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [pagination, setPagination] = useState<PaginationType | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.teams().then((r) => setTeams(r.teams)).catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [a, list] = await Promise.all([
        api.analytics({ dateFrom, dateTo, teamId: teamId || undefined }),
        api.listReports({
          dateFrom,
          dateTo,
          teamId: teamId || undefined,
          reportType: reportType || undefined,
          status: status || undefined,
          search: search || undefined,
          page,
          pageSize: 10,
          sortDir,
          sortBy: 'reporting_date',
        }),
      ]);
      setAnalytics(a.analytics);
      setReports(list.reports);
      setPagination(list.pagination);
    } catch {
      setError('Could not load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, teamId, reportType, status, search, page, sortDir]);

  useEffect(() => {
    void load();
  }, [load]);

  function exportCsv() {
    const url = api.exportUrl({
      dateFrom,
      dateTo,
      teamId: teamId || undefined,
      reportType: reportType || undefined,
      status: status || undefined,
    });
    // Cookie is sent automatically via credentials: 'include'
    fetch(url, { credentials: 'include' })
      .then((r) => r.blob())
      .then((blob) => {
        const href = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = href;
        a.download = `adyapan-reports-${today}.csv`;
        a.click();
        URL.revokeObjectURL(href);
      })
      .catch(() => setError('Export failed. Please try again.'));
  }

  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? id;

  return (
    <div className="min-h-screen bg-paper">
      {/* ── STICKY DARK NAVBAR ───────────────────────────────────────────── */}
      <AppNav variant="dark" />

      {/* ── MODERN ADMIN HERO HEADER ───────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#0A0E1A] via-[#0F172A] to-[#0A0E1A] border-b border-white/[0.08] no-print">
        {/* Ambient lighting glows */}
        <div className="pointer-events-none absolute -right-10 -top-10 h-96 w-96 rounded-full bg-gradient-to-br from-brand-500/25 via-amber-500/15 to-transparent blur-[90px]" aria-hidden />
        <div className="pointer-events-none absolute -left-16 top-10 h-80 w-80 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/10 to-transparent blur-[90px]" aria-hidden />

        {/* Subtle engineering grid */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" aria-hidden>
          <defs>
            <pattern id="dash-header-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M28 0H0V28" fill="none" stroke="#FFFFFF" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dash-header-grid)" />
        </svg>

        <div className="relative mx-auto max-w-7xl px-4">
          {/* greeting + clock */}
          <div className="flex flex-col gap-5 py-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)] backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                <span>{greeting}</span>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <InlineName
                  name={displayName}
                  onSave={updateName}
                  light
                  textClass="text-3xl font-black tracking-tight text-white sm:text-4xl"
                />
                <span className="text-amber-400 text-2xl">✦</span>
              </div>
              <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-white/50">{me?.role ?? 'Owner'}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-[0_8px_32px_rgba(0,0,0,0.36)] backdrop-blur-xl sm:text-right sm:min-w-[240px]">
              <div className="flex items-center gap-2 sm:justify-end">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-400">Live IST</span>
              </div>
              <p className="mt-1 font-mono text-3xl font-black tracking-tight text-white tabular-nums sm:text-4xl" aria-live="polite">
                {timeStr}{' '}
                <span className="rounded-lg border border-brand-500/30 bg-brand-500/20 px-2 py-0.5 text-lg font-extrabold text-brand-400 shadow-[0_0_12px_rgba(255,116,23,0.3)]">{ampm}</span>
              </p>
              <p className="mt-1.5 text-xs font-medium text-white/50">{dateStr}</p>
            </div>
          </div>

          {/* ADYAPAN brand strip */}
          <div className="border-t border-white/[0.08] py-4 flex items-center justify-between gap-4">
            <p className="text-3xl font-black tracking-[0.2em] text-brand-500 sm:text-4xl drop-shadow-[0_0_20px_rgba(255,116,23,0.35)]">
              ADYAPAN
            </p>
            <p className="hidden text-xs text-white/40 sm:block">Owner dashboard · Daily report summary</p>
            <div className="flex items-center gap-3">
              <Button variant="ghost" className="border border-white/20 text-white/80 hover:border-white/50 hover:text-white text-xs bg-white/[0.03]" onClick={exportCsv}>
                Export CSV
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ── BODY ──────────────────────────────────────────────────────── */}
      <div className="mx-auto max-w-7xl px-4">
        {/* Filters */}
        <div className="no-print card mt-6 grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <LabeledInput label="From" type="date" value={dateFrom} max={dateTo} onChange={setDateFrom} />
          <LabeledInput label="To" type="date" value={dateTo} min={dateFrom} max={today} onChange={setDateTo} />
          <LabeledSelect label="Team" value={teamId} onChange={setTeamId} options={[{ v: '', l: 'All teams' }, ...teams.map((t) => ({ v: t.id, l: t.name }))]} />
          <LabeledSelect label="Type" value={reportType} onChange={setReportType} options={[{ v: '', l: 'All types' }, { v: 'morning', l: 'Morning' }, { v: 'eod', l: 'EOD' }]} />
          <LabeledSelect label="Status" value={status} onChange={setStatus} options={[{ v: '', l: 'Any status' }, { v: 'submitted', l: 'Submitted' }, { v: 'revised', l: 'Revised' }]} />
          <LabeledInput label="Search" type="text" value={search} placeholder="Search answers…" onChange={setSearch} />
        </div>

        {error && <Alert tone="error" className="mt-6">{error}</Alert>}

        {loading && !analytics ? (
          <div className="mt-6 space-y-6">
            {/* Metric tile skeletons */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => <MetricTileSkeleton key={i} />)}
            </div>
            {/* Table skeleton */}
            <div className="card overflow-hidden">
              <div className="border-b border-beige-200 px-5 py-4">
                <div className="h-5 w-32 animate-pulse rounded bg-beige-200" />
              </div>
              <table className="w-full">
                <tbody>
                  {Array.from({ length: 5 }).map((_, i) => <TableRowSkeleton key={i} />)}
                </tbody>
              </table>
            </div>
          </div>
        ) : analytics ? (
          <div className="mt-6 space-y-6 pb-16">
          {/* Morning not submitted panel */}
          <NotSubmittedPanel
            title={`Morning Report — Not Submitted (${analytics.missing.morning.length})`}
            subtitle="Teams that have not submitted today's login report"
            teams={analytics.missing.morning.map((m) => m.teamName)}
          />

          {/* Login attendance by vertical */}
          <section className="card p-5">
            <h2 className="text-lg font-bold text-ink">Login Attendance</h2>
            <p className="text-sm text-ink-muted">Vertical-wise morning attendance</p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {analytics.attendanceByVertical.map((v) => (
                <div key={v.vertical} className="rounded-xl border border-beige-200 bg-paper/60 px-4 py-3 shadow-xs">
                  <p className="text-sm font-bold text-ink">{v.vertical}</p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200/80 px-2 py-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">Present</p>
                      <p className="text-lg font-black text-emerald-700">{v.present}</p>
                    </div>
                    <div className={`rounded-lg px-2 py-1 ${v.absent > 0 ? 'bg-rose-50 border border-rose-300' : 'bg-paper border border-beige-200'}`}>
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${v.absent > 0 ? 'text-rose-800' : 'text-ink-muted'}`}>Absent</p>
                      <p className={`text-lg font-black ${v.absent > 0 ? 'text-rose-600' : 'text-ink'}`}>{v.absent}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {analytics.attendanceByVertical.some((v) => v.absentTeams.length > 0) && (
              <p className="mt-4 text-sm text-ink-soft">
                <span className="font-semibold">Teams with absentees:</span>{' '}
                {Array.from(new Set(analytics.attendanceByVertical.flatMap((v) => v.absentTeams))).join(', ')}
              </p>
            )}
          </section>

          {/* Charts: team performance + submission trend */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="text-lg font-bold text-ink">Team performance</h2>
              <p className="text-sm text-ink-muted">Payments vs target by team</p>
              <div className="mt-4">
                <BarChart
                  primaryLabel="Payments"
                  secondaryLabel="Target"
                  data={analytics.performance
                    .filter((p) => p.payments > 0 || p.target > 0)
                    .slice(0, 12)
                    .map((p) => ({ label: p.teamName.replace('TEAM ', ''), value: p.payments, secondary: p.target }))}
                />
              </div>
            </section>
            <section className="card p-5">
              <h2 className="text-lg font-bold text-ink">Submissions trend</h2>
              <p className="text-sm text-ink-muted">Last 7 days</p>
              <div className="mt-4">
                <LineChart
                  labels={analytics.trend.map((d) => formatDate(d.date).replace(/,.*/, '').replace(/\s\d{4}$/, ''))}
                  series={[
                    { label: 'Morning', color: '#1A1A1A', points: analytics.trend.map((d) => d.morning) },
                    { label: 'EOD', color: '#FF7417', points: analytics.trend.map((d) => d.eod) },
                  ]}
                />
              </div>
            </section>
          </div>

          {/* KPI tiles (dark + orange like screenshot) */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <TileDark label="Login reports" value={analytics.totals.morningSubmitted} sub="morning submissions" />
            <TileOrange label="Logout reports" value={analytics.totals.eodSubmitted} sub="EOD submissions" />
            <TileLight label="Sales working" value={analytics.totals.salesWorking} sub="reported team members" />
            <TileLight label="Payments" value={analytics.totals.payments} sub={`${inr(analytics.totals.revenueGenerated)} generated`} />
          </div>

          {/* Quick links to history / summaries */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <QuickLink to="/history" icon="📋" title="Report history" desc="Full timeline · date, time, submitter, flags" />
            <QuickLink to="/summaries" icon="📊" title="Weekly & monthly" desc="Team completion rates and progress" />
            <QuickLink to="/summaries" icon="🔥" title="Streak leaderboard" desc="Who's keeping the daily streak alive" />
          </div>

          {/* Sales section + support status cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
            <section className="card p-5">
              <h2 className="text-lg font-bold text-ink">Sales</h2>
              <p className="text-sm text-ink-muted">Team, submitter, working people, payments and revenue pipeline</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <RevenueTile label="Total Revenue Generated" value={inr(analytics.totals.revenueGenerated)} />
                <RevenueTile label="Total Revenue Projected" value={inr(analytics.totals.revenueProjected)} />
                <RevenueTile label="Total Pending Amount" value={inr(analytics.totals.pendingPayment)} />
              </div>
              <DataTable
                className="mt-4"
                head={['Team', 'Name', 'Working', 'Payments', 'Generated', 'Projected', 'Pending']}
                rows={analytics.salesTable.map((p) => [
                  p.teamName,
                  p.submitterName || '—',
                  p.working,
                  p.payments,
                  inr(p.revenueGenerated),
                  inr(p.revenueProjected),
                  inr(p.pendingPayment),
                ])}
                emptyText="No reports submitted yet."
                total={analytics.salesTable.length > 0 ? ['Total', '—', analytics.totals.salesWorking, analytics.totals.payments, inr(analytics.totals.revenueGenerated), inr(analytics.totals.revenueProjected), inr(analytics.totals.pendingPayment)] : undefined}
              />
            </section>

            <div className="space-y-4">
              {analytics.statusCards.map((c) => (
                <section key={c.teamName} className="card p-5">
                  <h3 className="text-base font-bold text-ink">{c.vertical}</h3>
                  <div className="mt-3">
                    {c.status === 'Submitted' ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 shadow-xs">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        ✓ Submitted
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-800 shadow-xs">
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                        ✕ Not Submitted
                      </span>
                    )}
                  </div>
                </section>
              ))}
              {analytics.missing.eod.length > 0 && (
                <NotSubmittedPanel
                  compact
                  title="EOD Report Not Submitted"
                  teams={analytics.missing.eod.map((m) => m.teamName)}
                />
              )}
            </div>
          </div>

          {/* Target vs achievement */}
          <section className="card p-5">
            <h2 className="text-lg font-bold text-ink">Target vs achievement</h2>
            <p className="text-sm text-ink-muted">
              {analytics.totals.targetMet} of {analytics.totals.targetTeams} teams met target
            </p>
            <DataTable
              className="mt-4"
              head={['Team', 'Target (number of payments)', 'Got', 'Status']}
              rows={analytics.performance
                .filter((p) => p.target > 0)
                .map((p) => [
                  p.teamName,
                  p.target,
                  p.payments,
                  p.targetMet ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      ✓ Target Met
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                      ✕ Below Target
                    </span>
                  ),
                ])}
              emptyText="No reports submitted yet."
            />
          </section>

          {/* Lead Gen */}
          <section className="card p-5">
            <h2 className="text-lg font-bold text-ink">Lead Gen</h2>
            <p className="text-sm text-ink-muted">Daily output by team and submitter</p>
            <DataTable
              className="mt-4"
              head={['Team', 'Name', 'Working', 'Leads', 'Qualified', 'Campaigns', 'WhatsApp Groups', 'Participants']}
              rows={analytics.leadGenTable
                .filter((l) => l.working || l.leads)
                .map((l) => [l.teamName, l.submitterName || '—', l.working, l.leads, l.qualified, l.campaigns, l.whatsappGroups, l.participants])}
              emptyText="No reports submitted yet."
            />
          </section>

          {/* Managers */}
          <section className="card p-5">
            <h2 className="text-lg font-bold text-ink">Managers</h2>
            <p className="text-sm text-ink-muted">Reported payments and revenue</p>
            <DataTable
              className="mt-4"
              head={['Name', 'Payments', 'Generated']}
              rows={analytics.managersTable.map((m) => [m.submitterName || m.teamName, m.payments, inr(m.revenueGenerated)])}
              emptyText="No reports submitted yet."
            />
          </section>

          {/* Revenue comparison */}
          <section className="card p-5">
            <h2 className="text-lg font-bold text-ink">Revenue Comparison</h2>
            <div className="mt-4 space-y-3">
              <CompareRow
                label="Revenue Generated"
                a={`Sales ${inr(analytics.revenueComparison.salesRevenue)}`}
                b={`Postsales ${inr(analytics.revenueComparison.postsalesRevenue)}`}
              />
              <CompareRow
                label="Pending"
                a={`Sales ${inr(analytics.revenueComparison.salesPending)}`}
                b={`Postsales ${inr(analytics.revenueComparison.postsalesPending)}`}
              />
            </div>
          </section>

          {/* All reports table (existing) */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-beige-200 px-5 py-4">
              <h2 className="text-lg font-bold text-ink">All reports</h2>
              <button
                className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                onClick={() => setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))}
              >
                Date {sortDir === 'desc' ? '↓' : '↑'}
              </button>
            </div>
            {reports.length === 0 ? (
              <div className="p-6">
                <EmptyState title="No reports found" description="Try widening the date range or clearing filters." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-paper text-xs uppercase tracking-wide text-ink-muted">
                    <tr>
                      <th className="px-5 py-3">Team</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Date · Time (IST)</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-200">
                    {reports.map((r) => (
                      <tr key={r.id} className="hover:bg-paper/60">
                        <td className="px-5 py-3 font-medium text-ink">{teamName(r.team_id)}</td>
                        <td className="px-5 py-3">{r.report_type === 'morning' ? '🌅 Morning' : '🌇 EOD'}</td>
                        <td className="px-5 py-3">
                          <div className="text-sm">{formatDate(r.reporting_date)}</div>
                          <div className="text-xs text-ink-muted">{r.submitted_at_ist ? `${r.submitted_at_ist} IST` : ''}</div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {r.late_flag && <LateBadge />}
                            {r.status === 'submitted' ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                ✓ Submitted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-800">
                                {r.status}
                              </span>
                            )}
                            {r.revision_number > 0 && (
                              <span className="rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                                rev {r.revision_number}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button className="text-sm font-semibold text-brand-600 hover:text-brand-700" onClick={() => navigate(`/reports/${r.id}`)}>
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {pagination && (
              <PaginationControl
                currentPage={page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                pageSize={10}
                onPageChange={setPage}
                itemLabel="reports"
              />
            )}
          </section>
        </div>
      ) : null}
      </div>
    </div>
  );
}

/* ----------------------------- sub-components ----------------------------- */

function NotSubmittedPanel({ title, subtitle, teams, compact }: { title: string; subtitle?: string; teams: string[]; compact?: boolean }) {
  if (teams.length === 0 && !compact) return null;
  return (
    <section className="rounded-2xl border-2 border-rose-300 bg-rose-50/90 p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-rose-900 flex items-center gap-2">
            <span className="flex h-3 w-3 rounded-full bg-rose-500 animate-pulse" />
            {title}
          </h2>
          {subtitle && <p className="text-sm font-medium text-rose-800/80 mt-0.5">{subtitle}</p>}
        </div>
        {teams.length > 0 && (
          <span className="rounded-full bg-rose-200 border border-rose-300 px-3 py-1 text-xs font-bold text-rose-900 shrink-0">
            {teams.length} Missing
          </span>
        )}
      </div>
      {teams.length === 0 ? (
        <p className="mt-3 text-sm font-semibold text-emerald-800 bg-emerald-100/70 border border-emerald-300 rounded-xl px-4 py-2.5">
          ✓ All teams have submitted! Excellent compliance 🎉
        </p>
      ) : compact ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {teams.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-bold text-rose-800 shadow-xs">
              ✕ {t}
            </span>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((t) => (
            <div key={t} className="flex items-center justify-between rounded-xl border border-rose-200 bg-white px-4 py-3 shadow-xs">
              <span className="text-sm font-bold text-ink">{t}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                ✕ Pending
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function TileDark({ label, value, sub }: { label: string; value: number | string; sub: string }) {
  return (
    <div className="rounded-2xl bg-ink p-5 text-white">
      <p className="text-xs font-semibold text-white/70">{label}</p>
      <p className="mt-1 text-3xl font-extrabold">{value}</p>
      <p className="mt-0.5 text-xs text-white/60">{sub}</p>
    </div>
  );
}
function TileOrange({ label, value, sub }: { label: string; value: number | string; sub: string }) {
  return (
    <div className="rounded-2xl bg-brand-500 p-5 text-white">
      <p className="text-xs font-semibold text-white/80">{label}</p>
      <p className="mt-1 text-3xl font-extrabold">{value}</p>
      <p className="mt-0.5 text-xs text-white/70">{sub}</p>
    </div>
  );
}
function TileLight({ label, value, sub }: { label: string; value: number | string; sub: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p className="mt-1 text-3xl font-extrabold text-ink">{value}</p>
      <p className="mt-0.5 text-xs text-ink-muted">{sub}</p>
    </div>
  );
}

function RevenueTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-beige-200 px-4 py-4">
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-ink">{value}</p>
    </div>
  );
}

function CompareRow({ label, a, b }: { label: string; a: string; b: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-beige-200 px-4 py-3">
      <div className="text-sm">
        <span className="font-bold text-ink">{label}:</span>{' '}
        <span className="text-ink-soft">{a} vs {b}</span>
      </div>
      <span className="text-green-600" aria-hidden>✓</span>
    </div>
  );
}

function DataTable({
  head,
  rows,
  emptyText,
  total,
  className,
}: {
  head: string[];
  rows: (React.ReactNode)[][];
  emptyText: string;
  total?: (React.ReactNode)[];
  className?: string;
}) {
  return (
    <div className={`overflow-x-auto rounded-xl border border-beige-200 ${className ?? ''}`}>
      <table className="w-full text-left text-sm">
        <thead className="bg-paper text-[11px] uppercase tracking-wide text-ink-muted">
          <tr>
            {head.map((h) => (
              <th key={h} className="px-4 py-3 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-beige-200">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={head.length} className="px-4 py-6 text-sm text-ink-muted">{emptyText}</td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={i} className="hover:bg-paper/50">
                {row.map((cell, j) => (
                  <td key={j} className={`px-4 py-3 ${j === 0 ? 'font-medium text-ink' : 'text-ink-soft'}`}>{cell}</td>
                ))}
              </tr>
            ))
          )}
          {total && (
            <tr className="bg-paper font-bold text-ink">
              {total.map((cell, j) => (
                <td key={j} className="px-4 py-3">{cell}</td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function QuickLink({ to, icon, title, desc }: { to: string; icon: string; title: string; desc: string }) {
  return (
    <a href={to} className="card flex items-center gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
      <span className="text-2xl shrink-0" aria-hidden>{icon}</span>
      <div>
        <p className="text-sm font-bold text-ink">{title}</p>
        <p className="text-xs text-ink-muted">{desc}</p>
      </div>
    </a>
  );
}

function LabeledInput({
  label, type, value, onChange, placeholder, min, max,
}: { label: string; type: string; value: string; onChange: (v: string) => void; placeholder?: string; min?: string; max?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-ink-muted">{label}</span>
      <input type={type} value={value} min={min} max={max} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="input-base py-2.5 text-sm" />
    </label>
  );
}

function LabeledSelect({
  label, value, onChange, options,
}: { label: string; value: string; onChange: (v: string) => void; options: { v: string; l: string }[] }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-ink-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="input-base py-2.5 text-sm">
        {options.map((o) => (
          <option key={o.v} value={o.v}>{o.l}</option>
        ))}
      </select>
    </label>
  );
}
