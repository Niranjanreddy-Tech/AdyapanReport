/**
 * Comprehensive E2E-lite tests covering all major user flows.
 * Runs in jsdom with a fully mocked API — no real backend needed.
 * Tests the complete React rendering + routing + auth state pipeline.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../features/authentication/AuthContext.js';
import { App } from '../App.js';
import { ApiRequestError } from '../lib/api.js';

// ── API mock factory ─────────────────────────────────────────────────────────
vi.mock('../lib/api.js', async () => {
  const actual = await vi.importActual<typeof import('../lib/api.js')>('../lib/api.js');
  return {
    ...actual,
    apiBase: 'http://localhost:4000',
    api: buildApiMock(),
  };
});

function buildApiMock() {
  return {
    exchangePasscode: vi.fn().mockResolvedValue({
      session: 'test-token',
      role: 'member',
      teamIds: ['team-1'],
      isOwner: false,
    }),
    me: vi.fn().mockResolvedValue({
      userId: 'u1', role: 'member', fullName: 'Rupesh',
      isActive: true, teamIds: ['team-1'], isOwner: false,
    }),
    teams: vi.fn().mockResolvedValue({
      teams: [{
        id: 'team-1', name: 'TEAM Harry', slug: 'team-harry',
        is_active: true, created_at: '',
        current_streak: 5, longest_streak: 10, last_streak_date: '2026-10-23',
      }],
    }),
    history: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
    teamTemplates: vi.fn().mockResolvedValue({
      templates: [{
        id: 'tpl-1', team_id: 'team-1', report_type: 'morning',
        title: 'Morning Report', description: 'Daily morning', version: 1,
        is_active: true, questions: [
          {
            id: 'q1', template_id: 'tpl-1', field_key: 'your_name',
            label: 'Your name', question_type: 'short_text',
            is_required: true, validation_config: {}, options: [],
            display_order: 0, is_active: true,
          },
          {
            id: 'q2', template_id: 'tpl-1', field_key: 'total_working',
            label: 'Total working people', question_type: 'integer',
            is_required: true, validation_config: { min: 0 }, options: [],
            display_order: 1, is_active: true,
          },
        ],
      }],
    }),
    createReport: vi.fn().mockResolvedValue({
      report: {
        id: 'report-1', team_id: 'team-1', report_type: 'morning',
        reporting_date: '2026-10-24', status: 'submitted',
        answers: {}, revision_number: 0, late_flag: false,
        submitted_at_ist: '09:30', submitted_at: '', updated_at: '',
      },
      revised: false,
      message: 'Report submitted and saved successfully',
    }),
    getReport: vi.fn().mockResolvedValue({
      report: {
        id: 'report-1', team_id: 'team-1', report_type: 'morning',
        reporting_date: '2026-10-24', status: 'submitted',
        answers: { your_name: 'Rupesh', total_working: 5 },
        revision_number: 0, late_flag: false,
        submitted_at_ist: '09:30', submitted_at: '2026-10-24T04:00:00Z',
        updated_at: '2026-10-24T04:00:00Z',
      },
      revisions: [],
    }),
    updateProfile: vi.fn().mockResolvedValue({ ok: true, fullName: 'New Name' }),
    updateTeam: vi.fn().mockResolvedValue({
      team: { id: 'team-1', name: 'TEAM Renamed', slug: 'team-harry', is_active: true, created_at: '' },
    }),
    deleteTeam: vi.fn().mockResolvedValue({
      ok: true, mode: 'deleted', teamId: 'team-1', teamName: 'TEAM Harry', reportCount: 0,
      message: 'Team "TEAM Harry" was permanently deleted.',
    }),
    getTeamPasscodes: vi.fn().mockResolvedValue({
      passcodes: [
        { team_id: null, team_name: 'Owner', team_slug: null, label: 'Owner Access', grants_role: 'owner', is_active: true, created_at: null, hasPasscode: true },
        { team_id: 'team-1', team_name: 'TEAM Harry', team_slug: 'team-harry', label: 'TEAM Harry passcode', grants_role: 'member', is_active: true, created_at: '', hasPasscode: true },
      ],
    }),
    revokeTeamPasscode: vi.fn().mockResolvedValue({ ok: true, teamId: 'team-1' }),
    reviseReport: vi.fn().mockResolvedValue({
      report: {
        id: 'report-1', team_id: 'team-1', report_type: 'morning',
        reporting_date: '2026-10-24', status: 'revised',
        answers: { your_name: 'Rupesh', total_working: 7 },
        revision_number: 1, late_flag: false,
        submitted_at_ist: '09:30', submitted_at: '2026-10-24T04:00:00Z',
        updated_at: '2026-10-24T05:00:00Z',
      },
      message: 'Report revised successfully',
    }),
    notifications: vi.fn().mockResolvedValue({ notifications: [], unreadCount: 0 }),
    analytics: vi.fn().mockResolvedValue({
      analytics: {
        date: '2026-10-24', generatedAt: new Date().toISOString(), teamCount: 1,
        totals: { morningSubmitted: 0, eodSubmitted: 0, salesWorking: 0, payments: 0, revenueGenerated: 0, revenueProjected: 0, pendingPayment: 0, targetMet: 0, targetTeams: 0 },
        performance: [], salesTable: [], leadGenTable: [], managersTable: [],
        statusCards: [], attendanceByVertical: [], revenueComparison: { salesRevenue: 0, postsalesRevenue: 0, salesPending: 0, postsalesPending: 0 },
        missing: { morning: [], eod: [] }, trend: [],
      },
    }),
    listReports: vi.fn().mockResolvedValue({
      reports: [],
      pagination: { page: 1, pageSize: 10, total: 0, totalPages: 1 },
    }),
  };
}

function renderAt(initialPath = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function getApi() {
  return (await import('../lib/api.js')).api;
}

// ── Setup ────────────────────────────────────────────────────────────────────
beforeEach(() => {
  sessionStorage.clear();
  vi.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 1 — Authentication flow
// ─────────────────────────────────────────────────────────────────────────────
describe('Authentication flow', () => {
  it('landing page shows at / for unauthenticated users', async () => {
    renderAt('/');
    // Landing page has "Sign in" link
    await waitFor(() => {
      expect(screen.queryByText('loading')).not.toBeInTheDocument();
    });
    // Could be landing page text
    const signIns = screen.queryAllByText(/sign in/i);
    expect(signIns.length).toBeGreaterThan(0);
  });

  it('redirects to / when unauthenticated user visits /teams', async () => {
    renderAt('/teams');
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument(), { timeout: 2000 });
    // Should redirect away from /teams — not show team selection
    expect(screen.queryByText(/select your team/i)).not.toBeInTheDocument();
  });

  it('login page has team passcode label and continue button', async () => {
    renderAt('/login');
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument());
    expect(screen.getByLabelText(/team passcode/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue/i })).toBeInTheDocument();
  });

  it('shows error message on empty passcode submit', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByRole('button', { name: /continue/i }));
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => screen.getByRole('alert'));
    expect(screen.getByRole('alert').textContent).toMatch(/passcode/i);
  });

  it('successful login navigates to team selection', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByLabelText(/team passcode/i));
    await user.type(screen.getByLabelText(/team passcode/i), 'tech-2026');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => {
      expect(screen.getAllByText('TEAM Harry').length).toBeGreaterThan(0);
    }, { timeout: 3000 });
  });

  it('shows invalid passcode error on 401', async () => {
    const apiMod = await getApi();
    (apiMod.exchangePasscode as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new ApiRequestError(401, 'unauthorized', 'Invalid passcode'),
    );
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByLabelText(/team passcode/i));
    await user.type(screen.getByLabelText(/team passcode/i), 'wrong-code');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => screen.getByRole('alert'));
    expect(screen.getByRole('alert').textContent).toMatch(/invalid/i);
  });

  it('shows network error message when server unreachable', async () => {
    const apiMod = await getApi();
    (apiMod.exchangePasscode as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new ApiRequestError(0, 'network_error', 'Cannot reach the server. Check your connection and try again.'),
    );
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByLabelText(/team passcode/i));
    await user.type(screen.getByLabelText(/team passcode/i), 'any');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => screen.getByRole('alert'));
    expect(screen.getByRole('alert').textContent).toMatch(/server|connection/i);
  });

  it('owner access toggle switches label text', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByLabelText(/team passcode/i));
    const toggleBtn = screen.getByRole('button', { name: /owner access/i });
    await user.click(toggleBtn);
    await waitFor(() => screen.getByLabelText(/owner passcode/i));
    expect(screen.getByLabelText(/owner passcode/i)).toBeInTheDocument();
  });

  it('passcode eye button toggles visibility', async () => {
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByLabelText(/team passcode/i));
    const input = screen.getByLabelText(/team passcode/i);
    expect(input).toHaveAttribute('type', 'password');
    const eyeBtn = screen.getByRole('button', { name: /show passcode/i });
    await user.click(eyeBtn);
    expect(input).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: /hide passcode/i }));
    expect(input).toHaveAttribute('type', 'password');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 2 — Team selection (authenticated)
// ─────────────────────────────────────────────────────────────────────────────
describe('Team selection (authenticated)', () => {
  async function loginAndGoToTeams() {
    const user = userEvent.setup();
    renderAt('/login');
    await waitFor(() => screen.getByLabelText(/team passcode/i));
    await user.type(screen.getByLabelText(/team passcode/i), 'tech-2026');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => screen.getAllByText('TEAM Harry').length > 0, { timeout: 3000 });
    return user;
  }

  it('shows team cards after login', async () => {
    await loginAndGoToTeams();
    expect(screen.getAllByText('TEAM Harry').length).toBeGreaterThan(0);
  });

  it('shows streak badge on team card', async () => {
    await loginAndGoToTeams();
    // Streak of 5 should show fire emoji
    const badges = screen.getAllByTitle(/5-day streak/i);
    expect(badges.length).toBeGreaterThan(0);
  });

  it('shows "Select your team to report" heading', async () => {
    await loginAndGoToTeams();
    expect(screen.getByText(/select your team to report/i)).toBeInTheDocument();
  });

  it('shows motivation streak banner', async () => {
    await loginAndGoToTeams();
    // Banner shows because streak > 0
    expect(screen.getByText(/3-day streak|momentum|fire|streak/i)).toBeInTheDocument();
  });

  it('non-owner does not see Dashboard button in header', async () => {
    await loginAndGoToTeams();
    // Dashboard link should not exist for non-owners
    const navLinks = screen.queryAllByRole('link', { name: /dashboard/i });
    expect(navLinks.length).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 3 — Owner-only access guard
// ─────────────────────────────────────────────────────────────────────────────
describe('Owner-only access guard', () => {
  it('redirects member from /dashboard to /teams', async () => {
    // Member session already set by login, tries to visit /dashboard
    sessionStorage.setItem(
      'adyapan.session.meta',
      JSON.stringify({ isOwner: false, createdAt: Date.now() }),
    );
    renderAt('/dashboard');
    await waitFor(() => screen.getAllByText('TEAM Harry').length > 0, { timeout: 3000 });
    // Should be on teams page, not dashboard
    expect(screen.getByText(/select your team to report/i)).toBeInTheDocument();
  });

  it('owner sees Dashboard button in header', async () => {
    const apiMod = await getApi();
    // Override me to return owner
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'owner-1', role: 'owner', fullName: 'Admin',
      isActive: true, teamIds: [], isOwner: true,
    });
    sessionStorage.setItem(
      'adyapan.session.meta',
      JSON.stringify({ isOwner: true, createdAt: Date.now() }),
    );

    renderAt('/teams');
    await waitFor(() => screen.getAllByText('TEAM Harry').length > 0, { timeout: 3000 });

    // Dashboard link visible in nav for owners
    const dashLinks = screen.queryAllByRole('link', { name: /dashboard/i });
    expect(dashLinks.length).toBeGreaterThan(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 4 — Choose report screen
// ─────────────────────────────────────────────────────────────────────────────
describe('Choose report screen', () => {
  it('shows morning and EOD cards', async () => {
    sessionStorage.setItem(
      'adyapan.session.meta',
      JSON.stringify({ isOwner: false, createdAt: Date.now() }),
    );
    renderAt('/teams/team-1/choose');
    await waitFor(() => screen.getByText(/login \(morning\) report/i), { timeout: 3000 });
    expect(screen.getByText(/logout \(eod\) report/i)).toBeInTheDocument();
  });

  it('shows "Choose a report" step label', async () => {
    sessionStorage.setItem(
      'adyapan.session.meta',
      JSON.stringify({ isOwner: false, createdAt: Date.now() }),
    );
    renderAt('/teams/team-1/choose');
    await waitFor(() => screen.getByText(/choose a report/i), { timeout: 3000 });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 5 — Report form
// ─────────────────────────────────────────────────────────────────────────────
describe('Report form', () => {
  beforeEach(() => {
    sessionStorage.setItem(
      'adyapan.session.meta',
      JSON.stringify({ isOwner: false, createdAt: Date.now() }),
    );
  });

  it('renders form fields from template', async () => {
    renderAt('/teams/team-1/morning');
    await waitFor(() => screen.getByText('Your name'), { timeout: 3000 });
    expect(screen.getByText('Total working people')).toBeInTheDocument();
  });

  it('shows required field validation on empty submit', async () => {
    const user = userEvent.setup();
    renderAt('/teams/team-1/morning');
    await waitFor(() => screen.getByRole('button', { name: /submit report/i }), { timeout: 3000 });
    await user.click(screen.getByRole('button', { name: /submit report/i }));
    // Validation errors appear as text on the page — check for any error indicator
    await waitFor(() => {
      const alerts = screen.queryAllByRole('alert');
      const errorTexts = screen.queryAllByText(/required|fix/i);
      return (alerts.length > 0 || errorTexts.length > 0);
    }, { timeout: 3000 });
    const alerts = screen.queryAllByRole('alert');
    const errorTexts = screen.queryAllByText(/required|fix/i);
    expect(alerts.length + errorTexts.length).toBeGreaterThan(0);
  });

  it('shows duplicate submission conflict message with revision option', async () => {
    const apiMod = await getApi();
    (apiMod.createReport as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new ApiRequestError(409, 'conflict', 'You already submitted this report for today', { reportId: 'r1' }),
    );
    const user = userEvent.setup();
    renderAt('/teams/team-1/morning');
    await waitFor(() => screen.getByText('Your name'), { timeout: 3000 });

    const nameInput = screen.getAllByRole('textbox').find(
      (el) => el.id === 'field-your_name',
    );
    if (nameInput) {
      await user.type(nameInput, 'Rupesh');
    }
    const workingInputs = screen.getAllByRole('spinbutton');
    if (workingInputs[0]) {
      await user.type(workingInputs[0], '5');
    }

    await user.click(screen.getByRole('button', { name: /submit report/i }));
    await waitFor(() => screen.getByRole('alert'), { timeout: 3000 });
    expect(screen.getByRole('alert').textContent).toMatch(/already submitted/i);
    // Should show revision button
    expect(screen.getByRole('button', { name: /revision/i })).toBeInTheDocument();
  });

  it('cancel button navigates away from form', async () => {
    const user = userEvent.setup();
    renderAt('/teams/team-1/morning');
    await waitFor(() => screen.getByRole('button', { name: /cancel/i }), { timeout: 3000 });
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    // After cancel, should navigate back — morning/eod cards should be shown
    await waitFor(() => {
      const morningCard = screen.queryByText(/login \(morning\) report/i);
      const eodCard = screen.queryByText(/logout \(eod\) report/i);
      const choose = screen.queryByText(/choose a report/i);
      return morningCard !== null || eodCard !== null || choose !== null;
    }, { timeout: 3000 });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 6 — Report detail
// ─────────────────────────────────────────────────────────────────────────────
describe('Report detail page', () => {
  it('renders report fields', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    renderAt('/reports/report-1');
    await waitFor(() => screen.getByText(/09:30 ist/i), { timeout: 3000 });
    expect(screen.getByText(/morning/i)).toBeInTheDocument();
  });

  it('shows print button', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    renderAt('/reports/report-1');
    await waitFor(() => screen.getByRole('button', { name: /print/i }), { timeout: 3000 });
  });

  it('allows revising a report from report detail page', async () => {
    const apiMod = await getApi();
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: true, createdAt: Date.now() }));
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'owner-1', role: 'owner', fullName: 'Admin',
      isActive: true, teamIds: [], isOwner: true,
    });
    const user = userEvent.setup();
    renderAt('/reports/report-1');
    await waitFor(() => screen.getByRole('button', { name: /revise report/i }), { timeout: 3000 });
    await user.click(screen.getByRole('button', { name: /revise report/i }));
    await waitFor(() => screen.getByRole('button', { name: /save revision/i }), { timeout: 3000 });
    await user.click(screen.getByRole('button', { name: /save revision/i }));
    await waitFor(() => {
      expect(apiMod.reviseReport).toHaveBeenCalledWith('report-1', expect.objectContaining({
        answers: expect.objectContaining({ your_name: 'Rupesh' }),
      }));
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 8 — Admin team management (rename, delete, passcode revoke)
// ─────────────────────────────────────────────────────────────────────────────
describe('Admin team management', () => {
  beforeEach(async () => {
    const apiMod = await getApi();
    (apiMod.me as ReturnType<typeof vi.fn>).mockResolvedValue({
      userId: 'owner-1', role: 'owner', fullName: 'Admin',
      isActive: true, teamIds: [], isOwner: true,
    });
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: true, createdAt: Date.now() }));
  });

  it('deletes a team after confirmation modal', async () => {
    const apiMod = await getApi();
    const user = userEvent.setup();
    renderAt('/admin/templates');
    await waitFor(() => screen.getByRole('button', { name: /delete team/i }), { timeout: 3000 });

    await user.click(screen.getByRole('button', { name: /delete team/i }));
    await waitFor(() => screen.getByRole('dialog'));
    expect(screen.getByText(/delete “team harry”\?/i)).toBeInTheDocument();

    const modalConfirm = screen.getByRole('dialog').querySelectorAll('button');
    const confirmBtn = Array.from(modalConfirm).find((b) => /delete team/i.test(b.textContent ?? ''));
    expect(confirmBtn).toBeDefined();
    await user.click(confirmBtn!);

    await waitFor(() => {
      expect(apiMod.deleteTeam).toHaveBeenCalledWith('team-1', false);
    });
    expect(screen.getByText(/permanently deleted/i)).toBeInTheDocument();
  });

  it('renames a team inline', async () => {
    const apiMod = await getApi();
    const user = userEvent.setup();
    renderAt('/admin/templates');
    await waitFor(() => screen.getByRole('button', { name: /rename/i }), { timeout: 3000 });

    await user.click(screen.getByRole('button', { name: /rename/i }));
    const input = screen.getByLabelText(/new team name/i);
    await user.clear(input);
    await user.type(input, 'TEAM Renamed');
    await user.click(screen.getByRole('button', { name: /save name/i }));

    await waitFor(() => {
      expect(apiMod.updateTeam).toHaveBeenCalledWith('team-1', { name: 'TEAM Renamed' });
    });
  });

  it('revokes a team passcode from passcodes tab', async () => {
    const apiMod = await getApi();
    const user = userEvent.setup();
    renderAt('/admin/templates');
    await waitFor(() => screen.getByRole('button', { name: /passcodes/i }), { timeout: 3000 });

    await user.click(screen.getByRole('button', { name: /passcodes/i }));
    await waitFor(() => screen.getByRole('button', { name: /revoke/i }), { timeout: 3000 });
    await user.click(screen.getByRole('button', { name: /revoke/i }));

    await waitFor(() => {
      expect(apiMod.revokeTeamPasscode).toHaveBeenCalledWith('team-1');
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GROUP 7 — Navigation / routing
// ─────────────────────────────────────────────────────────────────────────────
describe('Navigation and routing', () => {
  it('unauthenticated wildcard route redirects to /', async () => {
    renderAt('/some/unknown/path');
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument(), { timeout: 2000 });
    // Should be on landing or login
    const signInEls = screen.queryAllByText(/sign in/i);
    expect(signInEls.length).toBeGreaterThan(0);
  });

  it('authenticated wildcard redirects to /teams', async () => {
    sessionStorage.setItem('adyapan.session.meta', JSON.stringify({ isOwner: false, createdAt: Date.now() }));
    renderAt('/unknown-page');
    await waitFor(() => screen.getByText(/select your team/i), { timeout: 3000 });
  });
});
