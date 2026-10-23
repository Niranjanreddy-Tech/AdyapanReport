import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './features/authentication/AuthContext.js';
import { Spinner } from './components/Spinner.js';
import { PageShell } from './components/PageShell.js';
import { LandingPage } from './pages/LandingPage.js';
import { LoginPage } from './pages/LoginPage.js';
import { SelectTeamPage } from './pages/SelectTeamPage.js';
import { ChooseReportPage } from './pages/ChooseReportPage.js';
import { ReportFormPage } from './pages/ReportFormPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ReportDetailPage } from './pages/ReportDetailPage.js';
import { TemplatesPage } from './pages/TemplatesPage.js';
import { HistoryPage } from './pages/HistoryPage.js';
import { WeeklyMonthlyPage } from './pages/WeeklyMonthlyPage.js';
import type { JSX } from 'react';

function RequireAuth({ children, ownerOnly = false }: { children: JSX.Element; ownerOnly?: boolean }) {
  const { session, me, loading } = useAuth();
  if (loading) {
    return (
      <PageShell>
        <Spinner />
      </PageShell>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  // H7: me could be null while loading (session exists but profile not yet fetched).
  // Treat null me as "not owner" to avoid briefly showing owner-only pages.
  if (ownerOnly && (!me || !me.isOwner)) return <Navigate to="/teams" replace />;
  return children;
}

export function App() {
  const { session, loading } = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={loading ? <PageShell><Spinner /></PageShell> : session ? <Navigate to="/teams" replace /> : <LandingPage />}
      />
      <Route
        path="/login"
        element={loading ? <PageShell><Spinner /></PageShell> : session ? <Navigate to="/teams" replace /> : <LoginPage />}
      />
      <Route path="/teams" element={<RequireAuth><SelectTeamPage /></RequireAuth>} />
      <Route path="/teams/:teamId/choose" element={<RequireAuth><ChooseReportPage /></RequireAuth>} />
      <Route path="/teams/:teamId/:reportType" element={<RequireAuth><ReportFormPage /></RequireAuth>} />
      <Route path="/reports/:reportId" element={<RequireAuth><ReportDetailPage /></RequireAuth>} />
      <Route path="/dashboard" element={<RequireAuth ownerOnly><DashboardPage /></RequireAuth>} />
      <Route path="/history" element={<RequireAuth ownerOnly><HistoryPage /></RequireAuth>} />
      <Route path="/summaries" element={<RequireAuth ownerOnly><WeeklyMonthlyPage /></RequireAuth>} />
      <Route path="/admin/templates" element={<RequireAuth ownerOnly><TemplatesPage /></RequireAuth>} />
      <Route path="*" element={<Navigate to={session ? '/teams' : '/'} replace />} />
    </Routes>
  );
}
