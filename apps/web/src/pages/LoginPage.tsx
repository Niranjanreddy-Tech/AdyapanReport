import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../features/authentication/AuthContext.js';
import { Field } from '../components/Field.js';
import { Button } from '../components/Button.js';
import { Alert } from '../components/Alert.js';
import { Logo } from '../components/Logo.js';
import { ApiRequestError } from '../lib/api.js';

export function LoginPage() {
  const { signInWithPasscode } = useAuth();
  const navigate = useNavigate();
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [ownerMode, setOwnerMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!passcode.trim()) {
      setError('Please enter your passcode.');
      return;
    }
    setLoading(true);
    try {
      await signInWithPasscode(passcode.trim());
      navigate('/teams', { replace: true });
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        setError('Invalid passcode. Please check and try again.');
      } else if (err instanceof ApiRequestError && err.code === 'network_error') {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-paper">
      {/* ── Background image ── */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/log.webp')" }}
        aria-hidden="true"
      />
      {/* Soft overlay so text and login card stay legible */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-paper/70 backdrop-blur-[1px]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4">
        {/* top bar */}
        <div className="flex items-center justify-between py-5">
          <Link to="/" aria-label="Adyapan home">
            <Logo size="sm" />
          </Link>
          <Link to="/" className="text-sm font-semibold text-ink-soft hover:text-ink">
            ← Home
          </Link>
        </div>

        <div className="grid flex-1 items-center gap-10 py-6 lg:grid-cols-2">
          {/* Brand / illustration panel */}
          <div className="hidden lg:block">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700 backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
              Adyapan Daily Reports
            </span>
            <h2 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight text-ink">
              Back at it.
              <span className="block bg-gradient-to-r from-brand-500 to-brand-700 bg-clip-text text-transparent">
                Keep the streak alive.
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-ink-soft">
              Your passcode drops you straight into your team&apos;s forms. Owners get the live
              scoreboard. Two minutes, done. 🔥
            </p>
            <div className="relative mt-8 max-w-md">
              <div className="absolute inset-0 -z-10 translate-y-5 scale-95 rounded-[2rem] bg-gradient-to-br from-brand-400/30 to-brand-600/20 blur-2xl" />
              <div className="overflow-hidden rounded-2xl border border-beige-200 bg-white/90 p-2 shadow-xl backdrop-blur">
                <img
                  src="/log.webp"
                  alt="Daily report mockups"
                  className="w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>

          {/* Login card */}
          <div className="mx-auto w-full max-w-md">
            <div className="rounded-3xl border border-beige-200 bg-white/85 px-6 py-8 shadow-card backdrop-blur-xl sm:px-8 sm:py-10">
              <div className="mb-6 flex lg:hidden">
                <Logo size="md" />
              </div>
              <p className="step-label">Secure access</p>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
                {ownerMode ? 'Owner access' : 'Sign in'}
              </h1>
              <p className="mt-2 text-sm text-ink-muted">
                {ownerMode
                  ? 'Enter your owner passcode to open the dashboard.'
                  : 'Enter your team passcode to continue to reporting.'}
              </p>

              <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
                <Field label={ownerMode ? 'Owner passcode' : 'Team passcode'} htmlFor="passcode" required>
                  <div className="relative">
                    <input
                      id="passcode"
                      type={showPasscode ? 'text' : 'password'}
                      autoComplete="off"
                      autoFocus
                      className="input-base pr-12"
                      placeholder="Enter passcode"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((v) => !v)}
                      aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                      aria-pressed={showPasscode}
                      className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-ink-muted transition hover:bg-beige-200 hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-500"
                    >
                      {showPasscode ? (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                          <path d="M3 3l18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          <path d="M10.6 10.6a2 2 0 002.8 2.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          <path d="M9.4 5.2A9.3 9.3 0 0112 5c5 0 9 4.5 10 7a13 13 0 01-2.2 3.1M6.2 6.7C3.9 8.1 2.5 10.2 2 12c1 2.5 5 7 10 7a9.3 9.3 0 004.1-.9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="2" />
                        </svg>
                      )}
                    </button>
                  </div>
                </Field>

                {error && <Alert tone="error">{error}</Alert>}

                <Button type="submit" variant="dark" loading={loading} className="w-full">
                  Continue
                </Button>
              </form>

              <button
                type="button"
                onClick={() => {
                  setOwnerMode((v) => !v);
                  setError(null);
                }}
                className="mt-5 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                {ownerMode ? '← Back to team access' : 'Owner access →'}
              </button>

              <p className="mt-6 border-t border-beige-200 pt-4 text-center text-xs text-ink-muted">
                SR's Adyapan Edutech Pvt. Ltd
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
