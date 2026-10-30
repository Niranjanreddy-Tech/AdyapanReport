/**
 * AppNav — single shared sticky navbar used across every authed page.
 *
 * Desktop: logo + all nav links + bell + sign-out inline.
 * Mobile:  logo + bell + hamburger button → full-screen dropdown menu.
 *
 * Variants:
 *  - default  (light bg, dark text)   — used by PageShell / team pages
 *  - dark     (dark bg, white text)   — used by Dashboard / SelectTeamPage hero headers
 *    In dark variant the nav is overlaid ON TOP of the hero section so it
 *    blends with the #0F1117 background.
 */

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from './Logo.js';
import { NotificationBell } from './NotificationBell.js';
import { useAuth } from '../features/authentication/AuthContext.js';

interface Props {
  variant?: 'default' | 'dark';
}

interface NavLink {
  to: string;
  label: string;
  ownerOnly?: boolean;
}

const NAV_LINKS: NavLink[] = [
  { to: '/teams',      label: 'Teams' },
  { to: '/dashboard',  label: 'Dashboard', ownerOnly: true },
  { to: '/history',    label: 'History',   ownerOnly: true },
  { to: '/summaries',  label: 'Summaries', ownerOnly: true },
  { to: '/admin/templates', label: 'Forms', ownerOnly: true },
];

export function AppNav({ variant = 'default' }: Props) {
  const { me, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const handleSignOut = () => {
    signOut();
    navigate('/login', { replace: true });
  };

  // Close menu on route change
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Close menu on outside click
  useEffect(() => {
    if (!open) return;
    function handle(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  // Close menu on Escape
  useEffect(() => {
    if (!open) return;
    function handle(e: KeyboardEvent) { if (e.key === 'Escape') setOpen(false); }
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [open]);

  const isDark = variant === 'dark';
  const visibleLinks = NAV_LINKS.filter((l) => !l.ownerOnly || me?.isOwner);

  const isActive = (to: string) =>
    location.pathname === to || (to !== '/teams' && location.pathname.startsWith(to));

  /* ── styles ─────────────────────────────────────────────────────────── */
  const navBg      = isDark ? 'bg-[#0A0E1A]/85 border-white/[0.08]'  : 'bg-paper/90 border-beige-200';
  const textBase   = isDark ? 'text-white/70 hover:text-white hover:bg-white/[0.06]'   : 'text-ink-soft hover:text-ink';
  const activePill = isDark ? 'bg-white/[0.12] text-white font-bold border border-white/15 shadow-[0_0_12px_rgba(255,255,255,0.08)]' : 'bg-beige-200 text-ink font-semibold';
  const hamburgerColor = isDark ? 'text-white/80'              : 'text-ink-soft';
  const dropdownBg = isDark
    ? 'bg-[#0F172A] border-white/10 shadow-2xl'
    : 'bg-white border-beige-200 shadow-xl';
  const dropdownText = isDark ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-ink-soft hover:text-ink hover:bg-paper';
  const dropdownActive = isDark ? 'text-white bg-white/10 font-bold' : 'text-ink bg-beige-200 font-bold';
  const signOutColor = isDark ? 'text-white/40 hover:text-white' : 'text-ink-muted hover:text-ink';

  return (
    <nav
      className={`no-print sticky top-0 z-50 border-b backdrop-blur-xl transition-all ${navBg}`}
      aria-label="Main navigation"
      ref={menuRef}
    >
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-4">

        {/* ── Logo ─────────────────────────────────────────────────── */}
        <Link
          to={me?.isOwner ? '/dashboard' : '/teams'}
          aria-label="Adyapan home"
          className="shrink-0"
        >
          <Logo size="sm" light={isDark} />
        </Link>

        {/* ── Desktop nav links ─────────────────────────────────── */}
        {visibleLinks.length > 1 && (
          <div className="hidden items-center gap-1 md:flex">
            {visibleLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`rounded-xl px-3 py-1.5 text-sm transition ${
                  isActive(l.to) ? activePill : textBase
                }`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        )}

        {/* ── Desktop right controls ────────────────────────────── */}
        <div className="hidden items-center gap-2 md:flex">
          {me?.isOwner && <NotificationBell />}
          <button
            onClick={handleSignOut}
            className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition ${signOutColor}`}
          >
            Sign out
          </button>
        </div>

        {/* ── Mobile: bell + hamburger (owner) or direct Sign out (member) ── */}
        <div className="flex items-center gap-1.5 md:hidden">
          {me?.isOwner ? (
            <>
              <NotificationBell />
              <button
                onClick={() => setOpen((v) => !v)}
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                className={`grid h-10 w-10 place-items-center rounded-xl transition hover:bg-white/10 ${hamburgerColor}`}
              >
                {open ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                    <path d="M3 6h18M3 12h18M3 18h18" />
                  </svg>
                )}
              </button>
            </>
          ) : (
            <button
              onClick={handleSignOut}
              className={`rounded-xl px-3 py-1 text-xs font-semibold border transition ${
                isDark
                  ? 'border-white/15 text-white/80 hover:bg-white/10 hover:text-white'
                  : 'border-beige-300 text-ink-soft hover:bg-beige-100 hover:text-ink'
              }`}
            >
              Sign out
            </button>
          )}
        </div>
      </div>

      {/* ── Mobile dropdown ────────────────────────────────────────── */}
      {open && (
        <div
          className={`absolute left-0 right-0 top-14 z-40 border-t shadow-xl md:hidden ${dropdownBg}`}
          role="menu"
        >
          <div className="mx-auto max-w-7xl px-4 py-3">
            {/* user info row */}
            {me && (
              <div className={`mb-3 flex items-center gap-3 rounded-xl px-3 py-2 ${isDark ? 'bg-white/5' : 'bg-beige-200/50'}`}>
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-500 text-sm font-bold text-white">
                  {(me.fullName ?? me.role ?? '?').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className={`truncate text-sm font-semibold ${isDark ? 'text-white' : 'text-ink'}`}>
                    {me.fullName ?? me.role}
                  </p>
                  <p className={`text-xs capitalize ${isDark ? 'text-white/40' : 'text-ink-muted'}`}>
                    {me.role}
                  </p>
                </div>
              </div>
            )}

            {/* nav links */}
            <nav className="space-y-1" aria-label="Mobile navigation">
              {visibleLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  role="menuitem"
                  className={`flex items-center rounded-xl px-3 py-3 text-sm transition ${
                    isActive(l.to) ? dropdownActive : dropdownText
                  }`}
                >
                  <NavIcon label={l.label} isDark={isDark} />
                  <span className="ml-3">{l.label}</span>
                  {isActive(l.to) && (
                    <span className="ml-auto h-2 w-2 rounded-full bg-brand-500" aria-hidden />
                  )}
                </Link>
              ))}
            </nav>

            {/* sign out */}
            <div className={`mt-3 border-t pt-3 ${isDark ? 'border-white/10' : 'border-beige-200'}`}>
              <button
                onClick={() => { handleSignOut(); setOpen(false); }}
                role="menuitem"
                className={`flex w-full items-center rounded-xl px-3 py-3 text-sm transition ${dropdownText}`}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span className="ml-3">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

/* ── Icon per nav item ───────────────────────────────────────────────────── */
function NavIcon({ label, isDark }: { label: string; isDark: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${isDark ? 'text-white/50' : 'text-ink-muted'}`;
  if (label === 'Teams') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
  if (label === 'Dashboard') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" />
    </svg>
  );
  if (label === 'History') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  );
  if (label === 'Summaries') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
  if (label === 'Forms') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /><polyline points="10 9 9 9 8 9" />
    </svg>
  );
  return <span className={`${cls} w-4`} />;
}
