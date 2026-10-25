/**
 * Session state.
 *
 * The session TOKEN is now stored in an HttpOnly cookie set by the backend —
 * it is never accessible to JavaScript (XSS-safe). We only keep a lightweight
 * record in sessionStorage so the frontend knows the user is logged in and
 * what their role is, WITHOUT storing the actual token value.
 */
const KEY = 'adyapan.session.meta';

export interface StoredSession {
  /** true = session exists; the token itself lives in the HttpOnly cookie */
  isOwner: boolean;
  /** Timestamp of when the session was established */
  createdAt: number;
}

export function saveSession(s: StoredSession): void {
  sessionStorage.setItem(KEY, JSON.stringify(s));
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

export function clearSession(): void {
  sessionStorage.removeItem(KEY);
}
