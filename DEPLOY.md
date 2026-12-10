# Deaf Association of Midsayap — Admin. Deploy to Vercel

Do this once the production build passes locally (`npm run build`).

## 1. Vercel project settings (exact values)

| Setting | Value |
|---|---|
| Framework preset | **Vite** |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm install --ignore-scripts` |
| Node.js version | 20 (any LTS; the repo builds on Node 24 locally) |
| Root directory | repository root (where `package.json` and `vercel.json` live) |

These are already encoded in `vercel.json` (SPA rewrites to `/index.html`
included), so importing the repo with the Vite preset is enough — verify
the four values above match before the first deploy.

## 2. Environment variables

The deployed admin works **without** any of these — but only in
**demo mode** (localStorage data, clearly labelled "Demo mode" in the
UI). For live data, set both in Vercel → Project → Settings →
Environment Variables (Production):

| Variable | Value (from Supabase → Settings → API) |
|---|---|
| `VITE_SUPABASE_URL` | `https://bbrsdcpqyoiskpjuusub.supabase.co` (project `deaf-midsayap`) |
| `VITE_SUPABASE_ANON_KEY` | `anon` / `public` key — **never** the service_role key |

The same two values are already in the local `.env` (mode `0600`,
gitignored). Copy them from there into Vercel — never paste them into
docs, chat, or any file that ships to the repo. The publishable
(`sb_publishable_…`) and legacy JWT formats are the same key; the app
uses the legacy JWT format, matching the KCFE pattern.

## 3. Supabase project setup (before going live)

Follow `supabase/INTEGRATION.md` exactly:

1. Create the Supabase project.
2. Run `supabase/schema.sql`, then `supabase/seed.sql` in the SQL editor.
3. Turn **OFF** "Confirm email" (Authentication → Providers → Email).
4. Register the first officer in-app, then approve them with the SQL
   snippet in INTEGRATION.md §4 (they become the first admin).

## 4. Deploy steps

1. Push this repo to GitHub (create the repo in the browser first — the
   GitHub App cannot create personal repos; same as the public site).
2. Vercel → Add New → Project → import the repo.
3. Confirm the settings in §1 (they come from `vercel.json`).
4. Add the environment variables from §2 (or skip for a demo-mode deploy).
5. Deploy. Vercel runs install → build → serves `dist/`.
6. Verify:
   - `https://<project>.vercel.app/` loads the Login page.
   - In demo mode: use the demo account (button on the login page) and
     check the Dashboard shows 6 published updates.
   - With live env vars: the "Demo mode" badge is **gone**, the top bar
     shows **"Live"**, and signing in with the approved first officer
     shows 6 published updates from Supabase.
   - Hard-refresh (Ctrl/Cmd+Shift+R) if an old cached copy shows.

## 5. Redeploys

Every push to the connected branch redeploys automatically.
Environment variable changes require a redeploy (Vercel → Deployments
→ ⋯ → Redeploy).

## 6. Pre-deploy checklist (all verified locally before handoff)

- [ ] `npm install` succeeds
- [ ] `npm run build` passes (no errors; chunk-size warning only)
- [ ] `npm run typecheck` passes
- [ ] `npm run smoke` passes (demo data layer: seed, CRUD, approval)
- [ ] `npm run preview` serves the app; Login page renders (HTTP 200)
- [ ] Demo login works; Dashboard shows the 6 seeded updates
- [ ] No secrets in the repo (`.env` absent, `.env.example` only)
- [ ] `vercel.json` present with SPA rewrites
