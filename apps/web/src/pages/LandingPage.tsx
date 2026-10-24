import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo.js';
import { AuroraBackground, DashboardMockup, FeatureIcon } from '../components/BrandArt.js';

export function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-paper">
      <AuroraBackground />

      {/* ── Nav ── */}
      <header className="relative z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Logo size="sm" />
          <Link
            to="/login"
            className="rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-ink-soft"
          >
            Sign in
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        {/* ── Hero ── */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-10 pt-8 lg:grid-cols-2 lg:gap-10 lg:pt-14">
          {/* Left copy */}
          <div>
            {/* pill badge */}
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm backdrop-blur">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
              Built by Adyapan · for the whole squad
            </span>

            {/* headline */}
            <h1 className="mt-5 text-[2.8rem] font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-[3.4rem]">
              Show up. Log it.
              <span className="block text-brand-500">Win the day.</span>
            </h1>

            <p className="mt-5 max-w-[22rem] text-base leading-relaxed text-ink-muted">
              One place for your morning plan and your end-of-day wins. No chaos, no chasing —
              just your team&apos;s progress, clear and real. Small daily reps, big monthly
              results.&nbsp;🚀
            </p>

            {/* CTA buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(255,116,23,0.38)] transition hover:-translate-y-0.5 hover:bg-brand-600 active:translate-y-0"
              >
                Drop your passcode →
              </Link>
              <a
                href="#features"
                className="rounded-xl border border-beige-300 bg-white/80 px-6 py-3.5 text-sm font-semibold text-ink shadow-sm backdrop-blur transition hover:bg-white"
              >
                Peek inside
              </a>
            </div>

            {/* stats row */}
            <dl className="mt-10 flex items-start gap-8">
              {[
                { k: '2 min', v: 'TO REPORT' },
                { k: 'Every', v: 'TEAM' },
                { k: 'Live', v: 'DASHBOARD' },
              ].map((s) => (
                <div key={s.v}>
                  <dt className="text-2xl font-extrabold text-ink">{s.k}</dt>
                  <dd className="mt-0.5 text-[10px] font-bold uppercase tracking-widest text-ink-muted">
                    {s.v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Right — dashboard mockup card */}
          <div className="relative">
            {/* glow halo */}
            <div className="absolute inset-4 -z-10 rounded-[2rem] bg-brand-400/30 blur-3xl" />
            {/* mockup */}
            <div className="relative overflow-hidden rounded-[1.75rem] border border-beige-200 bg-white shadow-[0_24px_64px_rgba(184,90,14,0.18)]">
              <DashboardMockup className="w-full" />
              {/* floating "Today · On track" chip */}
              <div className="absolute left-4 top-4 rounded-2xl border border-white/70 bg-white/90 px-4 py-2.5 shadow-lg backdrop-blur">
                <p className="text-[10px] font-bold uppercase tracking-widest text-brand-500">
                  Today
                </p>
                <p className="text-sm font-extrabold text-ink">On track ✅</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Marquee band ── */}
        <section className="border-y border-beige-200/80 bg-white/50 py-3 backdrop-blur">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-ink-muted">
            Consistency is the flex&nbsp;·&nbsp;Report daily&nbsp;·&nbsp;Stay unblocked&nbsp;·&nbsp;Hit targets
          </p>
        </section>

        {/* ── Features ── */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-16">
          <div className="max-w-xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Less admin.{' '}
              <span className="text-brand-500">More momentum.</span>
            </h2>
            <p className="mt-3 text-base text-ink-muted">
              Everything your team needs to report, stay unblocked, and keep the streak alive.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group rounded-2xl border border-beige-200 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:shadow-md"
              >
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-500 transition group-hover:bg-brand-100">
                  <FeatureIcon name={f.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-bold text-ink">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="mx-auto max-w-6xl px-6 pb-16">
          <h2 className="mb-8 text-2xl font-extrabold tracking-tight text-ink">
            Three steps. Zero excuses.
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <div
                key={s.title}
                className="relative rounded-2xl border border-beige-200 bg-white/80 p-6 shadow-card backdrop-blur"
              >
                <span className="text-sm font-extrabold text-brand-500">0{i + 1}</span>
                <h3 className="mt-2 text-base font-bold text-ink">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA band ── */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="relative overflow-hidden rounded-3xl bg-ink px-8 py-16 text-center sm:px-16">
            {/* glow blobs */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-10 h-72 w-72 rounded-full bg-brand-400/25 blur-3xl" />
            <h2 className="relative text-3xl font-extrabold text-white sm:text-4xl">
              Your streak starts today.
            </h2>
            <p className="relative mx-auto mt-3 max-w-md text-white/70">
              Two minutes now, zero stress later. Log today&apos;s report and let the numbers do
              the talking.
            </p>
            <Link
              to="/login"
              className="relative mt-8 inline-block rounded-xl bg-brand-500 px-8 py-3.5 text-sm font-bold text-white shadow-[0_8px_28px_rgba(255,116,23,0.45)] transition hover:-translate-y-0.5 hover:bg-brand-600"
            >
              Let&apos;s go →
            </Link>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-beige-200/70 bg-white/50 py-6 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-ink-muted sm:flex-row">
          <Logo size="sm" />
          <p>© {new Date().getFullYear()} Adyapan Edutech · Made for the team.</p>
        </div>
      </footer>
    </div>
  );
}

const FEATURES: { icon: 'shield' | 'bolt' | 'chart' | 'layers'; title: string; body: string }[] =
  [
    {
      icon: 'layers',
      title: 'Your team, your form',
      body: 'Every team gets its own questions — sales, HR, tech, ops. No one-size-fits-all.',
    },
    {
      icon: 'bolt',
      title: 'Two-minute flow',
      body: "Smart defaults and today's date pre-filled. Open, fill, done.",
    },
    {
      icon: 'chart',
      title: 'See the scoreboard',
      body: "Live dashboard with attendance, revenue, targets and who's pending.",
    },
    {
      icon: 'shield',
      title: 'Locked down tight',
      body: 'Passcodes never stored as text and access checked on every request.',
    },
  ];

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Punch in',
    body: "Drop your team passcode and you're in — straight to your team's forms.",
  },
  {
    title: 'Log it',
    body: 'Morning plan or end-of-day wins. Numbers, notes, blockers — all in one go.',
  },
  {
    title: 'Level up',
    body: 'Owners see it live. Streaks build, targets get hit, nobody gets left behind.',
  },
];
