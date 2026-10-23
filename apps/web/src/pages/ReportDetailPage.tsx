import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Spinner } from '../components/Spinner.js';
import { Alert } from '../components/Alert.js';
import { Button } from '../components/Button.js';
import { formatDate, formatDateTime } from '../lib/date.js';
import type { AnswerValue, Report, ReportRevision } from '../types/index.js';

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
  const [report, setReport] = useState<Report | null>(null);
  const [revisions, setRevisions] = useState<ReportRevision[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getReport(reportId)
      .then((r) => {
        setReport(r.report);
        setRevisions(r.revisions);
      })
      .catch(() => setError('Could not load this report.'))
      .finally(() => setLoading(false));
  }, [reportId]);

  return (
    <PageShell maxWidth="max-w-3xl">
      <div className="no-print flex items-center justify-between">
        <Link to="/teams" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
          ← Back to teams
        </Link>
        {report && (
          <Button variant="outline" onClick={() => window.print()}>
            Print
          </Button>
        )}
      </div>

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

            <dl className="mt-6 divide-y divide-beige-200">
              {Object.entries(report.answers).map(([k, v]) => (
                <div key={k} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                  <dt className="text-sm font-semibold text-ink-soft">{humanizeKey(k)}</dt>
                  <dd className="sm:col-span-2 text-sm text-ink whitespace-pre-wrap">{renderValue(v)}</dd>
                </div>
              ))}
            </dl>
          </div>

          {revisions.length > 0 && (
            <div className="card mt-6 px-6 py-6">
              <h2 className="text-lg font-bold text-ink">Revision history</h2>
              <ol className="mt-4 space-y-4">
                {revisions.map((rev) => (
                  <li key={rev.id} className="rounded-xl border border-beige-200 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-ink">Revision {rev.revision_number}</span>
                      <span className="text-xs text-ink-muted">{formatDateTime(rev.created_at)}</span>
                    </div>
                    {rev.reason && <p className="mt-1 text-sm text-ink-muted">Reason: {rev.reason}</p>}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </>
      ) : null}
    </PageShell>
  );
}
