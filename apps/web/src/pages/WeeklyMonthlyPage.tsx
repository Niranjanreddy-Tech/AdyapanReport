import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Spinner } from '../components/Spinner.js';
import { Alert } from '../components/Alert.js';
import { StreakBadge } from '../components/StreakBadge.js';
import type { MonthlyTeamRow, StreakLeaderboardRow, WeeklyTeamRow } from '../types/index.js';

const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function dayDot({ both, morning, eod, late }: { both: boolean; morning: boolean; eod: boolean; late: boolean }) {
  if (both) return late ? 'bg-amber-400 text-amber-950 font-bold' : 'bg-emerald-500 text-white font-bold';
  if (morning || eod) return 'bg-amber-200 text-amber-900 font-bold';
  return 'bg-rose-100 border border-rose-300 text-rose-700';
}

export function WeeklyMonthlyPage() {
  const [tab, setTab] = useState<'weekly' | 'monthly' | 'leaderboard'>('weekly');
  const [weekly, setWeekly] = useState<WeeklyTeamRow[]>([]);
  const [monthly, setMonthly] = useState<MonthlyTeamRow[]>([]);
  const [leaderboard, setLeaderboard] = useState<StreakLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.weeklySummary(),
      api.monthlySummary(),
      api.streakLeaderboard(),
    ])
      .then(([w, m, l]) => {
        setWeekly(w.summary);
        setMonthly(m.summary);
        setLeaderboard(l.leaderboard);
      })
      .catch(() => setError('Could not load summaries.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageShell maxWidth="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="step-label">Team summaries</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-ink">Weekly · Monthly · Streaks</h1>
        </div>
        <Link to="/dashboard" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Dashboard</Link>
      </div>

      {/* Tabs */}
      <div className="mt-5 flex rounded-xl border border-beige-300 bg-white p-1 w-fit gap-0.5">
        {(['weekly', 'monthly', 'leaderboard'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition ${tab === t ? 'bg-ink text-white' : 'text-ink-soft hover:bg-paper'}`}>
            {t === 'leaderboard' ? '🔥 Leaderboard' : t === 'weekly' ? '📅 Weekly' : '📊 Monthly'}
          </button>
        ))}
      </div>

      {error && <Alert tone="error" className="mt-4">{error}</Alert>}
      {loading ? <Spinner /> : (
        <>
          {/* ── Weekly ── */}
          {tab === 'weekly' && (
            <div className="mt-5 card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-paper">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Team</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted">Streak</th>
                      {weekly[0]?.days.map((d) => (
                        <th key={d.date} className="px-2 py-3 text-center text-xs font-semibold text-ink-muted">
                          <div>{DAYS_SHORT[new Date(`${d.date}T00:00:00Z`).getDay() === 0 ? 6 : new Date(`${d.date}T00:00:00Z`).getDay() - 1]}</div>
                          <div className="text-[10px] text-ink-muted/70">{d.date.slice(5)}</div>
                        </th>
                      ))}
                      <th className="px-4 py-3 text-center text-xs font-semibold text-ink-muted">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-200">
                    {weekly.map((row) => (
                      <tr key={row.team_id} className="hover:bg-paper/50">
                        <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">{row.team_name}</td>
                        <td className="px-4 py-3"><StreakBadge streak={row.current_streak} size="sm" /></td>
                        {row.days.map((d) => (
                          <td key={d.date} className="px-2 py-3 text-center">
                            <div
                              className={`mx-auto h-6 w-6 rounded-md flex items-center justify-center text-[10px] ${dayDot(d)}`}
                              title={`${d.date}${d.both ? ' ✅ Full' : d.morning ? ' 🌅AM' : d.eod ? ' 🌇PM' : ' ✕ Missed'}${d.late ? ' ⚠️' : ''}`}
                            >
                              {d.both ? '✓' : d.morning || d.eod ? '½' : '✕'}
                            </div>
                          </td>
                        ))}
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            row.totalBothDays >= 5
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : row.totalBothDays >= 3
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                          }`}>
                            {row.totalBothDays}/7
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Monthly ── */}
          {tab === 'monthly' && (
            <div className="mt-5 card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-paper">
                    <tr>
                      {['Team', 'Streak', 'Best streak', 'Full days', 'Morning only', 'EOD only', 'Missed', 'Late days', 'Completion'].map((h) => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-muted whitespace-nowrap">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-beige-200">
                    {monthly.map((row) => (
                      <tr key={row.team_id} className="hover:bg-paper/50">
                        <td className="px-4 py-3 font-semibold text-ink whitespace-nowrap">{row.team_name}</td>
                        <td className="px-4 py-3"><StreakBadge streak={row.current_streak} size="sm" /></td>
                        <td className="px-4 py-3 text-ink-soft">{row.longest_streak}d</td>
                        <td className="px-4 py-3 font-bold text-emerald-700">{row.bothDays}</td>
                        <td className="px-4 py-3 text-amber-600">{row.morningOnly}</td>
                        <td className="px-4 py-3 text-amber-600">{row.eodOnly}</td>
                        <td className="px-4 py-3 font-bold text-rose-600">{row.missedDays}</td>
                        <td className="px-4 py-3 text-amber-600">{row.lateDays}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-beige-200">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  row.completionPct >= 80
                                    ? 'bg-emerald-500'
                                    : row.completionPct >= 50
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                }`}
                                style={{ width: `${row.completionPct}%` }}
                              />
                            </div>
                            <span
                              className={`text-xs font-extrabold ${
                                row.completionPct >= 80
                                  ? 'text-emerald-800'
                                  : row.completionPct >= 50
                                  ? 'text-amber-800'
                                  : 'text-rose-800'
                              }`}
                            >
                              {row.completionPct}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Leaderboard ── */}
          {tab === 'leaderboard' && (
            <div className="mt-5 space-y-3">
              <p className="text-sm text-ink-muted">Teams ranked by current daily streak. Both morning + EOD needed each day.</p>
              {leaderboard.length === 0 ? (
                <div className="card p-8 text-center text-sm text-ink-muted">No streaks yet — submit daily to get on the board! 🔥</div>
              ) : (
                leaderboard.map((row, idx) => {
                  const medals = ['🥇', '🥈', '🥉'];
                  const medal = medals[idx] ?? `#${idx + 1}`;
                  return (
                    <div key={row.team_id} className={`card flex items-center gap-4 px-5 py-4 ${idx === 0 ? 'border-brand-300 bg-brand-50/40' : ''}`}>
                      <span className="text-xl w-8 shrink-0 text-center">{medal}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-ink">{row.team_name}</p>
                        <p className="text-xs text-ink-muted">Best ever: {row.longest_streak} days{row.last_streak_date ? ` · Last full day: ${row.last_streak_date}` : ''}</p>
                      </div>
                      <StreakBadge streak={row.current_streak} size="md" />
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
