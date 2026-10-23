import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { PageShell } from '../components/PageShell.js';
import { Spinner } from '../components/Spinner.js';
import { Alert } from '../components/Alert.js';
import type { Team } from '../types/index.js';

export function ChooseReportPage() {
  const { teamId = '' } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .teams()
      .then((r) => {
        const found = r.teams.find((t) => t.id === teamId) ?? null;
        setTeam(found);
        if (!found) setError('Team not found or not authorized.');
      })
      .catch(() => setError('Could not load team.'))
      .finally(() => setLoading(false));
  }, [teamId]);

  return (
    <PageShell maxWidth="max-w-3xl">
      <Link to="/teams" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
        <span aria-hidden>←</span> Back to teams
      </Link>

      <div className="mt-4">
        <p className="step-label">Step 2 of 3</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Choose a report.</h1>
        {team && (
          <p className="mt-2 text-ink-muted">
            Reporting for <span className="font-semibold text-ink">{team.name}</span>
          </p>
        )}
      </div>

      {loading ? (
        <Spinner />
      ) : error ? (
        <Alert tone="error" className="mt-6">{error}</Alert>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <ReportCard
            onClick={() => navigate(`/teams/${teamId}/morning`)}
            title="Login (Morning) Report"
            description="Team strength, allocation and today's plan."
            icon="sun"
          />
          <ReportCard
            onClick={() => navigate(`/teams/${teamId}/eod`)}
            title="Logout (EOD) Report"
            description="Results, pipeline, blockers and next actions."
            icon="eod"
          />
        </div>
      )}
    </PageShell>
  );
}

function ReportCard({
  title,
  description,
  icon,
  onClick,
}: {
  title: string;
  description: string;
  icon: 'sun' | 'eod';
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex flex-col items-start gap-4 rounded-2xl border border-beige-200 bg-card p-6 text-left shadow-card transition hover:border-brand-300 hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand-500"
    >
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-500 transition group-hover:bg-brand-500 group-hover:text-white">
        {icon === 'sun' ? (
          <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
            <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
            <path d="M3 18a9 9 0 0 1 18 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <line x1="2" y1="18" x2="22" y2="18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 3v6M9 6l3 3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        )}
      </span>
      <div>
        <h2 className="text-lg font-bold text-ink">{title}</h2>
        <p className="mt-1 text-sm text-ink-muted">{description}</p>
      </div>
      <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
        Start report
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
          <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  );
}
