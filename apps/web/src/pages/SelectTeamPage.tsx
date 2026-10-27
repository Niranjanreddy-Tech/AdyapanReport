import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { Alert } from '../components/Alert.js';
import { StreakBadge } from '../components/StreakBadge.js';
import { Pagination } from '../components/Pagination.js';
import { AppNav } from '../components/AppNav.js';
import { InlineName } from '../components/InlineName.js';
import { TeamCardSkeleton, HeroStatSkeleton } from '../components/Skeleton.js';
import { useAuth } from '../features/authentication/AuthContext.js';
import { kolkataToday, formatDate } from '../lib/date.js';
import type { ReportHistoryRow, TeamWithStreak } from '../types/index.js';
/* ── Live Clock ─────────────────────────────────────────────────────────── */
function useLiveClock() {
  const [time, setTime] = useState(() => {
    const now = new Date();
    const ist = new Date(now.getTime() + (5 * 60 + 30) * 60_000);
    return ist;
  });

  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      setTime(new Date(now.getTime() + (5 * 60 + 30) * 60_000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const hh = time.getUTCHours();
  const mm = String(time.getUTCMinutes()).padStart(2, '0');
  const ss = String(time.getUTCSeconds()).padStart(2, '0');
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;
  const timeStr = `${String(h12).padStart(2, '0')}:${mm}:${ss} ${ampm}`;
  const dateStr = time.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const greeting =
    hh < 12 ? 'Good morning' : hh < 17 ? 'Good afternoon' : 'Good evening';

  return { timeStr, dateStr, greeting };
}

/* ── Progress ring ──────────────────────────────────────────────────────── */
function ProgressRing({
  pct, size = 56, stroke = 5, color = '#FF7417',
}: { pct: number; size?: number; stroke?: number; color?: string }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#EFE7DC" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transform: 'rotate(-90deg)', transformOrigin: '50% 50%', transition: 'stroke-dashoffset .5s' }}
      />
    </svg>
  );
}

/* ── Main page ──────────────────────────────────────────────────────────── */
export function SelectTeamPage() {
  const navigate = useNavigate();
  const { me, updateName } = useAuth();
  const { timeStr, dateStr, greeting } = useLiveClock();
  const today = kolkataToday();

  const [teams, setTeams] = useState<TeamWithStreak[]>([]);
  const [todayHistory, setTodayHistory] = useState<ReportHistoryRow[]>([]);
  const [todayPage, setTodayPage] = useState(1);
  const todayPageSize = 5;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Derive a clean display name — never show raw slug like "tech-team"
  function cleanName(raw: string | null): string {
    if (!raw) return 'there';
    // If it looks like a slug (contains only lowercase + hyphens), prettify it
    if (/^[a-z0-9-]+$/.test(raw)) {
      return raw.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    }
    return raw;
  }
  const displayName = cleanName(me?.fullName ?? null);

  useEffect(() => {
    setLoading(true);
    setTeams([]);
    setTodayHistory([]);
    Promise.all([
      api.teams(),
      api.history({ dateFrom: today, dateTo: today, pageSize: 20, page: 1 }),
    ])
      .then(([teamsRes, histRes]) => {
        setTeams(teamsRes.teams);
        const userTeamIds = new Set(teamsRes.teams.map((t) => t.id));
        const filtered = me?.isOwner
          ? histRes.rows
          : histRes.rows.filter((r) => userTeamIds.has(r.team_id));
        setTodayHistory(filtered);
      })
      .catch(() => setError('Could not load your data. Please try again.'))
      .finally(() => setLoading(false));
  }, [today, me?.isOwner, me?.userId]);

  const topStreak = teams.reduce((max, t) => Math.max(max, t.current_streak), 0);
  const topTeam = teams.reduce((best, t) => (t.current_streak > best.current_streak ? t : best), teams[0]);

  // For each team — did they submit morning/EOD today?
  const submittedToday = new Map<string, { morning: boolean; eod: boolean }>();
  for (const row of todayHistory) {
    const entry = submittedToday.get(row.team_id) ?? { morning: false, eod: false };
    if (row.report_type === 'morning') entry.morning = true;
    if (row.report_type === 'eod') entry.eod = true;
    submittedToday.set(row.team_id, entry);
  }

  const totalExpected = teams.length * 2; // morning + eod per team
  const totalDone = todayHistory.length;
  const completionPct = totalExpected > 0 ? Math.round((totalDone / totalExpected) * 100) : 0;

  return (
    <div className="min-h-screen bg-paper">
      {/* ── STICKY DARK NAVBAR ───────────────────────────────────────────── */}
      <AppNav variant="dark" />

      {/* ── DARK HERO HEADER ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden bg-[#0F1117]">
        <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-10 left-16 h-48 w-48 rounded-full bg-brand-400/10 blur-3xl" aria-hidden />

        <div className="relative mx-auto max-w-5xl px-4">
          <div className="flex flex-col gap-6 pb-8 pt-4 sm:flex-row sm:items-end sm:justify-between">
            {/* left: greeting */}
            <div>
              <p className="text-sm font-semibold text-brand-400">{greeting},</p>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                <InlineName
                  name={displayName}
                  onSave={updateName}
                  light
                  textClass="text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
                />
                {' '}<span className="text-white/30">✦</span>
              </h1>
              {me?.role && (
                <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-white/40">
                  {me.role}
                </p>
              )}
              <p className="mt-3 text-xs text-white/40">{formatDate(today)}</p>
            </div>

            {/* right: live clock */}
            <div className="text-left sm:text-right">
              <p
                className="font-mono text-4xl font-extrabold tracking-tight text-white tabular-nums"
                aria-live="polite"
                aria-label={`Current time: ${timeStr}`}
              >
                {timeStr.slice(0, -3)}{' '}
                <span className="text-2xl font-bold text-brand-400">{timeStr.slice(-2)}</span>
              </p>
              <p className="mt-1 text-sm text-white/50">{dateStr}</p>
            </div>
          </div>

          {/* today's summary bar */}
          <div className="grid grid-cols-2 gap-3 pb-6 sm:grid-cols-4">
            {loading ? (
              <>
                <HeroStatSkeleton />
                <HeroStatSkeleton />
                <HeroStatSkeleton />
                <HeroStatSkeleton />
              </>
            ) : (
              <>
                <SummaryTile label="Teams active" value={`${submittedToday.size} / ${teams.length}`} icon="👥" />
                <SummaryTile label="Reports today" value={`${totalDone} / ${totalExpected}`} icon="📋" />
                <SummaryTile label="Top streak 🔥" value={topStreak > 0 ? `${topStreak} days` : '—'} sub={topTeam?.name} icon="🔥" />
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <ProgressRing pct={completionPct} />
                  <div>
                    <p className="text-xs font-semibold text-white/50">Completion</p>
                    <p className="text-xl font-extrabold text-white">{completionPct}%</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── BODY ────────────────────────────────────────────────────────── */}
      <main className="mx-auto max-w-5xl px-4 py-8 space-y-8">
        {error && <Alert tone="error">{error}</Alert>}
        {loading ? (
          <div className="space-y-8">
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div className="h-6 w-48 animate-pulse rounded-lg bg-beige-200" />
                <div className="h-4 w-24 animate-pulse rounded-lg bg-beige-200" />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => <TeamCardSkeleton key={i} />)}
              </div>
            </section>
            <section>
              <div className="mb-4 h-6 w-56 animate-pulse rounded-lg bg-beige-200" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => <TeamCardSkeleton key={i} />)}
              </div>
            </section>
          </div>
        ) : (
          <>
            {/* Today's report status per team */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-extrabold text-ink">Today&apos;s report status</h2>
                  <p className="text-xs text-ink-muted">Live morning & EOD submission tracking per team</p>
                </div>
                {me?.isOwner && (
                  <Link to="/history" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                    Full history →
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map((team) => {
                  const status = submittedToday.get(team.id) ?? { morning: false, eod: false };
                  const full = status.morning && status.eod;
                  const partial = status.morning || status.eod;
                  return (
                    <div
                      key={team.id}
                      className={`rounded-2xl border px-4 py-4 transition shadow-xs ${
                        full
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : partial
                          ? 'border-amber-300 bg-amber-50/40'
                          : 'border-rose-200 bg-rose-50/25'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{team.name}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {status.morning ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100/90 px-2.5 py-0.5 text-xs font-bold text-emerald-800 shadow-xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                ✓ Morning
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100/90 px-2.5 py-0.5 text-xs font-bold text-rose-800 shadow-xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                ✕ Morning
                              </span>
                            )}
                            {status.eod ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-100/90 px-2.5 py-0.5 text-xs font-bold text-emerald-800 shadow-xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                ✓ EOD
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100/90 px-2.5 py-0.5 text-xs font-bold text-rose-800 shadow-xs">
                                <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                ✕ EOD
                              </span>
                            )}
                          </div>
                        </div>
                        <StreakBadge streak={team.current_streak} size="sm" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Recent submissions today */}
            {todayHistory.length > 0 && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-extrabold text-ink">Submitted today</h2>
                  <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                    {todayHistory.length} total reports
                  </span>
                </div>
                <div className="card overflow-hidden">
                  <ul className="divide-y divide-beige-200">
                    {todayHistory
                      .slice((todayPage - 1) * todayPageSize, todayPage * todayPageSize)
                      .map((r) => (
                      <li key={r.id} className="flex items-center gap-3 px-4 py-3 hover:bg-paper/60">
                        <span className="text-xl shrink-0" aria-hidden>
                          {r.report_type === 'morning' ? '🌅' : '🌇'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">{r.team_name}</p>
                          <p className="text-xs text-ink-muted">
                            {r.submitter_name ?? '—'} · {r.submitted_at_ist ? `${r.submitted_at_ist} IST` : ''}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {r.late_flag ? (
                            <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                              ⚠️ Late
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 border border-emerald-300 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              ✓ Submitted
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              r.report_type === 'morning' ? 'bg-amber-100 text-amber-800' : 'bg-brand-100 text-brand-800'
                            }`}
                          >
                            {r.report_type === 'morning' ? 'Morning' : 'EOD'}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <Pagination
                    currentPage={todayPage}
                    totalPages={Math.max(1, Math.ceil(todayHistory.length / todayPageSize))}
                    totalItems={todayHistory.length}
                    pageSize={todayPageSize}
                    onPageChange={setTodayPage}
                    itemLabel="submissions"
                  />
                </div>
              </section>
            )}

            {/* Team selection */}
            <section>
              <h2 className="mb-1 text-lg font-extrabold text-ink">Select your team to report</h2>
              <p className="mb-4 text-sm text-ink-muted">You'll only see questions assigned to that team.</p>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {teams.map((team) => {
                  const status = submittedToday.get(team.id) ?? { morning: false, eod: false };
                  const full = status.morning && status.eod;
                  return (
                    <li key={team.id}>
                      <button
                        onClick={() => navigate(`/teams/${team.id}/choose`)}
                        className={`group relative w-full rounded-2xl border px-5 pb-4 pt-5 text-left shadow-card transition hover:border-brand-300 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-brand-500 ${
                          full ? 'border-emerald-200 bg-emerald-50/20' : 'border-beige-200 bg-card'
                        }`}
                      >
                        {full && (
                          <span className="absolute right-3 top-3 text-sm" title="Both reports submitted today" aria-label="Done">✅</span>
                        )}
                        <p className="pr-6 font-bold text-ink">{team.name}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <StreakBadge streak={team.current_streak} size="sm" />
                          {team.longest_streak > 0 && (
                            <span className="text-[11px] text-ink-muted">Best: {team.longest_streak}d</span>
                          )}
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {full ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                ✓ All Done Today
                              </span>
                            ) : status.morning ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                ⏳ EOD Pending
                              </span>
                            ) : status.eod ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                ⏳ Morning Pending
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                                ✕ Not Started
                              </span>
                            )}
                          </div>
                          <span className="grid h-7 w-7 place-items-center rounded-full bg-brand-50 text-brand-500 transition group-hover:bg-brand-500 group-hover:text-white">
                            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>
                              <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

/* ── Sub-components ─────────────────────────────────────────────────────── */
function SummaryTile({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
      <span className="text-xl shrink-0" aria-hidden>{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-white/50">{label}</p>
        <p className="text-lg font-extrabold text-white truncate">{value}</p>
        {sub && <p className="text-[10px] text-white/30 truncate">{sub}</p>}
      </div>
    </div>
  );
}
