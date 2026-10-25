import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiRequestError } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Alert } from '../components/Alert.js';
import { Button } from '../components/Button.js';
import { Field } from '../components/Field.js';
import { DynamicField } from '../features/reports/DynamicField.js';
import { validateForm, type FieldErrors } from '../features/reports/validateForm.js';
import { FieldSkeleton } from '../components/Skeleton.js';
import { kolkataToday } from '../lib/date.js';
import type { AnswerValue, ReportTemplate } from '../types/index.js';

type ReportType = 'morning' | 'eod';

export function ReportFormPage() {
  const { teamId = '', reportType = 'morning' } = useParams<{ teamId: string; reportType: ReportType }>();
  const navigate = useNavigate();

  const [template, setTemplate] = useState<ReportTemplate | null>(null);
  const [teamName, setTeamName] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [reportingDate, setReportingDate] = useState<string>(kolkataToday());
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [duplicate, setDuplicate] = useState<{ reportId: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([api.teamTemplates(teamId), api.teams()])
      .then(([tpl, teams]) => {
        if (!active) return;
        const match = tpl.templates.find((t) => t.report_type === reportType) ?? null;
        setTemplate(match);
        setTeamName(teams.teams.find((t) => t.id === teamId)?.name ?? '');
        if (!match) setLoadError('No report template is configured for this team yet.');
      })
      .catch(() => active && setLoadError('Could not load the report form. Please try again.'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [teamId, reportType]);

  const questions = useMemo(
    () => (template?.questions ?? []).filter((q) => q.is_active).sort((a, b) => a.display_order - b.display_order),
    [template],
  );

  function onChange(fieldKey: string, value: AnswerValue) {
    setAnswers((prev) => ({ ...prev, [fieldKey]: value }));
    setErrors((prev) => {
      if (!prev[fieldKey]) return prev;
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  }

  async function submit(allowRevision = false) {
    if (!template) return;
    setSubmitError(null);
    setSuccess(null);
    setDuplicate(null);

    const found = validateForm(questions, answers);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      setSubmitError('Please fix the highlighted fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createReport({
        teamId,
        reportType,
        reportingDate,
        answers,
        allowRevision,
      });
      // Only show success after the server confirms persistence.
      setSuccess(res.message);
      setTimeout(() => navigate(`/reports/${res.report.id}`), 900);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 409) {
          const details = err.details as { reportId?: string } | undefined;
          setDuplicate(details?.reportId ? { reportId: details.reportId } : null);
          setSubmitError('You already submitted this report for this date.');
        } else if (err.code === 'bad_request' && Array.isArray(err.details)) {
          const serverErrors: FieldErrors = {};
          for (const d of err.details as { field: string; message: string }[]) {
            serverErrors[d.field] = d.message;
          }
          setErrors(serverErrors);
          setSubmitError('Please fix the highlighted fields.');
        } else if (err.code === 'network_error') {
          setSubmitError(err.message);
        } else {
          setSubmitError(err.message || 'Could not save your report. Your entries are preserved.');
        }
      } else {
        setSubmitError('Could not save your report. Your entries are preserved.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageShell maxWidth="max-w-2xl">
      <Link
        to={`/teams/${teamId}/choose`}
        className="no-print inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
      >
        <span aria-hidden>←</span> Back
      </Link>

      {loading ? (
        <div className="mt-4 overflow-hidden rounded-2xl border border-beige-200 bg-card shadow-card">
          <div className="h-24 animate-pulse rounded-t-2xl bg-brand-300/60" />
          <div className="space-y-5 px-6 py-6">
            {Array.from({ length: 5 }).map((_, i) => <FieldSkeleton key={i} />)}
          </div>
        </div>
      ) : loadError ? (
        <Alert tone="error" className="mt-6">{loadError}</Alert>
      ) : template ? (
        <div className="mt-4 overflow-hidden rounded-2xl border border-beige-200 bg-card shadow-card">
          {/* Orange header */}
          <div className="bg-brand-500 px-6 py-5 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-white/80">
              {reportType === 'morning' ? 'Step 3 of 3 · Morning' : 'Step 3 of 3 · EOD'}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">{template.title}</h1>
            <p className="mt-1 text-sm text-white/90">
              {teamName} {template.description ? `· ${template.description}` : ''}
            </p>
          </div>

          <form
            className="space-y-5 px-6 py-6"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(false);
            }}
            noValidate
          >
            <Field label="Reporting date" htmlFor="reporting-date" required>
              <input
                id="reporting-date"
                type="date"
                className="input-base"
                value={reportingDate}
                max={kolkataToday()}
                onChange={(e) => setReportingDate(e.target.value)}
              />
            </Field>

            {questions.map((q) => (
              <DynamicField
                key={q.id}
                question={q}
                value={answers[q.field_key]}
                error={errors[q.field_key]}
                onChange={onChange}
              />
            ))}

            {submitError && (
              <Alert tone="error">
                {submitError}
                {duplicate && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" type="button" onClick={() => navigate(`/reports/${duplicate.reportId}`)}>
                      View existing report
                    </Button>
                    <Button variant="dark" type="button" loading={submitting} onClick={() => void submit(true)}>
                      Submit as revision
                    </Button>
                  </div>
                )}
              </Alert>
            )}
            {success && <Alert tone="success">{success}</Alert>}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" type="button" onClick={() => navigate(`/teams/${teamId}/choose`)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" loading={submitting}>
                Submit Report
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </PageShell>
  );
}
