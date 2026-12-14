import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiRequestError } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Spinner } from '../components/Spinner.js';
import { Alert } from '../components/Alert.js';
import { Button } from '../components/Button.js';
import type { QuestionType, ReportQuestion, ReportTemplate, Team } from '../types/index.js';

type DraftQuestion = Omit<ReportQuestion, 'id' | 'template_id'> & { id?: string };

function defaultFirstQuestion(): DraftQuestion {
  return {
    field_key: 'your_name',
    label: 'Your name',
    question_type: 'short_text',
    validation_config: {},
    options: [],
    is_required: true,
    display_order: 0,
    is_active: true,
  };
}

const QUESTION_TYPES: { v: QuestionType; l: string }[] = [
  { v: 'short_text', l: 'Short text' }, { v: 'long_text', l: 'Long text' },
  { v: 'integer', l: 'Integer' }, { v: 'decimal', l: 'Decimal' },
  { v: 'currency', l: 'Currency (INR)' }, { v: 'date', l: 'Date' },
  { v: 'dropdown', l: 'Dropdown' }, { v: 'yes_no', l: 'Yes / No' },
  { v: 'multi_select', l: 'Multi-select' },
];

// ─── Passcode row type ───────────────────────────────────────────────────────
interface PasscodeRow {
  team_id: string | null;
  team_name: string | null;
  team_slug: string | null;
  label: string | null;
  grants_role: string;
  is_active: boolean;
  created_at: string | null;
  hasPasscode: boolean;
}

// ─── Eye toggle input ────────────────────────────────────────────────────────
function PasscodeInput({
  value, onChange, placeholder,
}: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        className="input-base py-2.5 pr-10 text-sm"
        value={value}
        placeholder={placeholder ?? 'Set passcode…'}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="new-password"
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide' : 'Show'}
        className="absolute right-2 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-lg text-ink-muted hover:bg-beige-200"
      >
        {show ? (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.4 5.2A9.3 9.3 0 0112 5c5 0 9 4.5 10 7a13 13 0 01-2.2 3.1M6.2 6.7C3.9 8.1 2.5 10.2 2 12c1 2.5 5 7 10 7a9.3 9.3 0 004.1-.9" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" /><circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export function TemplatesPage() {
  const [tab, setTab] = useState<'forms' | 'passcodes'>('forms');

  // ── Forms tab state
  const [teams, setTeams] = useState<Team[]>([]);
  const [teamId, setTeamId] = useState('');
  const [reportType, setReportType] = useState<'morning' | 'eod'>('morning');
  const [template, setTemplate] = useState<ReportTemplate | null>(null);
  const [questions, setQuestions] = useState<DraftQuestion[]>([]);
  const [title, setTitle] = useState('');
  const [loadingForm, setLoadingForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // ── Create team state
  const [showNewTeam, setShowNewTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamPasscode, setNewTeamPasscode] = useState('');
  const [creatingTeam, setCreatingTeam] = useState(false);

  // ── Rename / Delete team state
  const [renamingTeam, setRenamingTeam] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [savingRename, setSavingRename] = useState(false);
  const [confirmDeleteTeam, setConfirmDeleteTeam] = useState<Team | null>(null);
  const [permanentDelete, setPermanentDelete] = useState(false);
  const [deletingTeam, setDeletingTeam] = useState(false);

  // ── Passcodes tab state
  const [passcodes, setPasscodes] = useState<PasscodeRow[]>([]);
  const [loadingPasscodes, setLoadingPasscodes] = useState(false);
  // per-team edit state: teamId → {draft, saving, msg}
  const [pcDrafts, setPcDrafts] = useState<Record<string, string>>({});
  const [pcSaving, setPcSaving] = useState<Record<string, boolean>>({});
  const [pcMsg, setPcMsg] = useState<Record<string, string>>({});

  function slugify(name: string) {
    return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  // Load teams
  const loadTeams = useCallback((selectId?: string) => {
    return api.teams().then((r) => {
      setTeams(r.teams);
      if (selectId !== undefined) {
        setTeamId(selectId);
      } else {
        setTeamId((prev) => {
          if (prev && r.teams.some((t) => t.id === prev)) return prev;
          return r.teams[0]?.id ?? '';
        });
      }
    });
  }, []);

  useEffect(() => { void loadTeams(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load passcodes when tab switches
  const loadPasscodes = useCallback(async () => {
    setLoadingPasscodes(true);
    try {
      const r = await api.getTeamPasscodes();
      setPasscodes(r.passcodes);
    } catch { /* silent */ }
    finally { setLoadingPasscodes(false); }
  }, []);

  useEffect(() => {
    if (tab === 'passcodes') void loadPasscodes();
  }, [tab, loadPasscodes]);

  // Load form template when team/reportType changes
  useEffect(() => {
    if (!teamId) return;
    setLoadingForm(true);
    setMessage(null);
    api.teamTemplates(teamId)
      .then((r) => {
        const match = r.templates.find((t) => t.report_type === reportType) ?? null;
        setTemplate(match);
        setTitle(match?.title ?? (reportType === 'morning' ? 'Login (Morning) Report' : 'Logout (EOD) Report'));
        const existing = (match?.questions ?? []).map((q) => ({ ...q })).sort((a, b) => a.display_order - b.display_order);
        setQuestions(existing.length > 0 ? existing : [defaultFirstQuestion()]);
      })
      .catch(() => setMessage({ tone: 'error', text: 'Could not load template.' }))
      .finally(() => setLoadingForm(false));
  }, [teamId, reportType]);

  const canSave = useMemo(() => Boolean(teamId) && questions.length > 0 && questions.every((q) => q.field_key && q.label), [teamId, questions]);
  const selectedTeam = useMemo(() => teams.find((t) => t.id === teamId) ?? null, [teams, teamId]);

  // ── Create team (with optional passcode)
  async function createTeam() {
    const name = newTeamName.trim();
    if (!name) return;
    const slug = slugify(name);
    if (!slug) { setMessage({ tone: 'error', text: 'Please enter a valid team name.' }); return; }
    const trimmedPc = newTeamPasscode.trim();
    if (trimmedPc.length > 0 && trimmedPc.length < 4) {
      setMessage({ tone: 'error', text: 'Passcode must be at least 4 characters (or leave blank to set later).' });
      return;
    }
    setCreatingTeam(true); setMessage(null);
    try {
      const { team } = await api.createTeam({ name, slug });
      // Immediately set passcode if provided
      if (trimmedPc.length >= 4) {
        await api.setTeamPasscode(team.id, trimmedPc);
      }
      await loadTeams(team.id);
      if (tab === 'passcodes') void loadPasscodes();
      setNewTeamName(''); setNewTeamPasscode(''); setShowNewTeam(false); setReportType('morning');
      const pc = trimmedPc.length >= 4;
      setMessage({
        tone: 'success',
        text: `Team "${team.name}" created${pc ? ' with passcode' : ' (no passcode yet — set one in Passcodes tab)'}. Build its forms below.`,
      });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof ApiRequestError ? err.message : 'Could not create the team.' });
    } finally { setCreatingTeam(false); }
  }

  // ── Rename team
  async function handleRenameTeam() {
    if (!selectedTeam) return;
    const trimmed = renameDraft.trim();
    if (!trimmed) return;
    setSavingRename(true);
    setMessage(null);
    try {
      const { team } = await api.updateTeam(selectedTeam.id, { name: trimmed });
      await loadTeams(team.id);
      setRenamingTeam(false);
      setMessage({ tone: 'success', text: `Team renamed to "${team.name}".` });
      if (tab === 'passcodes') void loadPasscodes();
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof ApiRequestError ? err.message : 'Could not rename the team.' });
    } finally {
      setSavingRename(false);
    }
  }

  // ── Delete team
  async function handleDeleteTeam() {
    if (!confirmDeleteTeam) return;
    setDeletingTeam(true);
    setMessage(null);
    try {
      const res = await api.deleteTeam(confirmDeleteTeam.id, permanentDelete);
      const remaining = teams.filter((t) => t.id !== confirmDeleteTeam.id);
      setTeams(remaining);
      if (teamId === confirmDeleteTeam.id) {
        setTeamId(remaining[0]?.id ?? '');
      }
      setConfirmDeleteTeam(null);
      setPermanentDelete(false);
      setRenamingTeam(false);
      setMessage({ tone: 'success', text: res.message });
      if (tab === 'passcodes') void loadPasscodes();
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof ApiRequestError ? err.message : 'Could not delete the team.' });
      setConfirmDeleteTeam(null);
    } finally {
      setDeletingTeam(false);
    }
  }

  // ── Set / reset a single team passcode
  async function savePasscode(row: PasscodeRow) {
    const key = row.team_id ?? 'owner';
    const draft = pcDrafts[key] ?? '';
    if (draft.trim().length < 4) {
      setPcMsg((p) => ({ ...p, [key]: 'Passcode must be at least 4 characters.' }));
      return;
    }
    setPcSaving((p) => ({ ...p, [key]: true }));
    setPcMsg((p) => ({ ...p, [key]: '' }));
    try {
      await api.setTeamPasscode(key, draft.trim(), row.label ?? undefined);
      setPcDrafts((p) => ({ ...p, [key]: '' }));
      setPcMsg((p) => ({ ...p, [key]: '✅ Passcode updated!' }));
      void loadPasscodes();
    } catch (err) {
      setPcMsg((p) => ({ ...p, [key]: err instanceof ApiRequestError ? err.message : 'Failed to save.' }));
    } finally { setPcSaving((p) => ({ ...p, [key]: false })); }
  }

  // ── Revoke a team passcode
  async function revokePasscode(row: PasscodeRow) {
    if (!row.team_id) return;
    const key = row.team_id;
    setPcSaving((p) => ({ ...p, [key]: true }));
    setPcMsg((p) => ({ ...p, [key]: '' }));
    try {
      await api.revokeTeamPasscode(key);
      setPcMsg((p) => ({ ...p, [key]: 'Passcode revoked — team login disabled.' }));
      void loadPasscodes();
    } catch (err) {
      setPcMsg((p) => ({ ...p, [key]: err instanceof ApiRequestError ? err.message : 'Failed to revoke.' }));
    } finally {
      setPcSaving((p) => ({ ...p, [key]: false }));
    }
  }

  // ── Form question helpers
  function updateQuestion(index: number, patch: Partial<DraftQuestion>) {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  }
  function move(index: number, dir: -1 | 1) {
    setQuestions((prev) => {
      const next = [...prev];
      const t = index + dir;
      if (t < 0 || t >= next.length) return prev;
      [next[index], next[t]] = [next[t], next[index]];
      return next.map((q, i) => ({ ...q, display_order: i }));
    });
  }
  function addQuestion() {
    setQuestions((prev) => [...prev, { field_key: `field_${prev.length + 1}`, label: 'New question', question_type: 'short_text', validation_config: {}, options: [], is_required: false, display_order: prev.length, is_active: true }]);
  }
  function removeQuestion(index: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== index).map((q, i) => ({ ...q, display_order: i })));
  }

  async function saveForm() {
    setSaving(true); setMessage(null);
    const payloadQuestions = questions.map((q, i) => ({
      field_key: q.field_key, label: q.label, question_type: q.question_type,
      validation_config: q.validation_config ?? {}, options: q.options ?? [],
      is_required: q.is_required, display_order: i, is_active: q.is_active,
    }));
    try {
      if (template) {
        const r = await api.updateTemplate(template.id, { title, questions: payloadQuestions });
        setTemplate(r.template);
      } else {
        const r = await api.createTemplate({ teamId, reportType, title, questions: payloadQuestions });
        setTemplate(r.template);
      }
      setMessage({ tone: 'success', text: 'Form saved. Changes are live immediately.' });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof ApiRequestError ? err.message : 'Could not save the form.' });
    } finally { setSaving(false); }
  }

  return (
    <PageShell maxWidth="max-w-4xl">
      <Link to="/dashboard" className="text-sm font-semibold text-brand-600 hover:text-brand-700">← Back to dashboard</Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">Manage forms & passcodes</h1>
          <p className="mt-1 text-ink-muted">Build team forms and control who can access each team.</p>
        </div>
        <Button variant="dark" onClick={() => { setShowNewTeam((v) => !v); setMessage(null); }}>
          {showNewTeam ? 'Close' : '+ New team'}
        </Button>
      </div>

      {/* ── Create team panel ──────────────────────────────────────────── */}
      {showNewTeam && (
        <div className="mt-4 rounded-2xl border border-brand-200 bg-brand-50/60 p-5">
          <h2 className="text-sm font-bold text-ink">Create a new team</h2>
          <p className="mt-0.5 text-xs text-ink-muted">Set a passcode now so the team can log in immediately.</p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-ink-muted">Team name *</span>
              <input
                className="input-base py-2.5"
                placeholder="e.g. TEAM Rohan or Finance Team"
                value={newTeamName}
                onChange={(e) => setNewTeamName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void createTeam(); }}
              />
              {newTeamName.trim() && (
                <span className="mt-1 block text-xs text-ink-muted">slug: <code>{slugify(newTeamName) || '—'}</code></span>
              )}
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-ink-muted">Team passcode (min 4 chars)</span>
              <PasscodeInput
                value={newTeamPasscode}
                onChange={setNewTeamPasscode}
                placeholder="e.g. harry-2026"
              />
              <span className="mt-1 block text-xs text-ink-muted">Leave blank to set later in Passcodes tab.</span>
            </label>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <Button variant="primary" loading={creatingTeam} disabled={!newTeamName.trim()} onClick={() => void createTeam()}>
              Create team
            </Button>
            <span className="text-xs text-ink-muted">
              {newTeamPasscode.trim().length > 0 && newTeamPasscode.trim().length < 4 && '⚠️ Passcode too short'}
            </span>
          </div>
        </div>
      )}

      {message && <Alert tone={message.tone} className="mt-4">{message.text}</Alert>}

      {/* ── Tab switcher ───────────────────────────────────────────────── */}
      <div className="mt-6 flex rounded-xl border border-beige-300 bg-white p-1 w-fit">
        {(['forms', 'passcodes'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-5 py-2 text-sm font-semibold capitalize transition ${tab === t ? 'bg-ink text-white' : 'text-ink-soft hover:bg-paper'}`}>
            {t === 'forms' ? '📋 Form questions' : '🔑 Passcodes'}
          </button>
        ))}
      </div>

      {/* ── FORMS TAB ─────────────────────────────────────────────────── */}
      {tab === 'forms' && (
        <>
          {teams.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-beige-200 bg-white p-8 text-center">
              <p className="text-base font-bold text-ink">No active teams yet</p>
              <p className="mt-1 text-sm text-ink-muted">Click &ldquo;+ New team&rdquo; above to create your first team.</p>
            </div>
          ) : (
            <>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <select
                  aria-label="Select team"
                  value={teamId}
                  onChange={(e) => { setTeamId(e.target.value); setRenamingTeam(false); }}
                  className="input-base max-w-xs py-2.5"
                >
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <div className="flex rounded-xl border border-beige-300 bg-white p-1">
                  {(['morning', 'eod'] as const).map((rt) => (
                    <button key={rt} onClick={() => setReportType(rt)}
                      className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${reportType === rt ? 'bg-brand-500 text-white' : 'text-ink-soft'}`}>
                      {rt === 'morning' ? 'Morning' : 'EOD'}
                    </button>
                  ))}
                </div>
                {selectedTeam && (
                  <div className="flex items-center gap-2 sm:ml-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingTeam((v) => !v);
                        setRenameDraft(selectedTeam.name);
                        setMessage(null);
                      }}
                      className="rounded-xl border border-beige-300 bg-white px-3 py-2 text-xs font-semibold text-ink hover:bg-paper transition"
                    >
                      {renamingTeam ? 'Cancel rename' : '✏️ Rename'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteTeam(selectedTeam);
                        setPermanentDelete(false);
                        setMessage(null);
                      }}
                      className="rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition"
                    >
                      🗑️ Delete team
                    </button>
                  </div>
                )}
              </div>

              {/* Inline rename bar */}
              {renamingTeam && selectedTeam && (
                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-beige-300 bg-white p-3">
                  <input
                    aria-label="New team name"
                    className="input-base flex-1 min-w-[200px] py-2 text-sm"
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') void handleRenameTeam(); }}
                    placeholder="Enter new team name"
                  />
                  <Button
                    variant="primary"
                    className="py-2 px-4 text-xs"
                    loading={savingRename}
                    disabled={!renameDraft.trim() || renameDraft.trim() === selectedTeam.name}
                    onClick={() => void handleRenameTeam()}
                  >
                    Save name
                  </Button>
                </div>
              )}

              {/* Saved / Unsaved template indicator */}
              {!loadingForm && (
                <div className="mt-3 flex items-center gap-2">
                  {template ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-0.5 text-xs font-semibold text-emerald-800">
                      ✓ Form active · v{template.version}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-800">
                      ⚠️ Not saved yet — click &ldquo;Save form&rdquo; to publish for members
                    </span>
                  )}
                </div>
              )}

              {loadingForm ? <Spinner /> : (
                <div className="mt-5 space-y-4">
                  <label className="block">
                    <span className="label-base">Form title</span>
                    <input className="input-base" value={title} onChange={(e) => setTitle(e.target.value)} />
                  </label>
                  {questions.map((q, i) => (
                    <div key={q.id ?? i} className={`card p-4 ${!q.is_active ? 'opacity-60' : ''}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1 block text-xs font-semibold text-ink-muted">Field key</span>
                            <input className="input-base py-2 text-sm" value={q.field_key} onChange={(e) => updateQuestion(i, { field_key: e.target.value.replace(/[^a-z0-9_]/g, '_') })} />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-xs font-semibold text-ink-muted">Label</span>
                            <input className="input-base py-2 text-sm" value={q.label} onChange={(e) => updateQuestion(i, { label: e.target.value })} />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-xs font-semibold text-ink-muted">Type</span>
                            <select className="input-base py-2 text-sm" value={q.question_type} onChange={(e) => updateQuestion(i, { question_type: e.target.value as QuestionType })}>
                              {QUESTION_TYPES.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
                            </select>
                          </label>
                          {(q.question_type === 'dropdown' || q.question_type === 'multi_select') && (
                            <label className="block">
                              <span className="mb-1 block text-xs font-semibold text-ink-muted">Options (comma separated)</span>
                              <input className="input-base py-2 text-sm" value={(q.options ?? []).join(', ')} onChange={(e) => updateQuestion(i, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
                            </label>
                          )}
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <button aria-label="Move up" onClick={() => move(i, -1)} className="rounded-md px-2 py-1 text-ink-muted hover:bg-beige-200">↑</button>
                          <button aria-label="Move down" onClick={() => move(i, 1)} className="rounded-md px-2 py-1 text-ink-muted hover:bg-beige-200">↓</button>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={q.is_required} onChange={(e) => updateQuestion(i, { is_required: e.target.checked })} />Required</label>
                        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={q.is_active} onChange={(e) => updateQuestion(i, { is_active: e.target.checked })} />Active</label>
                        <button onClick={() => removeQuestion(i)} className="ml-auto text-sm font-semibold text-red-600 hover:text-red-700">Remove</button>
                      </div>
                    </div>
                  ))}
                  <div className="flex flex-wrap justify-between gap-3">
                    <Button variant="outline" onClick={addQuestion}>+ Add question</Button>
                    <Button variant="primary" loading={saving} disabled={!canSave} onClick={() => void saveForm()}>Save form</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ── PASSCODES TAB ─────────────────────────────────────────────── */}
      {tab === 'passcodes' && (
        <div className="mt-5">
          <p className="text-sm text-ink-muted">
            Set, reset, or revoke the passcode for any team. Members use this to log in. Changes take effect immediately.
          </p>

          {loadingPasscodes ? <Spinner /> : (
            <div className="mt-4 space-y-3">
              {/* Owner passcode row */}
              <PasscodeManageRow
                label="Owner Access"
                teamId="owner"
                role="owner"
                hasPasscode={true}
                draft={pcDrafts['owner'] ?? ''}
                setDraft={(v) => setPcDrafts((p) => ({ ...p, owner: v }))}
                saving={pcSaving['owner'] ?? false}
                msg={pcMsg['owner'] ?? ''}
                onSave={() => void savePasscode({ team_id: null, team_name: 'Owner', team_slug: null, label: 'Owner Access', grants_role: 'owner', is_active: true, created_at: null, hasPasscode: true })}
              />

              <div className="my-2 border-t border-beige-200" />
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Team passcodes</p>

              {passcodes.filter((r) => r.grants_role !== 'owner').length === 0 ? (
                <p className="rounded-2xl border border-beige-200 bg-white px-4 py-6 text-center text-sm text-ink-muted">
                  No teams yet.
                </p>
              ) : (
                passcodes.filter((r) => r.grants_role !== 'owner').map((row) => {
                  const matchedTeam = teams.find((t) => t.id === row.team_id);
                  return (
                    <PasscodeManageRow
                      key={row.team_id ?? row.label ?? 'unknown'}
                      label={row.team_name ?? row.label ?? '—'}
                      teamId={row.team_id ?? ''}
                      role="member"
                      hasPasscode={row.hasPasscode}
                      draft={pcDrafts[row.team_id ?? ''] ?? ''}
                      setDraft={(v) => setPcDrafts((p) => ({ ...p, [row.team_id ?? '']: v }))}
                      saving={pcSaving[row.team_id ?? ''] ?? false}
                      msg={pcMsg[row.team_id ?? ''] ?? ''}
                      onSave={() => void savePasscode(row)}
                      onRevoke={row.hasPasscode && row.team_id ? () => void revokePasscode(row) : undefined}
                      onDeleteTeam={matchedTeam ? () => { setConfirmDeleteTeam(matchedTeam); setPermanentDelete(false); setMessage(null); } : undefined}
                    />
                  );
                })
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Delete team confirmation modal ────────────────────────────── */}
      {confirmDeleteTeam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-team-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-beige-200 bg-white p-6 shadow-2xl">
            <h2 id="delete-team-title" className="text-lg font-extrabold text-ink">
              Delete &ldquo;{confirmDeleteTeam.name}&rdquo;?
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              Teams with no submitted reports are permanently deleted along with their forms and passcode.
              If reports exist, the team is archived and its passcode is disabled so past reports stay in History.
            </p>
            <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/60 p-3 text-xs text-red-900">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={permanentDelete}
                onChange={(e) => setPermanentDelete(e.target.checked)}
              />
              <span>
                <strong>Also permanently delete all submitted reports</strong> for this team (cannot be undone).
              </span>
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="outline"
                className="py-2 px-4 text-xs"
                disabled={deletingTeam}
                onClick={() => { setConfirmDeleteTeam(null); setPermanentDelete(false); }}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                className="py-2 px-4 text-xs"
                loading={deletingTeam}
                onClick={() => void handleDeleteTeam()}
              >
                Delete team
              </Button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
}

// ─── Passcode manage row ─────────────────────────────────────────────────────
function PasscodeManageRow({
  label, role, hasPasscode, draft, setDraft, saving, msg, onSave, onRevoke, onDeleteTeam,
}: {
  label: string; teamId: string; role: string; hasPasscode: boolean;
  draft: string; setDraft: (v: string) => void;
  saving: boolean; msg: string; onSave: () => void;
  onRevoke?: () => void;
  onDeleteTeam?: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`rounded-2xl border px-4 py-4 ${hasPasscode ? 'border-beige-200 bg-card' : 'border-amber-200 bg-amber-50/50'}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className={`shrink-0 grid h-8 w-8 place-items-center rounded-full text-sm ${hasPasscode ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
            {hasPasscode ? '🔑' : '⚠️'}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-ink">{label}</p>
            <p className="text-[11px] text-ink-muted capitalize">{role} · {hasPasscode ? 'Passcode set' : 'No passcode — team cannot log in'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-xl border border-beige-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-paper"
          >
            {expanded ? 'Cancel' : hasPasscode ? 'Reset passcode' : 'Set passcode'}
          </button>
          {onRevoke && (
            <button
              type="button"
              disabled={saving}
              onClick={onRevoke}
              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
            >
              Revoke
            </button>
          )}
          {onDeleteTeam && (
            <button
              type="button"
              disabled={saving}
              onClick={onDeleteTeam}
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <div className="mt-3 flex flex-wrap items-end gap-3 border-t border-beige-200 pt-3">
          <div className="flex-1 min-w-[200px]">
            <label className="mb-1 block text-xs font-semibold text-ink-muted">
              {hasPasscode ? 'New passcode' : 'Passcode'} (min 4 chars)
            </label>
            <PasscodeInput
              value={draft}
              onChange={setDraft}
              placeholder={`e.g. ${label.toLowerCase().replace(/\s+/g, '-')}-2026`}
            />
          </div>
          <Button
            variant="primary"
            loading={saving}
            disabled={draft.trim().length < 4}
            onClick={onSave}
          >
            Save passcode
          </Button>
        </div>
      )}

      {msg && (
        <p className={`mt-2 text-xs font-semibold ${msg.startsWith('✅') ? 'text-green-700' : 'text-red-600'}`}>
          {msg}
        </p>
      )}
    </div>
  );
}
