import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../../lib/api.js';
import { clearSession, loadSession, saveSession, type StoredSession } from '../../lib/session.js';import type { Me } from '../../types/index.js';

interface AuthState {
  session: StoredSession | null;
  me: Me | null;
  loading: boolean;
  signInWithPasscode: (passcode: string) => Promise<void>;
  signOut: () => void;
  /** Updates the display name both on the server and in local state. */
  updateName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(loadSession());
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(loadSession()));

  const refreshMe = useCallback(async () => {
    try {
      const data = await api.me();
      setMe(data);
    } catch {
      clearSession();
      setSession(null);
      setMe(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void refreshMe();
    } else {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithPasscode = useCallback(
    async (passcode: string) => {
      const result = await api.exchangePasscode(passcode);
      // Token is in HttpOnly cookie AND stored in sessionStorage for fallback
      const stored: StoredSession = { isOwner: result.isOwner, createdAt: Date.now() };
      saveSession(stored, result.session);
      setSession(stored);
      setLoading(true);
      await refreshMe();
    },
    [refreshMe],
  );

  const signOut = useCallback(async () => {
    try { await api.signOut(); } catch { /* ignore */ }
    clearSession();
    setSession(null);
    setMe(null);
  }, []);

  const updateName = useCallback(async (name: string) => {
    const result = await api.updateProfile(name);
    setMe((prev) => (prev ? { ...prev, fullName: result.fullName } : prev));
  }, []);

  const value = useMemo(
    () => ({ session, me, loading, signInWithPasscode, signOut, updateName }),
    [session, me, loading, signInWithPasscode, signOut, updateName],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
