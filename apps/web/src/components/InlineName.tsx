import { useEffect, useRef, useState } from 'react';

interface Props {
  name: string;
  /** Called with the new name after user saves. */
  onSave: (name: string) => Promise<void>;
  /** Tailwind classes for the name text */
  textClass?: string;
  /** Light mode — white text, white input */
  light?: boolean;
}

/**
 * Displays a name with a pencil icon. Clicking either opens an inline input.
 * Press Enter or click ✓ to save; press Escape or click ✕ to cancel.
 */
export function InlineName({ name, onSave, textClass = '', light = false }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync if prop changes externally
  useEffect(() => { setDraft(name); }, [name]);

  function startEdit() {
    setDraft(name);
    setError('');
    setEditing(true);
  }

  function cancel() {
    setEditing(false);
    setDraft(name);
    setError('');
  }

  async function save() {
    const trimmed = draft.trim();
    if (!trimmed) { setError('Name cannot be empty.'); return; }
    if (trimmed === name) { setEditing(false); return; }
    setSaving(true);
    try {
      await onSave(trimmed);
      setEditing(false);
    } catch {
      setError('Could not save. Try again.');
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const inputBg = light
    ? 'bg-white/10 border-white/30 text-white placeholder:text-white/40 focus:border-brand-400 focus:ring-brand-400/30'
    : 'bg-white border-beige-300 text-ink focus:border-brand-500 focus:ring-brand-500/30';

  if (editing) {
    return (
      <span className="inline-flex flex-col gap-1">
        <span className="inline-flex items-center gap-2">
          <input
            ref={inputRef}
            value={draft}
            maxLength={80}
            onChange={(e) => { setDraft(e.target.value); setError(''); }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void save();
              if (e.key === 'Escape') cancel();
            }}
            className={`rounded-lg border px-3 py-1.5 text-xl font-extrabold outline-none ring-2 transition ${inputBg} ${textClass}`}
            style={{ minWidth: 140, maxWidth: 280 }}
            aria-label="Edit your name"
          />
          {/* Save */}
          <button
            onClick={() => void save()}
            disabled={saving}
            aria-label="Save name"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-green-500 text-white transition hover:bg-green-600 disabled:opacity-60"
          >
            {saving ? (
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M20 6L9 17l-5-5" />
              </svg>
            )}
          </button>
          {/* Cancel */}
          <button
            onClick={cancel}
            aria-label="Cancel edit"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/20 text-current transition hover:bg-white/30"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </span>
        {error && <span className="ml-1 text-xs font-semibold text-red-400">{error}</span>}
      </span>
    );
  }

  return (
    <span className="group inline-flex items-baseline gap-2">
      <span className={textClass}>{name}</span>
      <button
        onClick={startEdit}
        aria-label="Edit your name"
        title="Click to edit your name"
        className={`translate-y-0.5 rounded-md p-1 opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100 ${
          light ? 'text-white/60 hover:bg-white/15 hover:text-white' : 'text-ink-muted hover:bg-beige-200 hover:text-ink'
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </svg>
      </button>
    </span>
  );
}
