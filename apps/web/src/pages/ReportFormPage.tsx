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
import { useAuth } from '../features/authentication/AuthContext.js';
import type { AnswerValue, ReportTemplate } from '../types/index.js';

type ReportType = 'morning' | 'eod';

interface FormStep {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
  questionKeys: string[];
}

export function ReportFormPage() {
  const { teamId = '', reportType = 'morning' } = useParams<{ teamId: string; reportType: ReportType }>();
  const navigate = useNavigate();
  const { me } = useAuth();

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

  // Stepped wizard state
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'stepped' | 'full'>('stepped');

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
    () =>
      (template?.questions ?? [])
        .filter((q) => q.is_active)
        .sort((a, b) => a.display_order - b.display_order),
    [template],
  );

  // Pre-fill user's name if available from profile
  useEffect(() => {
    if (me?.fullName && !answers['your_name']) {
      // Prettify if slug
      const raw = me.fullName;
      const clean = /^[a-z0-9-]+$/.test(raw)
        ? raw.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
        : raw;
      setAnswers((prev) => (prev['your_name'] ? prev : { ...prev, your_name: clean }));
    }
  }, [me?.fullName, answers]);

  // Build logical steps
  const steps: FormStep[] = useMemo(() => {
    if (questions.length <= 3) {
      return [
        {
          id: 'step-all',
          title: 'Daily Report Details',
          shortTitle: 'Details',
          description: 'Fill in your report details for today.',
          icon: '📋',
          questionKeys: questions.map((q) => q.field_key),
        },
      ];
    }

    const isAttendanceOrPeople = (k: string, label: string) => {
      const l = `${k} ${label}`.toLowerCase();
      return (
        l.includes('name') ||
        l.includes('working') ||
        l.includes('people') ||
        l.includes('leave') ||
        l.includes('attendance') ||
        l.includes('responding') ||
        l.includes('strength')
      );
    };

    const isBlockerOrRemarks = (k: string, label: string) => {
      const l = `${k} ${label}`.toLowerCase();
      return (
        l.includes('blocker') ||
        l.includes('remark') ||
        l.includes('note') ||
        l.includes('support') ||
        l.includes('dependency') ||
        l.includes('reason') ||
        l.includes('challenge')
      );
    };

    const step1Keys: string[] = [];
    const step2Keys: string[] = [];
    const step3Keys: string[] = [];

    for (const q of questions) {
      if (isAttendanceOrPeople(q.field_key, q.label) && step1Keys.length < 4) {
        step1Keys.push(q.field_key);
      } else if (isBlockerOrRemarks(q.field_key, q.label)) {
        step3Keys.push(q.field_key);
      } else {
        step2Keys.push(q.field_key);
      }
    }

    // Fallback if uneven
    if (step1Keys.length === 0 || (step2Keys.length === 0 && step3Keys.length === 0)) {
      const chunkSize = Math.ceil(questions.length / 3);
      return [
        {
          id: 'step-1',
          title: 'Overview & Attendance',
          shortTitle: 'Attendance',
          description: 'Team details, attendance and capacity status.',
          icon: '👥',
          questionKeys: questions.slice(0, chunkSize).map((q) => q.field_key),
        },
        {
          id: 'step-2',
          title: 'Tasks & Deliverables',
          shortTitle: 'Tasks',
          description: 'Daily progress, allocations and key updates.',
          icon: '🚀',
          questionKeys: questions.slice(chunkSize, chunkSize * 2).map((q) => q.field_key),
        },
        {
          id: 'step-3',
          title: 'Blockers & Wrap-up',
          shortTitle: 'Remarks',
          description: 'Dependencies, roadblocks and additional notes.',
          icon: '🛡️',
          questionKeys: questions.slice(chunkSize * 2).map((q) => q.field_key),
        },
      ].filter((s) => s.questionKeys.length > 0);
    }

    const computed: FormStep[] = [];
    if (step1Keys.length > 0) {
      computed.push({
        id: 'step-1',
        title: 'Attendance & Capacity',
        shortTitle: 'Attendance',
        description: 'Who is reporting and capacity details for today.',
        icon: '👥',
        questionKeys: step1Keys,
      });
    }
    if (step2Keys.length > 0) {
      computed.push({
        id: 'step-2',
        title: 'Tasks & Deliverables',
        shortTitle: 'Tasks',
        description: 'Planned activities, targets and project allocations.',
        icon: '🚀',
        questionKeys: step2Keys,
      });
    }
    if (step3Keys.length > 0) {
      computed.push({
        id: 'step-3',
        title: 'Blockers & Remarks',
        shortTitle: 'Wrap-up',
        description: 'Dependencies, roadblocks and final updates.',
        icon: '🛡️',
        questionKeys: step3Keys,
      });
    }

    return computed;
  }, [questions]);

  // Safe current step
  const activeStep = steps[currentStepIndex] ?? steps[0];
  const isLastStep = viewMode === 'full' || currentStepIndex === steps.length - 1;
  const isFirstStep = currentStepIndex === 0;

  function onChange(fieldKey: string, value: AnswerValue) {
    setAnswers((prev) => ({ ...prev, [fieldKey]: value }));
    setErrors((prev) => {
      if (!prev[fieldKey]) return prev;
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
  }

  // Validate only questions belonging to a given step
  function validateStep(step: FormStep): boolean {
    const stepQuestions = questions.filter((q) => step.questionKeys.includes(q.field_key));
    const stepErrors = validateForm(stepQuestions, answers);

    // Validate reportingDate on step 1
    if (step === steps[0] && !reportingDate) {
      stepErrors['reportingDate'] = 'Reporting date is required';
    }

    if (Object.keys(stepErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      setSubmitError('Please complete all required fields on this step.');
      return false;
    }
    setSubmitError(null);
    return true;
  }

  function safeScrollTo(top: number) {
    try {
      if (
        typeof window !== 'undefined' &&
        typeof window.scrollTo === 'function' &&
        !window.navigator.userAgent.includes('jsdom')
      ) {
        window.scrollTo({ top, behavior: 'smooth' });
      }
    } catch {
      // ignore in environments like jsdom
    }
  }

  function handleNextStep() {
    if (!activeStep) return;
    if (!validateStep(activeStep)) {
      safeScrollTo(120);
      return;
    }
    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
      safeScrollTo(100);
    }
  }

  function handlePrevStep() {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
      safeScrollTo(100);
    }
  }

  async function submit(allowRevision = false) {
    if (!template) return;
    setSubmitError(null);
    setSuccess(null);
    setDuplicate(null);

    const found = validateForm(questions, answers);
    if (!reportingDate) {
      found['reportingDate'] = 'Reporting date is required';
    }

    if (Object.keys(found).length > 0) {
      setErrors(found);
      setSubmitError('Please fix the highlighted fields before submitting.');

      // If in stepped mode, switch to the first step containing an error
      if (viewMode === 'stepped') {
        const errorKeys = Object.keys(found);
        const stepWithError = steps.findIndex(
          (s, idx) =>
            (idx === 0 && errorKeys.includes('reportingDate')) ||
            s.questionKeys.some((k) => errorKeys.includes(k)),
        );
        if (stepWithError !== -1) {
          setCurrentStepIndex(stepWithError);
        }
      }
      safeScrollTo(120);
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

  // Calculate overall completion percentage
  const totalRequired = useMemo(() => {
    let count = 1; // reportingDate
    for (const q of questions) {
      if (q.is_required) count++;
    }
    return count;
  }, [questions]);

  const filledCount = useMemo(() => {
    let count = reportingDate ? 1 : 0;
    for (const q of questions) {
      if (q.is_required) {
        const val = answers[q.field_key];
        if (val !== undefined && val !== null && val !== '') {
          count++;
        }
      }
    }
    return count;
  }, [questions, answers, reportingDate]);

  const progressPct = totalRequired > 0 ? Math.min(100, Math.round((filledCount / totalRequired) * 100)) : 0;

  return (
    <PageShell maxWidth="max-w-3xl">
      {/* ── Top Bar Navigation ── */}
      <div className="no-print flex items-center justify-between py-2">
        <Link
          to={`/teams/${teamId}/choose`}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-ink-soft transition hover:bg-beige-200/60 hover:text-ink"
        >
          <span aria-hidden className="text-base">←</span>
          <span>Back</span>
        </Link>

        {steps.length > 1 && (
          <div className="flex items-center gap-1 rounded-full border border-beige-300 bg-white/80 p-0.5 text-xs shadow-sm backdrop-blur">
            <button
              type="button"
              onClick={() => setViewMode('stepped')}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                viewMode === 'stepped'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Step by Step
            </button>
            <button
              type="button"
              onClick={() => setViewMode('full')}
              className={`rounded-full px-3 py-1 font-semibold transition ${
                viewMode === 'full'
                  ? 'bg-brand-500 text-white shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Full Page
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-4 overflow-hidden rounded-3xl border border-beige-200 bg-card shadow-card">
          <div className="h-32 animate-pulse rounded-t-3xl bg-brand-300/40" />
          <div className="space-y-6 px-6 py-8 sm:px-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <FieldSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : loadError ? (
        <Alert tone="error" className="mt-6">
          {loadError}
        </Alert>
      ) : template ? (
        <div className="mt-3 overflow-hidden rounded-3xl border border-beige-200/90 bg-card shadow-card">
          {/* ── Vibrant Modern Hero Header ── */}
          <div className="relative overflow-hidden bg-gradient-to-br from-[#FF6B00] via-[#FF7417] to-[#E65600] px-6 py-6 text-white sm:px-8 sm:py-7">
            {/* Ambient decorative blur circle */}
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/15 blur-2xl"
              aria-hidden
            />
            <div
              className="pointer-events-none absolute -bottom-10 left-10 h-36 w-36 rounded-full bg-black/10 blur-xl"
              aria-hidden
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-sm">
                <span>{reportType === 'morning' ? '☀️' : '🌙'}</span>
                <span>{reportType === 'morning' ? 'Step 3 of 3 · Morning' : 'Step 3 of 3 · EOD'}</span>
              </span>

              <span className="text-xs font-semibold text-white/80">
                {filledCount} of {totalRequired} required filled ({progressPct}%)
              </span>
            </div>

            <h1 className="relative z-10 mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
              {template.title}
            </h1>
            <p className="relative z-10 mt-1.5 max-w-xl text-sm font-medium text-white/90">
              <span className="font-bold text-white">{teamName}</span>
              {template.description ? ` · ${template.description}` : ''}
            </p>

            {/* Dynamic Progress Bar */}
            <div className="relative z-10 mt-5 h-2 w-full overflow-hidden rounded-full bg-black/20">
              <div
                className="h-full rounded-full bg-white transition-all duration-500 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Stepper Pill Indicators (shown when multiple steps) */}
            {steps.length > 1 && viewMode === 'stepped' && (
              <div className="relative z-10 mt-5 flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold scrollbar-none">
                {steps.map((st, i) => {
                  const isCurrent = i === currentStepIndex;
                  const isPassed = i < currentStepIndex;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        // Allow navigating directly to visited steps or validating
                        if (i < currentStepIndex || validateStep(activeStep)) {
                          setCurrentStepIndex(i);
                          safeScrollTo(100);
                        }
                      }}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 transition ${
                        isCurrent
                          ? 'bg-white text-brand-700 shadow-md ring-2 ring-white/60'
                          : isPassed
                            ? 'bg-white/25 text-white hover:bg-white/35'
                            : 'bg-black/15 text-white/70 hover:bg-black/25'
                      }`}
                    >
                      <span className="grid h-4 w-4 place-items-center rounded-full bg-current/15 text-[10px] font-bold">
                        {isPassed ? '✓' : i + 1}
                      </span>
                      <span>{st.shortTitle}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Form Body ── */}
          <form
            className="px-6 py-7 sm:px-8 sm:py-8"
            onSubmit={(e) => {
              e.preventDefault();
              if (viewMode === 'stepped' && !isLastStep) {
                handleNextStep();
              } else {
                void submit(false);
              }
            }}
            noValidate
          >
            {/* Step Header Banner (stepped mode) */}
            {viewMode === 'stepped' && steps.length > 1 && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-xl shadow-sm">
                  {activeStep.icon}
                </span>
                <div>
                  <h2 className="text-base font-bold text-ink">
                    Step {currentStepIndex + 1}: {activeStep.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted">{activeStep.description}</p>
                </div>
              </div>
            )}

            {/* Questions Container */}
            <div className="space-y-6">
              {/* Reporting Date (always pinned at the start of Step 1 or Full View) */}
              {(viewMode === 'full' || isFirstStep) && (
                <div className="rounded-2xl border border-beige-200/80 bg-paper/60 p-4 sm:p-5">
                  <Field label="Reporting date" htmlFor="reporting-date" required error={errors['reportingDate']}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        id="reporting-date"
                        type="date"
                        className="input-base"
                        value={reportingDate}
                        max={kolkataToday()}
                        onChange={(e) => {
                          setReportingDate(e.target.value);
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next['reportingDate'];
                            return next;
                          });
                        }}
                      />
                      {reportingDate !== kolkataToday() && (
                        <button
                          type="button"
                          onClick={() => setReportingDate(kolkataToday())}
                          className="shrink-0 rounded-xl border border-brand-300 bg-brand-50 px-3 py-2.5 text-xs font-bold text-brand-600 transition hover:bg-brand-100"
                        >
                          Reset to Today
                        </button>
                      )}
                    </div>
                  </Field>
                </div>
              )}

              {/* Render either current step's questions or all questions */}
              {questions
                .filter((q) => viewMode === 'full' || activeStep.questionKeys.includes(q.field_key))
                .map((q) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-beige-200/70 bg-white p-4 transition-all hover:border-beige-300 sm:p-5"
                  >
                    <DynamicField
                      question={q}
                      value={answers[q.field_key]}
                      error={errors[q.field_key]}
                      onChange={onChange}
                    />
                  </div>
                ))}
            </div>

            {/* Error & Duplicate Alerts */}
            {submitError && (
              <Alert tone="error" className="mt-6">
                {submitError}
                {duplicate && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      type="button"
                      onClick={() => navigate(`/reports/${duplicate.reportId}`)}
                    >
                      View existing report
                    </Button>
                    <Button
                      variant="dark"
                      type="button"
                      loading={submitting}
                      onClick={() => void submit(true)}
                    >
                      Submit as revision
                    </Button>
                  </div>
                )}
              </Alert>
            )}

            {success && (
              <Alert tone="success" className="mt-6">
                {success}
              </Alert>
            )}

            {/* ── Action Navigation Bar (with Full Long Next Button) ── */}
            <div className="mt-8 border-t border-beige-200/80 pt-6">
              {viewMode === 'stepped' && !isLastStep ? (
                /* STEPPED MODE: Prominent Full Next Button */
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="group relative flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-brand-500 via-brand-600 to-brand-500 bg-size-200 py-4 px-6 text-base font-extrabold text-white shadow-lg shadow-brand-500/25 transition-all duration-300 hover:shadow-xl hover:shadow-brand-500/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
                  >
                    <span>Continue to {steps[currentStepIndex + 1]?.shortTitle || 'Next Step'}</span>
                    <span
                      aria-hidden
                      className="text-lg transition-transform duration-200 group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </button>

                  <div className="flex items-center justify-between px-1 text-sm">
                    {!isFirstStep ? (
                      <button
                        type="button"
                        onClick={handlePrevStep}
                        className="font-semibold text-ink-muted hover:text-ink"
                      >
                        ← Back to {steps[currentStepIndex - 1]?.shortTitle}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => navigate(`/teams/${teamId}/choose`)}
                        className="font-semibold text-ink-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    )}

                    <span className="text-xs text-ink-muted">
                      Step {currentStepIndex + 1} of {steps.length}
                    </span>
                  </div>
                </div>
              ) : (
                /* FINAL STEP OR FULL VIEW: Full Long Submit Button */
                <div className="space-y-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="group relative flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-brand-500 via-[#FF6000] to-brand-600 py-4 px-6 text-base font-extrabold text-white shadow-xl shadow-brand-500/30 transition-all duration-300 hover:shadow-2xl hover:shadow-brand-500/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] disabled:opacity-60"
                  >
                    {submitting ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="h-5 w-5 animate-spin text-white"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8v8H4z"
                          />
                        </svg>
                        <span>Submitting Report…</span>
                      </span>
                    ) : (
                      <>
                        <span>Submit Report</span>
                        <span aria-hidden className="text-lg transition-transform group-hover:scale-110">
                          🚀
                        </span>
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-between px-1 text-sm">
                    {steps.length > 1 && viewMode === 'stepped' && !isFirstStep && (
                      <button
                        type="button"
                        onClick={handlePrevStep}
                        className="font-semibold text-ink-muted hover:text-ink"
                      >
                        ← Back to {steps[currentStepIndex - 1]?.shortTitle}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate(`/teams/${teamId}/choose`)}
                      className="ml-auto font-semibold text-ink-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
      ) : null}
    </PageShell>
  );
}
