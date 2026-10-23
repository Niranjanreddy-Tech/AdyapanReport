# Deployment & DNS

Frontend → Vercel. Backend → Render (or Railway). Database/Auth → Supabase.
Target domain: `https://report.adyapan.com`.

> Do not claim the domain is live until DNS, hosting and production
> verification (final section) are all complete.

## 1. Supabase (production)

1. Use a dedicated production Supabase project (separate from local/dev).
2. Apply migrations in order and run the seed (see `docs/setup.md`).
3. Collect production keys: `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`.

## 2. Backend on Render

Create a new **Web Service** from this repo.

- **Root directory:** `apps/api`
- **Build command:** `npm install && npm run build`
- **Start command:** `npm run start`
- **Health check path:** `/health`
- **Node version:** 18+ (set `NODE_VERSION` if needed)

Environment variables (Render dashboard → Environment):

```
NODE_ENV=production
PORT=10000                      # Render injects PORT; our config respects it
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
SUPABASE_ANON_KEY=...
SUPABASE_JWT_SECRET=...
PASSCODE_PEPPER=...
SESSION_SECRET=...
CORS_ORIGINS=https://report.adyapan.com
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=300
```

> On Railway the steps are equivalent: set the service root to `apps/api`,
> build with `npm install && npm run build`, start with `npm run start`, and add
> the same environment variables.

Note the backend's public URL, e.g. `https://adyapan-api.onrender.com`.

### Optional: custom API domain

If you want the API on `https://api.report.adyapan.com`:

1. In Render → Settings → Custom Domains, add `api.report.adyapan.com`.
2. Create a DNS `CNAME` record `api.report` → your Render service hostname.
3. Update the frontend `VITE_API_BASE_URL` to the custom API domain.
4. Add the custom API domain to backend `CORS_ORIGINS` only if it serves the
   frontend; otherwise keep `CORS_ORIGINS` pointed at the frontend origin.

## 3. Frontend on Vercel

Import the repo in Vercel.

- **Root directory:** `apps/web`
- **Framework preset:** Vite
- **Build command:** `npm install && npm run build`
- **Output directory:** `dist`

Environment variables (Vercel → Settings → Environment Variables):

```
VITE_API_BASE_URL=https://adyapan-api.onrender.com   # or custom API domain
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

SPA routing: add `apps/web/vercel.json` (already safe to include) so deep links
resolve to `index.html`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

## 4. DNS for report.adyapan.com

At your DNS provider for `adyapan.com`:

1. Add the domain `report.adyapan.com` in Vercel → Project → Domains.
2. Create the record Vercel asks for, typically one of:
   - `CNAME` `report` → `cname.vercel-dns.com`, or
   - the `A`/`ALIAS` record Vercel displays for apex-style setups.
3. Wait for DNS propagation and Vercel's automatic TLS certificate to issue.

## 5. Production environment variable checklist

Backend (Render/Railway):

- [ ] `NODE_ENV=production`
- [ ] `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`
- [ ] `PASSCODE_PEPPER`, `SESSION_SECRET` (long, random, unique per environment)
- [ ] `CORS_ORIGINS=https://report.adyapan.com` (+ custom API domain if used)
- [ ] rate-limit values appropriate for traffic

Frontend (Vercel):

- [ ] `VITE_API_BASE_URL` points at the deployed backend
- [ ] `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- [ ] No secrets present (only `VITE_`-prefixed, non-sensitive values)

## 6. Build & start commands reference

| App | Build | Start |
| --- | --- | --- |
| Backend | `npm install && npm run build` | `npm run start` |
| Frontend | `npm install && npm run build` | static (`dist/`) served by Vercel |

## 7. Deployment verification checklist

1. [ ] `GET https://<backend>/health` returns `{ "status": "ok" }`.
2. [ ] Frontend loads at `https://report.adyapan.com`.
3. [ ] Passcode login succeeds and issues a session.
4. [ ] Team list shows only authorized teams.
5. [ ] Submitting a morning and an EOD report persists to Supabase (verify rows
       in the `reports` table).
6. [ ] Duplicate submission for same team/date/type is blocked; revision works.
7. [ ] Owner passcode reaches the dashboard; metrics reflect real rows.
8. [ ] CSV export downloads and opens in Excel.
9. [ ] Unauthorized team access and non-owner dashboard access are rejected.
10. [ ] CORS: browser requests from the production origin succeed; others fail.
11. [ ] No service-role key, passcode, or secret appears in the frontend bundle
        (inspect `dist/assets/*.js`).
