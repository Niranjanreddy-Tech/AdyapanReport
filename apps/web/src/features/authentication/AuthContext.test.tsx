import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext.js';
import { ApiRequestError } from '../../lib/api.js';

// Mock the api module
vi.mock('../../lib/api.js', async () => {
  const actual = await vi.importActual<typeof import('../../lib/api.js')>('../../lib/api.js');
  return {
    ...actual,
    api: {
      exchangePasscode: vi.fn(),
      me: vi.fn(),
      updateProfile: vi.fn(),
    },
  };
});

function TestConsumer() {
  const { me, session, loading } = useAuth();
  if (loading) return <div>loading</div>;
  if (!session) return <div>no-session</div>;
  return <div>logged-in:{me?.fullName ?? 'unknown'}</div>;
}

async function getApi() {
  return (await import('../../lib/api.js')).api;
}

describe('AuthProvider', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('shows no-session initially when not logged in', async () => {
    const apiMod = await getApi();
    (apiMod.me as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('no session'));

    render(<AuthProvider><TestConsumer /></AuthProvider>);
    await waitFor(() => expect(screen.queryByText('loading')).not.toBeInTheDocument());
    expect(screen.getByText('no-session')).toBeInTheDocument();
  });

  it('restores session from sessionStorage on mount', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    const apiMod = await getApi();
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'u1', role: 'member', fullName: 'Rupesh',
      isActive: true, teamIds: [], isOwner: false,
    });

    render(<AuthProvider><TestConsumer /></AuthProvider>);
    await waitFor(() => screen.getByText(/logged-in/));
    expect(screen.getByText('logged-in:Rupesh')).toBeInTheDocument();
  });

  it('signInWithPasscode sets session and fetches me', async () => {
    const apiMod = await getApi();
    (apiMod.exchangePasscode as ReturnType<typeof vi.fn>).mockResolvedValue({
      session: 'new-token', role: 'member', teamIds: ['t1'], isOwner: false,
    });
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'u1', role: 'member', fullName: 'Harry',
      isActive: true, teamIds: ['t1'], isOwner: false,
    });

    function SignInButton() {
      const { signInWithPasscode } = useAuth();
      return <button onClick={() => void signInWithPasscode('harry-2026')}>Sign in</button>;
    }

    render(<AuthProvider><SignInButton /><TestConsumer /></AuthProvider>);
    await waitFor(() => expect(screen.queryByText('loading')).not.toBeInTheDocument());

    const btn = screen.getByRole('button', { name: /sign in/i });
    await act(async () => { btn.click(); });

    await waitFor(() => screen.getByText(/logged-in/));
    expect(screen.getByText('logged-in:Harry')).toBeInTheDocument();
  });

  it('signOut clears session and me', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    const apiMod = await getApi();
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'u1', role: 'member', fullName: 'Test',
      isActive: true, teamIds: [], isOwner: false,
    });

    function SignOutButton() {
      const { signOut } = useAuth();
      return <button onClick={signOut}>Sign out</button>;
    }

    render(<AuthProvider><SignOutButton /><TestConsumer /></AuthProvider>);
    await waitFor(() => screen.getByText(/logged-in/));

    const btn = screen.getByRole('button', { name: /sign out/i });
    await act(async () => { btn.click(); });

    await waitFor(() => screen.getByText('no-session'));
    expect(sessionStorage.getItem('adyapan.session.meta')).toBeNull();
  });

  it('updateName updates me.fullName and calls API', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    const apiMod = await getApi();
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'u1', role: 'member', fullName: 'Old Name',
      isActive: true, teamIds: [], isOwner: false,
    });
    (apiMod.updateProfile as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true, fullName: 'New Name',
    });

    function UpdateButton() {
      const { updateName } = useAuth();
      return <button onClick={() => void updateName('New Name')}>Update</button>;
    }

    render(<AuthProvider><UpdateButton /><TestConsumer /></AuthProvider>);
    await waitFor(() => screen.getByText('logged-in:Old Name'));

    await act(async () => {
      screen.getByRole('button', { name: /update/i }).click();
    });

    await waitFor(() => screen.getByText('logged-in:New Name'));
    expect(apiMod.updateProfile).toHaveBeenCalledWith('New Name');
  });

  it('clears session when me() returns 401', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    const apiMod = await getApi();
    (apiMod.me as ReturnType<typeof vi.fn>).mockRejectedValue(
      new ApiRequestError(401, 'unauthorized', 'Expired'),
    );

    render(<AuthProvider><TestConsumer /></AuthProvider>);
    await waitFor(() => expect(screen.queryByText('loading')).not.toBeInTheDocument());
    expect(screen.getByText('no-session')).toBeInTheDocument();
    expect(sessionStorage.getItem('adyapan.session.meta')).toBeNull();
  });
});
