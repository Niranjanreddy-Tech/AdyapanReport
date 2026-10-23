# Security Checklist & Known Limitations

> **⚠️ IMMEDIATE ACTION REQUIRED** — If `apps/api/.env` was ever committed to git or shared:
> 1. Rotate the Supabase DB password: Supabase Dashboard → Settings → Database → Reset database password
> 2. Rotate `PASSCODE_PEPPER` and `SESSION_SECRET` to new random values (`openssl rand -hex 32`)
> 3. Re-hash and re-seed all passcodes (`npm run seed:db --workspace apps/api`)
> 4. Revoke and regenerate Supabase service-role key: Settings → API → Regenerate
> 5. Verify: `git log --all -- apps/api/.env` — if it shows commits, use `git filter-branch` or BFG to purge history
> 6. Change all team passcodes from the Manage Forms → Passcodes tab



Security is a first-class requirement for this system. This document lists what
is implemented and the boundaries you must be aware of.

## Authentication & sessions

- Team/owner **passcodes are never stored in plain text**. They are hashed with
  bcrypt plus a server-side `PASSCODE_PEPPER` and compared constant-time.
- A passcode is **not a database bypass**. On a successful exchange the server
  issues a short-lived (8h) signed session token bound to a real profile
  identity. Authorization is re-checked server-side on **every** request.
- The service-role key lives **only** on the backend. The frontend uses the
  anon key and the exchanged session token.
- Sessions are stored in `sessionStorage` (cleared on tab close and on 401).

## Authorization

- Role model: `owner`, `admin`, `manager`, `member`.
- Administrative endpoints (`/api/admin/*`, `/api/dashboard/*`,
  `/api/exports/*`) require `owner`/`admin`, enforced by middleware — not by
  hiding buttons.
- Team access is verified per request: a member may only submit/read for teams
  they are authorized for (`assertTeamAccess`).
- Users **cannot** change their own role or grant themselves team access. RLS
  `profiles_update_self` forbids altering `role`/`is_active`, and there is no
  self-insert policy on `team_memberships`.

## Database (Supabase) — Row Level Security

- RLS is **enabled on every table**, including `team_passcodes` (which has no
  permissive client policy, so it is service-role only).
- Policies are built from authenticated identity, active status, team
  membership and role via `security definer` helper functions
  (`is_active_user`, `is_owner_admin`, `is_member_of`).
- Reports are readable by their author, same-team members, and owner/admin.
- Foreign keys, uniqueness constraints (one report per team/user/date/type;
  one active template per team/type), indexes and `updated_at` triggers are in
  place.

## Input handling & transport

- All request bodies, queries and params are validated with **Zod**; the same
  answer-validation engine runs on client and server.
- Zero is accepted as a valid numeric value; configured zero-value metrics
  require an explanation. Monetary values must be non-negative.
- Unknown answer keys are stripped server-side (no mass-assignment of arbitrary
  fields into stored JSONB).
- All Supabase access goes through the parameterized client (no string-built
  SQL).
- `helmet` sets security headers. CORS is an allow-list from `CORS_ORIGINS`.
- Global rate limiting on `/api` and a stricter limiter on passcode exchange to
  deter brute force.
- Request body size is capped (1 MB).

## Logging & auditing

- The logger **redacts** authorization headers, cookies, tokens, passwords,
  passcodes and report `answers`, so sensitive content is not logged.
- Privileged actions (passcode exchange, report create/revise, team/template
  create/update) are recorded in `audit_logs` without storing answer content.

## Secrets management

- All secrets come from environment variables. `.env.example` files contain
  **placeholders only**.
- The frontend bundle contains only `VITE_`-prefixed, non-sensitive values.
  Verify after build that no service-role key/passcode is present in
  `dist/assets/*.js`.

## Pre-production security checklist

- [ ] `PASSCODE_PEPPER` and `SESSION_SECRET` are long, random, and unique per
      environment.
- [ ] Service-role key is set only on the backend host.
- [ ] `CORS_ORIGINS` lists exactly the production frontend origin(s).
- [ ] Migrations `0001`–`0003` applied; confirm RLS is enabled on all tables.
- [ ] Owner passcode issued to trusted individuals only.
- [ ] Rate limits tuned for expected traffic.
- [ ] Reviewed `audit_logs` are being written for privileged actions.

## Known limitations

- **Shared team passcodes** are retained for the initial UX. They map to a
  shared "system" identity per grant. This is a usability trade-off: individual
  Supabase Auth logins (email/OTP) give stronger per-user attribution and are
  the recommended next step. The backend already supports Supabase user JWTs
  alongside passcode sessions, so migrating to per-user identities does not
  require rearchitecting authorization.
- **CSRF**: the app uses header-based tokens (`x-team-session` /
  `Authorization`) rather than cookies, so classic CSRF does not apply. If you
  switch to cookie-based sessions, add CSRF protection.
- **Dashboard aggregation** sums answers by field-key hints (e.g. keys
  containing `revenue`, `present`). Because forms are owner-configurable, keep
  field keys consistent with the seeded conventions for metrics to aggregate
  correctly, or extend `dashboardService` with explicit per-template mappings.
- **E2E coverage** is an in-JSDOM "E2E-lite" of the login/navigation flow with a
  mocked API. A full browser E2E (Playwright) against a live stack is
  recommended before go-live and is straightforward to add.
- **Migrations** are raw SQL applied manually or via the Supabase CLI; there is
  no automatic migration runner wired into deploy. Apply them as a deploy step.
