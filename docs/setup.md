# Local Setup & Supabase Setup

This guide takes you from a fresh clone to a running local environment with a
real Supabase database.

## 1. Install dependencies

From the repo root:

```powershell
npm install
```

This installs both workspaces (`apps/api` and `apps/web`).

## 2. Create a Supabase project

1. Go to https://supabase.com and create a new project.
2. Note the following from **Project Settings → API**:
   - Project URL (`SUPABASE_URL`)
   - `anon` public key (`SUPABASE_ANON_KEY`)
   - `service_role` secret key (`SUPABASE_SERVICE_ROLE_KEY`) — **backend only**
   - JWT Secret (`SUPABASE_JWT_SECRET`)
3. From **Project Settings → Database**, note the connection string
   (`DATABASE_URL`) if you plan to use the Supabase CLI or psql.

## 3. Configure environment files

```powershell
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
```

Edit `apps/api/.env`:

```
NODE_ENV=development
PORT=4000
SUPABASE_URL=https://YOUR-REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=...        # service_role key
SUPABASE_ANON_KEY=...                # anon key
SUPABASE_JWT_SECRET=...              # JWT secret
PASSCODE_PEPPER=<long-random-string>
SESSION_SECRET=<long-random-string-16+>
CORS_ORIGINS=http://localhost:5173
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300

# Optional: seed passcodes (used by the seed script)
SEED_OWNER_PASSCODE=<choose-an-owner-passcode>
SEED_TEAM_PASSCODE_TEAM_HARRY=<choose-a-team-passcode>
# ...one per team as needed: SEED_TEAM_PASSCODE_<SLUG_UPPER_WITH_UNDERSCORES>
```

Edit `apps/web/.env`:

```
VITE_API_BASE_URL=http://localhost:4000
VITE_SUPABASE_URL=https://YOUR-REF.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

> Only `VITE_`-prefixed variables reach the browser. Never put the service-role
> key or any passcode in `apps/web/.env`.

## 4. Apply migrations + seed (one command)

With `DATABASE_URL` set in `apps/api/.env`, run the built-in runner. It applies
every `supabase/migrations/*.sql` in order (tracked in a `_migrations` table so
reruns are safe), seeds the 14 teams, and seeds each team's morning + EOD
templates/questions — all over the direct Postgres connection, **no Supabase API
keys required for this step**:

```powershell
npm run db:setup --workspace apps/api
```

That is equivalent to running these two in sequence:

```powershell
npm run migrate --workspace apps/api    # schema + RLS + teams
npm run seed:db --workspace apps/api    # templates + questions (+ owner passcode)
```

Both are **idempotent** — safe to rerun any time. `seed:db` also seeds a hashed
owner passcode if `SEED_OWNER_PASSCODE` is set in `apps/api/.env` (bcrypt +
`PASSCODE_PEPPER`; never plain text).

### Alternative: SQL editor / psql

If you prefer, paste each file in the Supabase SQL editor in order
(`0001_init.sql`, `0002_rls.sql`, `0003_passcode_label_unique.sql`,
`seed.sql`), or use `psql "$env:DATABASE_URL" -f <file>`.

### Note: Supabase API keys still required at runtime

The migration/seed step above only needs `DATABASE_URL`. But to actually **log
in**, the backend exchanges a passcode for a session and provisions a session
identity via the Supabase **service role**, and verifies user JWTs. So before
running the app, fill these in `apps/api/.env` (from Supabase → Settings → API):

- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_ANON_KEY`
- `SUPABASE_JWT_SECRET`

and `VITE_SUPABASE_ANON_KEY` in `apps/web/.env`.

> The `seed` script (`npm run seed`) is the Supabase-JS variant that also
> provisions passcode auth identities; it requires the service-role key. Use it
> instead of `seed:db` once your keys are in place if you want per-team passcodes
> provisioned via `SEED_TEAM_PASSCODE_*`.

## 6. Run the apps

In two terminals:

```powershell
npm run dev:api     # backend on http://localhost:4000
npm run dev:web     # frontend on http://localhost:5173
```

Open http://localhost:5173, enter a seeded passcode, and start reporting. Use
the owner passcode to reach the dashboard and **Manage forms**.

## 7. Run tests

```powershell
npm run test          # all
npm run test:api      # backend unit + integration
npm run test:web      # frontend unit + E2E-lite
```

## Troubleshooting

- **"Invalid environment configuration"** on API start: a required variable in
  `apps/api/.env` is missing or malformed. The error lists the offending keys.
- **401 on every request**: the session expired (8h TTL) or the passcode wasn't
  seeded. Re-run the seed and sign in again.
- **Empty team list after login as a team member**: that passcode only grants
  one team; owners see all teams.
- **Seed fails to provision identities**: the service-role key must be correct
  and the `auth` schema reachable; the seed uses Supabase Auth admin to create
  system identities for passcode sessions.
