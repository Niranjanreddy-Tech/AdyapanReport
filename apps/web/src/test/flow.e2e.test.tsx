import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../features/authentication/AuthContext.js';
import { App } from '../App.js';

// Mock the API client so the flow runs without a backend.
vi.mock('../lib/api.js', async () => {
  const actual = await vi.importActual<typeof import('../lib/api.js')>('../lib/api.js');
  return {
    ...actual,
    apiBase: 'http://localhost:4000',
    api: {
      exchangePasscode: vi.fn().mockResolvedValue({
        session: 'test-token',
        role: 'member',
        teamIds: ['team-1'],
        isOwner: false,
      }),
      me: vi.fn().mockResolvedValue({
        userId: 'u1',
        role: 'member',
        fullName: 'Tester',
        isActive: true,
        teamIds: ['team-1'],
        isOwner: false,
      }),
      teams: vi.fn().mockResolvedValue({
        teams: [{
          id: 'team-1', name: 'TEAM Harry', slug: 'team-harry',
          is_active: true, created_at: '',
          current_streak: 3, longest_streak: 5, last_streak_date: null,
        }],
      }),
      history: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
    },
  };
});

function renderApp() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('core reporting flow (E2E-lite)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
  });

  it('logs in with a passcode and reaches team selection', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.getByText('Adyapan Daily Reports')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/team passcode/i), 'secret-passcode');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    await waitFor(() => {
      expect(screen.getByText(/select your team to report/i)).toBeInTheDocument();
    });
    // Team name appears in multiple sections — just confirm at least one exists
    expect(screen.getAllByText('TEAM Harry').length).toBeGreaterThan(0);
  });

  it('shows an invalid passcode message on 401', async () => {
    const { api } = await import('../lib/api.js');
    const { ApiRequestError } = await import('../lib/api.js');
    (api.exchangePasscode as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new ApiRequestError(401, 'unauthorized', 'Invalid passcode'),
    );

    const user = userEvent.setup();
    renderApp();
    await user.type(screen.getByLabelText(/team passcode/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /continue/i }));

    expect(await screen.findByText(/invalid passcode/i)).toBeInTheDocument();
  });
});
