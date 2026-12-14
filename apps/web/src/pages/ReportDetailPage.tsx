import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiRequestError } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Spinner } from '../components/Spinner.js';
import { Alert } from '../components/Alert.js';
import { Button } from '../components/Button.js';
import { DynamicField } from '../features/reports/DynamicField.js';
import { validateForm, type FieldErrors } from '../features/reports/validateForm.js';
import { useAuth } from '../features/authentication/AuthContext.js';
import { formatDate, formatDateTime } from '../lib/date.js';
import type { AnswerValue, Report, ReportQuestion, ReportRevision } from '../types/index.js';

function renderValue(v: AnswerValue): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (Array.isArray(v)) return v.length ? v.join(', ') : '—';
  return String(v);
}

function humanizeKey(k: string): string {
  return k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export function ReportDetailPage() {
  const { reportId = '' } = useParams();
  const { me } = useAuth();
  const [report, setReport] = useState<Report | null>(null);
  const [teamName, setTeamName] = useState<string>('');
  const [revisions, setRevisions] = useState<ReportRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Revise mode state
  const [editing, setEditing] = useState(false);
  const [questions, setQuestions] = useState<ReportQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, AnswerValue>>({});
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [reviseError, setReviseError] = useState<string | null>(null);
  const [reviseSuccess, setReviseSuccess] = useState<string | null>(null);
  const [savingRevision, setSavingRevision] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.getReport(reportId),
      api.teams().catch(() => ({ teams: [] })),
    ])
      .then(([r, teamsRes]) => {
        setReport(r.report);
        setRevisions(r.revisions);
        const foundTeam = teamsRes.teams.find((t) => t.id === r.report.team_id);
        if (foundTeam) setTeamName(foundTeam.name);
      })
      .catch(() => setError('Could not load this report.'))
      .finally(() => setLoading(false));
  }, [reportId]);

  const canRevise = useMemo(() => {
    if (!report || !me) return false;
    return me.isOwner || report.submitted_by === me.userId;
  }, [report, me]);

  async function startEditing() {
    if (!report) return;
    setReviseError(null);
    setReviseSuccess(null);
    setFieldErrors({});
    setDraftAnswers({ ...report.answers });
    setReason('');
    setEditing(true);
    if (questions.length === 0) {
      setLoadingQuestions(true);
      try {
        const res = await api.teamTemplates(report.team_id);
        const tpl = res.templates.find((t) => t.report_type === report.report_type);
        const activeQs = (tpl?.questions ?? [])
          .filter((q) => q.is_active)
          .sort((a, b) => a.display_order - b.display_order);
        setQuestions(activeQs);
      } catch {
        setReviseError('Could not load form questions for revision.');
      } finally {
        setLoadingQuestions(false);
      }
    }
  }

  async function submitRevision() {
    if (!report) return;
    setReviseError(null);
    if (questions.length > 0) {
      const found = validateForm(questions, draftAnswers);
      if (Object.keys(found).length > 0) {
        setFieldErrors(found);
        setReviseError('Please fix the highlighted fields.');
        return;
      }
    }
    setSavingRevision(true);
    try {
      const res = await api.reviseReport(report.id, {
        answers: draftAnswers,
        reason: reason.trim() || undefined,
      });
      setReport(res.report);
      // Reload revision history
      const refreshed = await api.getReport(report.id);
      setRevisions(refreshed.revisions);
      setEditing(false);
      setReviseSuccess(res.message);
    } catch (err) {
      setReviseError(err instanceof ApiRequestError ? err.message : 'Could not save revision.');
    } finally {
      setSavingRevision(false);
    }
  }

  return (
    <PageShell maxWidth="max-w-3xl">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link
          to={me?.isOwner ? '/dashboard' : '/teams'}
          className="text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          {me?.isOwner ? '← Back to dashboard' : '← Back to teams'}
        </Link>
        {report && (
          <div className="flex items-center gap-2">
            {canRevise && !editing && (
              <Button variant="dark" className="py-2 px-4 text-xs" onClick={() => void startEditing()}>
                ✏️ Revise report
              </Button>
            )}
            <Button variant="outline" className="py-2 px-4 text-xs" onClick={() => window.print()}>
              Print
            </Button>
          </div>
        )}
      </div>

      {reviseSuccess && <Alert tone="success" className="mt-4">{reviseSuccess}</Alert>}

      {loading ? (
        <Spinner />
      ) : error ? (
        <Alert tone="error" className="mt-6">{error}</Alert>
      ) : report ? (
        <>
          <div className="card mt-4 px-6 py-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
                {report.report_type === 'morning' ? '🌅 Morning' : '🌇 EOD'}
              </span>
              {teamName && (
                <span className="rounded-full bg-beige-100 px-3 py-1 text-xs font-bold text-ink">
                  {teamName}
                </span>
              )}
              <span className="rounded-full bg-beige-200 px-3 py-1 text-xs font-semibold text-ink-soft">
                {report.status}
                {report.revision_number > 0 ? ` · rev ${report.revision_number}` : ''}
              </span>
              {report.late_flag && (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-700">⚠️ Late submission</span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-ink">
              Report · {formatDate(report.reporting_date)}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Submitted {formatDateTime(report.submitted_at)}
              {report.submitted_at_ist ? ` · ${report.submitted_at_ist} IST` : ''}
            </p>

            {editing ? (
              <div className="mt-6 space-y-4 border-t border-beige-200 pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-ink">Revise answers</h2>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-xs font-semibold text-ink-muted hover:text-ink"
                  >
                    Cancel
                  </button>
                </div>

                {loadingQuestions ? (
                  <Spinner />
                ) : questions.length > 0 ? (
                  <div className="space-y-4">
                    {questions.map((q) => (
                      <div key={q.id} className="rounded-xl border border-beige-200 bg-paper/50 p-4">
                        <DynamicField
                          question={q}
                          value={draftAnswers[q.field_key]}
                          error={fieldErrors[q.field_key]}
                          onChange={(k, val) => {
                            setDraftAnswers((prev) => ({ ...prev, [k]: val }));
                            setFieldErrors((prev) => {
                              if (!prev[k]) return prev;
                              const next = { ...prev };
                              delete next[k];
                              return next;
                            });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-ink-muted">No active template questions found to edit.</p>
                )}

                <label className="block">
                  <span className="mb-1 block text-xs font-semibold text-ink-muted">Revision reason (optional)</span>
                  <input
                    className="input-base py-2.5 text-sm"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Updated final payment count"
                    maxLength={500}
                  />
                </label>

                {reviseError && <Alert tone="error">{reviseError}</Alert>}

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setEditing(false)} disabled={savingRevision}>
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    loading={savingRevision}
                    disabled={questions.length === 0}
                    onClick={() => void submitRevision()}
                  >
                    Save revision
                  </Button>
                </div>
              </div>
            ) : (
              <dl className="mt-6 divide-y divide-beige-200">
                {Object.entries(report.answers).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                    <dt className="text-sm font-semibold text-ink-soft">{humanizeKey(k)}</dt>
                    <dd className="sm:col-span-2 text-sm text-ink whitespace-pre-wrap">{renderValue(v)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {revisions.length > 0 && (
            <div className="card mt-6 px-6 py-6">
              <h2 className="text-lg font-bold text-ink">Revision history</h2>
              <ol className="mt-4 space-y-4">
                {revisions.map((rev) => {
                  const changedKeys = Array.from(
                    new Set([
                      ...Object.keys(rev.previous_answers ?? {}),
                      ...Object.keys(rev.revised_answers ?? {}),
                    ]),
                  ).filter(
                    (k) =>
                      JSON.stringify(rev.previous_answers?.[k]) !==
                      JSON.stringify(rev.revised_answers?.[k]),
                  );
                  return (
                    <li key={rev.id} className="rounded-xl border border-beige-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-ink">Revision {rev.revision_number}</span>
                        <span className="text-xs text-ink-muted">{formatDateTime(rev.created_at)}</span>
                      </div>
                      {rev.reason && <p className="mt-1 text-sm text-ink-muted">Reason: {rev.reason}</p>}
                      {changedKeys.length > 0 && (
                        <ul className="mt-3 space-y-1 border-t border-beige-200 pt-2 text-xs">
                          {changedKeys.map((k) => (
                            <li key={k} className="text-ink-soft">
                              <span className="font-semibold text-ink">{humanizeKey(k)}:</span>{' '}
                              <span className="line-through text-ink-muted">{renderValue(rev.previous_answers?.[k] ?? null)}</span>{' '}
                              → <span className="font-semibold text-emerald-700">{renderValue(rev.revised_answers?.[k] ?? null)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
        </>
      ) : null}
    </PageShell>
  );
}
