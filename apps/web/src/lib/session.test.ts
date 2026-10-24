import { describe, it, expect, beforeEach } from 'vitest';
import { saveSession, loadSession, clearSession } from './session.js';

describe('session storage', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('saves and loads a session', () => {
    saveSession({ token: 'abc123', isOwner: false });
    const loaded = loadSession();
    expect(loaded).toEqual({ token: 'abc123', isOwner: false });
  });

  it('returns null when nothing stored', () => {
    expect(loadSession()).toBeNull();
  });

  it('clears the session', () => {
    saveSession({ token: 'xyz', isOwner: true });
    clearSession();
    expect(loadSession()).toBeNull();
  });

  it('returns null on corrupted storage', () => {
    sessionStorage.setItem('adyapan.session', 'not-valid-json{{{');
    expect(loadSession()).toBeNull();
  });

  it('persists owner flag correctly', () => {
    saveSession({ token: 'owner-token', isOwner: true });
    const loaded = loadSession();
    expect(loaded?.isOwner).toBe(true);
  });

  it('overwrites existing session on re-save', () => {
    saveSession({ token: 'first', isOwner: false });
    saveSession({ token: 'second', isOwner: true });
    const loaded = loadSession();
    expect(loaded?.token).toBe('second');
    expect(loaded?.isOwner).toBe(true);
  });
});
