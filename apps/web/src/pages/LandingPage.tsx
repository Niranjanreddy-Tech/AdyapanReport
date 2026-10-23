import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { AuroraBackground, DashboardMockup, FeatureIcon } from '../components/BrandArt.js';

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* To use a real AI/stock image, pass imageUrl="/hero.jpg" (drop file in public/) */}
      <AuroraBackground />

      {/* Nav */}
      <header className="relative z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5">
          <Logo size="sm" />
          <Link
            to="/login"
            className="rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-soft"
          >
            Sign in
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-10 pt-6 lg:grid-cols-2 lg:gap-8 lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-700 backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
              Built by Adyapan · for the whole squad
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.03] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]">
              Show up. Log it.
              <span className="block bg-gradient-to-r from-brand-500 via-brand-600 to-brand-700 bg-clip-text text-transparent">
                Win the day.
              </span>
            </h1>
            <p className="mt-5 max-w-md text-lg text-ink-soft">
              One place for your morning plan and your end-of-day wins. No chaos, no chasing — just
              your team&apos;s progress, clear and real. Small daily reps, big monthly results. 🚀
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,116,23,0.35)] transition hover:-translate-y-0.5 hover:bg-brand-600"
              >
                Drop your passcode →
              </Link>
              <a
                href="#features"
                className="rounded-xl border border-beige-300 bg-white/70 px-6 py-3.5 text-sm font-semibold text-ink backdrop-blur transition hover:bg-white"
              >
                Peek inside
              </a>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                { k: '2 min', v: 'to report' },
                { k: 'Every', v: 'team' },
                { k: 'Live', v: 'dashboard' },
              ].map((s) => (
                <div key={s.v}>
                  <dt className="text-2xl font-extrabold text-ink">{s.k}</dt>
                  <dd className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative">
            <div className="absolute inset-0 -z-10 translate-y-6 scale-95 rounded-[2rem] bg-gradient-to-br from-brand-400/40 to-brand-600/20 blur-2xl" />
            <DashboardMockup className="w-full drop-shadow-2xl" />
            {/* floating glass chip */}
            <div className="absolute -left-3 top-6 hidden rounded-2xl border border-white/60 bg-white/80 px-4 py-3 shadow-lg backdrop-blur sm:block">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-600">Today</p>
              <p className="text-sm font-extrabold text-ink">On track ✅</p>
            </div>
          </div>
        </section>

        {/* Marquee-style value line */}
        <section className="mx-auto max-w-6xl px-4 pb-6">
          <p className="text-center text-sm font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Consistency is the flex · report daily · stay unblocked · hit targets
          </p>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-4 py-14">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink">
              Less admin. <span className="text-brand-600">More momentum.</span>
            </h2>
            <p className="mt-2 text-ink-muted">
              Everything your team needs to report, stay unblocked, and keep the streak alive.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-6 transition hover:-translate-y-1 hover:shadow-md">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <FeatureIcon name={f.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-base font-bold text-ink">{f.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 pb-14">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="relative rounded-2xl border border-beige-200 bg-white/70 p-6 backdrop-blur">
                <span className="text-sm font-extrabold text-brand-500">0{i + 1}</span>
                <h3 className="mt-2 text-base font-bold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA band */}
        <section className="mx-auto max-w-6xl px-4 pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center sm:px-12">
            <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-brand-400/25 blur-3xl" />
            <h2 className="relative text-3xl font-extrabold text-white sm:text-4xl">
              Your streak starts today.
            </h2>
            <p className="relative mx-auto mt-3 max-w-md text-white/70">
              Two minutes now, zero stress later. Log today&apos;s report and let the numbers do the talking.
            </p>
            <Link
              to="/login"
              className="relative mt-7 inline-block rounded-xl bg-brand-500 px-7 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-brand-600"
            >
              Let&apos;s go →
            </Link>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-beige-200/70 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-ink-muted sm:flex-row">
          <Logo size="sm" />
          <p>© {new Date().getFullYear()} Adyapan Edutech · Made for the team.</p>
        </div>
      </footer>
    </div>
  );
}

const FEATURES: { icon: 'shield' | 'bolt' | 'chart' | 'layers'; title: string; body: string }[] = [
  { icon: 'layers', title: 'Your team, your form', body: 'Every team gets its own questions — sales, HR, tech, ops. No one-size-fits-all.' },
  { icon: 'bolt', title: 'Two-minute flow', body: 'Smart defaults and today\u2019s date pre-filled. Open, fill, done.' },
  { icon: 'chart', title: 'See the scoreboard', body: 'Live dashboard with attendance, revenue, targets and who\u2019s pending.' },
  { icon: 'shield', title: 'Locked down tight', body: 'Passcodes never stored as text and access checked on every request.' },
];

const STEPS: { title: string; body: string }[] = [
  { title: 'Punch in', body: 'Drop your team passcode and you\u2019re in — straight to your team\u2019s forms.' },
  { title: 'Log it', body: 'Morning plan or end-of-day wins. Numbers, notes, blockers — all in one go.' },
  { title: 'Level up', body: 'Owners see it live. Streaks build, targets get hit, nobody gets left behind.' },
];
