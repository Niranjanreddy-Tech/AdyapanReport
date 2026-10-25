/**
 * Session state.
 *
 * Dual approach for cross-origin deployments:
 * 1. HttpOnly cookie (SameSite=None;Secure) — set by the backend, sent automatically
 * 2. x-team-session header fallback — stored in sessionStorage for cross-origin cases
 *    where cookies may be blocked (third-party cookie restrictions)
 */
const KEY = 'adyapan.session.meta';
const TOKEN_KEY = 'adyapan.session.token';

export interface StoredSession {
  isOwner: boolean;
  createdAt: number;
}

export function saveSession(s: StoredSession, token?: string): void {
  sessionStorage.setItem(KEY, JSON.stringify(s));
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
}

export function loadSession(): StoredSession | null {
  const raw = sessionStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSession;
  } catch {
    return null;
  }
}

export function loadToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function clearSession(): void {
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem(TOKEN_KEY);
}
