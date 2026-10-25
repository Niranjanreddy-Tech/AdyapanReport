import { describe, it, expect, beforeEach } from 'vitest';
import { saveSession, loadSession, clearSession } from './session.js';

describe('session storage', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it('saves and loads a session', () => {
    saveSession({ isOwner: false, createdAt: Date.now() });
    const loaded = loadSession();
    expect(loaded).not.toBeNull();
    expect(loaded?.isOwner).toBe(false);
  });

  it('returns null when nothing stored', () => {
    expect(loadSession()).toBeNull();
  });

  it('clears the session', () => {
    saveSession({ isOwner: true, createdAt: Date.now() });
    clearSession();
    expect(loadSession()).toBeNull();
  });

  it('returns null on corrupted storage', () => {
    sessionStorage.setItem('adyapan.session.meta', 'not-valid-json{{{');
    expect(loadSession()).toBeNull();
  });

  it('persists owner flag correctly', () => {
    saveSession({ isOwner: true, createdAt: Date.now() });
    const loaded = loadSession();
    expect(loaded?.isOwner).toBe(true);
  });

  it('overwrites existing session on re-save', () => {
    saveSession({ isOwner: false, createdAt: 1000 });
    saveSession({ isOwner: true, createdAt: 2000 });
    const loaded = loadSession();
    expect(loaded?.isOwner).toBe(true);
    expect(loaded?.createdAt).toBe(2000);
  });
});
