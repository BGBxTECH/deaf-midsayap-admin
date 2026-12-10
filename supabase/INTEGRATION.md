# Deaf Association of Midsayap — Admin. Supabase setup

Follow these steps once. The admin works without them — but only in
**demo mode** (localStorage data in one browser, clearly labelled in the
UI). Nothing below puts a real secret in git.

## 1. Create the Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in with the
   `bingilbrent@gmail.com` account (GitHub OAuth, BGBxTECH account).
   The live project is `deaf-midsayap` (Singapore, `ap-southeast-1`),
   Project URL `https://bbrsdcpqyoiskpjuusub.supabase.co`, in the
   "Deaf Association of Midsayap" organization. (Do NOT use the
   `bgbxtech@gmail.com` account — it already holds the hrms and kcfe
   projects and cannot create more free projects.)

## 2. Run the SQL files (in this order)

Supabase dashboard → **SQL Editor** → New query:

1. Paste the whole of `supabase/schema.sql` and run it. This creates
   `profiles`, `updates`, `update_photos`, the RLS policies, the
   `updated_at` trigger, and the public `update-photos` Storage bucket
   with its policies.
2. Paste the whole of `supabase/seed.sql` and run it. This inserts the
   6 updates already live on the public site, as published rows
   (metadata only — no photos). No officers are seeded.

Verify: **Table Editor** should show 3 tables; `updates` should have
6 rows.

## 3. Auth settings — turn OFF "Confirm email"

Dashboard → **Authentication** → **Providers** → **Email** → turn
**OFF** "Confirm email". This is an internal officers-only app: with
confirmation on, a new officer cannot sign in until they click a link
in their email, which blocks the approval flow. (The register screen
tells them their account needs approval either way.)

Leave everything else at the defaults. Do **not** enable any social
provider.

## 4. Create the first officer account (the bootstrap)

There are zero officers in the seed, so nobody can approve the first
one yet. Do this once:

1. Open the deployed admin login page (or `http://localhost:3000` in
   local dev) and **Register** with the first officer's real name and
   email, and a password of at least 6 characters.
2. The page will say the account needs approval — that is expected.
3. In the Supabase **SQL Editor**, run this, replacing the email with
   the one just registered:

   ```sql
   update public.profiles
   set approved = true, role = 'admin'
   where email = 'first-officer@example.com';
   ```

   It should report 1 row updated.
4. That officer can now sign in. From here on, approvals happen in the
   app: **Officers** page → Approve (admins only).

If the first officer ever loses access, repeat step 3 for another
email, or use **Authentication → Users** in the dashboard to reset
their password.

## 5. Set the Vercel environment variables

Supabase dashboard → **Settings** → **API**. Copy:

| Vercel variable | Supabase value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL (e.g. `https://abcdefghijklm.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | `anon` / `public` key |

Set them in Vercel → Project → Settings → Environment Variables
(Production) and redeploy. **Never use the `service_role` key here**
— the anon key is enough, and RLS enforces who can write.

## 6. Verify the live connection

1. Open the deployed admin. The **"Demo mode"** badge must be **gone**;
   the top bar shows **"Live"** instead.
2. Sign in with the approved first officer. The Dashboard should show
   **6 published updates, 0 drafts, 0 photos, 1 approved officer**.
3. Create a draft update, then publish it, then delete it — each change
   is a real row in Supabase (check **Table Editor → updates**).
4. Upload a photo to an update — it should appear in **Storage →
   update-photos** and in the update's gallery.

## 7. What the public site will use (later step)

The public site (`deaf-association-midsayap.vercel.app`) is still a
static site with embedded updates. When it is switched to read from
Supabase, it only needs the same two env vars and the public read
endpoints in `supabase/API.md` — no login, no writes. That switch is a
separate task; the admin works fully before it happens.
