import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from './Button.js';
import { Alert } from './Alert.js';
import { StreakBadge, LateBadge } from './StreakBadge.js';
import { Field } from './Field.js';
import { Spinner } from './Spinner.js';
import { EmptyState } from './EmptyState.js';

// ── Button ──────────────────────────────────────────────────────────────────
describe('Button', () => {
  it('renders children text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is disabled when loading=true', () => {
    render(<Button loading>Submit</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('is disabled when disabled=true', () => {
    render(<Button disabled>Submit</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('does not call onClick when disabled', () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Submit</Button>);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows spinner when loading', () => {
    render(<Button loading>Loading</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('renders primary variant by default', () => {
    render(<Button>Primary</Button>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('brand');
  });

  it('renders dark variant with dark styling', () => {
    render(<Button variant="dark">Dark</Button>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('ink');
  });
});

// ── Alert ────────────────────────────────────────────────────────────────────
describe('Alert', () => {
  it('renders error tone with role=alert', () => {
    render(<Alert tone="error">Something went wrong</Alert>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders success tone with role=status', () => {
    render(<Alert tone="success">All good!</Alert>);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('renders info tone with role=status', () => {
    render(<Alert tone="info">Info message</Alert>);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('applies red styling for error', () => {
    render(<Alert tone="error">Error</Alert>);
    const el = screen.getByRole('alert');
    expect(el.className).toContain('red');
  });

  it('applies green styling for success', () => {
    render(<Alert tone="success">Success</Alert>);
    const el = screen.getByRole('status');
    expect(el.className).toContain('green');
  });
});

// ── StreakBadge ───────────────────────────────────────────────────────────────
describe('StreakBadge', () => {
  it('shows "No streak" for 0', () => {
    render(<StreakBadge streak={0} />);
    expect(screen.getByText(/no streak/i)).toBeInTheDocument();
  });

  it('shows streak number for positive value', () => {
    render(<StreakBadge streak={5} />);
    expect(screen.getByText(/5/)).toBeInTheDocument();
  });

  it('shows fire emoji for warm streak (3+)', () => {
    const { container } = render(<StreakBadge streak={3} />);
    expect(container.textContent).toContain('🔥');
  });

  it('applies pulse animation for hot streak (7+)', () => {
    const { container } = render(<StreakBadge streak={7} />);
    expect(container.firstChild).toHaveClass('animate-pulse');
  });

  it('shows lightning for streak 1-2', () => {
    const { container } = render(<StreakBadge streak={1} />);
    expect(container.textContent).toContain('⚡');
  });

  it('has a title attribute with streak count', () => {
    const { container } = render(<StreakBadge streak={10} />);
    expect(container.firstChild).toHaveAttribute('title', '10-day streak');
  });
});

// ── LateBadge ─────────────────────────────────────────────────────────────────
describe('LateBadge', () => {
  it('renders with warning emoji', () => {
    render(<LateBadge />);
    expect(screen.getByText(/⚠️/)).toBeInTheDocument();
    expect(screen.getByText(/late/i)).toBeInTheDocument();
  });

  it('has a title about 11:45 AM', () => {
    const { container } = render(<LateBadge />);
    expect(container.firstChild).toHaveAttribute('title', expect.stringContaining('11:45'));
  });
});

// ── Field ─────────────────────────────────────────────────────────────────────
describe('Field', () => {
  it('renders label and children', () => {
    render(
      <Field label="Your name" htmlFor="name">
        <input id="name" type="text" />
      </Field>,
    );
    expect(screen.getByText('Your name')).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('renders required asterisk when required=true', () => {
    const { container } = render(
      <Field label="Email" required htmlFor="email">
        <input id="email" type="email" />
      </Field>,
    );
    expect(container.textContent).toContain('*');
  });

  it('renders error message', () => {
    render(
      <Field label="Name" error="Name is required">
        <input type="text" />
      </Field>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Name is required');
  });

  it('renders hint text when no error', () => {
    render(
      <Field label="Name" hint="Enter full name">
        <input type="text" />
      </Field>,
    );
    expect(screen.getByText('Enter full name')).toBeInTheDocument();
  });

  it('hides hint when error is shown', () => {
    render(
      <Field label="Name" hint="Enter full name" error="Required">
        <input type="text" />
      </Field>,
    );
    expect(screen.queryByText('Enter full name')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });
});

// ── Spinner ────────────────────────────────────────────────────────────────────
describe('Spinner', () => {
  it('renders with default label', () => {
    render(<Spinner />);
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders with custom label', () => {
    render(<Spinner label="Fetching data…" />);
    expect(screen.getByText('Fetching data…')).toBeInTheDocument();
  });
});

// ── EmptyState ─────────────────────────────────────────────────────────────────
describe('EmptyState', () => {
  it('renders title', () => {
    render(<EmptyState title="No reports yet" />);
    expect(screen.getByText('No reports yet')).toBeInTheDocument();
  });

  it('renders optional description', () => {
    render(<EmptyState title="No data" description="Come back later." />);
    expect(screen.getByText('Come back later.')).toBeInTheDocument();
  });

  it('renders optional action', () => {
    render(
      <EmptyState
        title="No teams"
        action={<button>Create team</button>}
      />,
    );
    expect(screen.getByRole('button', { name: /create team/i })).toBeInTheDocument();
  });
});
