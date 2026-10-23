# Adyapan Daily Team Reporting System

A production-ready internal reporting product for Adyapan Edutech. Teams submit
daily Login (Morning) and Logout (EOD) reports through team-specific,
owner-configurable forms. Owners/managers get a protected dashboard with live
metrics, filtering, exports and revision history.

- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Backend:** Node.js + Express + TypeScript
- **Database/Auth:** Supabase PostgreSQL with Row Level Security
- **Validation:** Zod (client + server) plus a shared answer-validation engine
- **Target domain:** https://report.adyapan.com

## Monorepo layout

```
report-adyapan/
  apps/
    web/            # React frontend (Vite)
    api/            # Express backend (TypeScript, ESM)
  supabase/
    migrations/     # Versioned SQL migrations
    seed.sql        # Idempotent team seed
  docs/
    setup.md        # Local setup + Supabase project setup
    deployment.md   # Vercel / Render / DNS / verification
    security.md     # Security checklist + known limitations
  .env.example      # Placeholder env reference
```

## Prerequisites

- Node.js >= 18.18 (tested on Node 25)
- A Supabase project (free tier is fine)
- npm (workspaces)

## Quick start (local)

```powershell
# 1. Install all workspace dependencies
npm install

# 2. Configure environment
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
# then edit both files with your Supabase values

# 3. Apply database migrations + seed (one command, uses DATABASE_URL)
#    Creates all tables + RLS, seeds 14 teams and every team's forms:
npm run db:setup --workspace apps/api

# 4. Run the apps (two terminals)
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:5173
```

Full step-by-step instructions, including creating owner/team passcodes, are in
[`docs/setup.md`](docs/setup.md).

## Scripts (run from repo root)

| Command | Description |
| --- | --- |
| `npm run dev:api` | Start the backend in watch mode |
| `npm run dev:web` | Start the Vite dev server |
| `npm run build` | Build backend then frontend |
| `npm run build:api` / `npm run build:web` | Build a single app |
| `npm run test` | Run all tests (api + web) |
| `npm run test:api` / `npm run test:web` | Run a single test suite |
| `npm run db:setup --workspace apps/api` | Run migrations + seed teams and all team forms (uses `DATABASE_URL`) |
| `npm run migrate --workspace apps/api` | Apply SQL migrations + team seed only |
| `npm run seed:db --workspace apps/api` | Seed templates/questions over `DATABASE_URL` (no API keys needed) |
| `npm run seed --workspace apps/api` | Seed via Supabase-JS incl. passcode auth identities (needs service-role key) |

## Application flow

1. **Secure access** — enter a team or owner passcode. The server verifies the
   hashed passcode and issues a short-lived session token. Passcodes are never
   stored in plain text and never shipped to the browser.
2. **Select team** — authorized teams are shown as keyboard-accessible cards.
3. **Choose report** — Login (Morning) or Logout (EOD).
4. **Fill the form** — questions are rendered dynamically from the team's active
   template. Validation runs on client and server.
5. **Dashboard** (owner/admin) — live metrics, filters, table, exports,
   revision history, missing-report tracking.

## Teams seeded

TEAM Manpreet, TEAM Prabhjot, TEAM Harry, TEAM Vineeth, TEAM Priyanshu,
TEAM Shreyashi, TEAM Hustlers, TEAM Azad, TEAM Anurag, TEAM Hemant, HR Team,
Postsales and Ops, Tech Team, and "I'm a Manager".

Sales-style teams share the Sales morning/EOD schema; HR, Tech and Manager have
dedicated schemas; the rest use a configurable generic schema. Every team's form
is fully editable from **Manage forms** without code changes.

## API overview

```
POST   /api/auth/passcode             Exchange passcode -> session
GET    /api/auth/me                   Current principal
GET    /api/teams                     Authorized teams
GET    /api/teams/:teamId/templates   Active templates for a team
GET    /api/reports                   List (filter/paginate/search)
GET    /api/reports/:reportId         Report + revision history
POST   /api/reports                   Submit (or revise with allowRevision)
PATCH  /api/reports/:reportId         Revise
GET    /api/dashboard/summary         Metrics (owner/admin)
GET    /api/dashboard/team-status     Team-wise status (owner/admin)
GET    /api/exports/reports           CSV export (owner/admin)
GET    /api/admin/templates/:id       Template detail (owner/admin)
POST   /api/admin/templates           Create template (owner/admin)
PATCH  /api/admin/templates/:id       Update template (owner/admin)
POST   /api/admin/teams               Create team (owner/admin)
PATCH  /api/admin/teams/:teamId       Update team (owner/admin)
GET    /health, /api/health           Health check (unauthenticated)
```

## Documentation

- [Local setup & Supabase setup](docs/setup.md)
- [Deployment & DNS](docs/deployment.md)
- [Security checklist & known limitations](docs/security.md)

## Status

The application is fully implemented and builds/tests green locally. What still
requires **external configuration** before it is "live":

- A real Supabase project + its keys in `apps/api/.env` and `apps/web/.env`.
- Running the migrations + seed against that project.
- Creating owner/team passcodes (via seed env vars).
- Hosting (Vercel + Render/Railway) and DNS for `report.adyapan.com`.

The domain is **not** live until DNS, hosting and production verification are
completed — see `docs/deployment.md`.
