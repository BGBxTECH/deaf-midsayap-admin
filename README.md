# Deaf Association of Midsayap — Admin

Officer admin dashboard for the Deaf Association of Midsayap. Officers
sign in and post news, events and photo galleries themselves — no more
sending updates to be pasted into the static site by hand.

- **Login** — Supabase Auth email/password. New officers register
  in-app; an existing admin approves them before they can sign in.
- **Dashboard** — real counts (published updates, drafts, photos,
  approved officers, pending approvals) and the most recent updates.
- **Updates** — list, filter, create, edit, delete. Fields: title,
  type (news / event / announcement), event date, venue, body, status
  (draft / published). Drafts are invisible on the public site.
- **Update detail** — photo gallery management: upload multiple
  photos, captions, reorder, set cover, delete.
- **Officers** — list of officer profiles, approve / revoke, change
  roles (admins only).

## Stack

Vue 3 + Vite + TypeScript + Tailwind CSS v4, Supabase (Postgres +
Auth + Storage) with a clearly labelled localStorage **demo mode**
when Supabase is not configured. Green + gold branding from the
association seal, matching the public site
([deaf-association-midsayap.vercel.app](https://deaf-association-midsayap.vercel.app/)).

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

## Live project

- **Supabase project:** `deaf-midsayap` — Singapore (`ap-southeast-1`),
  Free plan, status Healthy, ref `bbrsdcpqyoiskpjuusub`
- **Project URL:** https://bbrsdcpqyoiskpjuusub.supabase.co
- **Account:** `bingilbrent@gmail.com` (GitHub OAuth), org "Deaf
  Association of Midsayap"
- **Local `.env`** already holds `VITE_SUPABASE_URL` +
  `VITE_SUPABASE_ANON_KEY` (legacy JWT format, matching the KCFE
  pattern). The file is mode `0600` and gitignored — never commit it,
  never paste the keys into docs or chat. Connection verified
  2026-12-10: auth handshake ok, and the data query returns
  "table does not exist" (expected — see below).
- **Still to do in the Supabase dashboard** (the parent's next step):
  run `supabase/schema.sql`, then `supabase/seed.sql` in the SQL
  editor; turn OFF "Confirm email"; register the first officer in-app
  and approve them with the SQL in
  [`supabase/INTEGRATION.md`](supabase/INTEGRATION.md) §4. Re-run
  `node scripts/check-live.mjs` after that — it reports the tables as
  readable once the schema is live.

Without env vars the app runs in **demo mode**: sign in with the demo
account from the login page (Demo Officer, role admin) and try
everything — data is stored in this browser only. Use "Reset demo
data" on the Dashboard to re-seed the 6 live updates.

To connect a different backend, copy `.env.example` to `.env` and
fill in `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (anon key only
— never the service_role key), then follow
[`supabase/INTEGRATION.md`](supabase/INTEGRATION.md).

## Checks

```bash
npm run build      # production build (vite)
npm run typecheck  # tsc --noEmit over the TypeScript sources
npm run smoke      # demo data-layer smoke test (seed, CRUD, approval)
node scripts/check-live.mjs  # verify the live Supabase connection (reads .env, never prints the key)
npm run preview    # serve the production build locally
```

## Project layout

```
src/
  main.ts            App bootstrap (Pinia + router + auth init)
  App.vue            Router outlet + toast
  style.css          Tailwind v4 theme (green + gold)
  lib/supabase.ts    Supabase client, created only when configured
  lib/demo.ts        Demo-mode data layer (localStorage, seeded)
  lib/data.ts        One data API: Supabase when live, demo otherwise
  stores/auth.ts     Pinia auth store (login / register / logout)
  stores/toast.ts    Toast messages
  router/index.ts    Routes + auth guard
  components/AppShell.vue   Sidebar layout, Demo/Live badge
  views/             Login, Dashboard, Updates, UpdateForm,
                     UpdateDetail, Officers
supabase/
  schema.sql         profiles / updates / update_photos + RLS + bucket
  seed.sql           The 6 updates already live on the public site
  INTEGRATION.md     Exact Supabase setup steps
  API.md             PostgREST / Auth / Storage endpoints + curl examples
```

## Honest notes

- No contact details, officer names, dates or statistics are invented
  anywhere in this app. The seed contains only the 6 updates already
  published on the public site, and zero officers — the first officer
  registers in-app.
- Demo mode is demo mode: its password hashing is a toy hash, its
  data lives in one browser, and its 1 MB photo cap exists because
  localStorage is small. Live mode uses Supabase Auth + Storage and
  has none of these limits.
- The public site is still static with embedded updates. Switching it
  to read published updates from Supabase is a separate task — the
  public read endpoints are already documented in `supabase/API.md`.
