-- ============================================================================
-- Deaf Association of Midsayap — Admin. Supabase / PostgreSQL schema
-- ============================================================================
-- Tables: profiles (officers), updates (news / events / announcements),
-- update_photos (galleries). Photos themselves live in the public
-- `update-photos` Storage bucket; update_photos stores the path + URL.
--
-- AUTH MODEL: Supabase Auth owns passwords. public.profiles is a PROFILE
-- table linked to auth.users by `profiles.id` (the Auth user id). The app
-- never stores passwords. New officers register in-app; their profile row
-- starts approved=false and an existing ADMIN approves them (see
-- supabase/INTEGRATION.md for the first-admin bootstrap).
--
-- Row Level Security (RLS) is ENABLED on every table:
-- - Anyone (anon) can READ published updates + their photos.
-- - Signed-in users can read everything.
-- - Only signed-in officers whose profile is approved can INSERT /
--   UPDATE / DELETE updates and photos.
-- - Only ADMINS can approve officers or change roles. A plain officer
--   can only edit their own name — they cannot approve themselves.
--
-- Run order for a fresh project: schema.sql -> seed.sql -> create the
-- first officer account (in-app registration) -> approve it with the
-- SQL snippet in supabase/INTEGRATION.md -> create the Storage bucket
-- policies are included below, so no dashboard step is needed for them.
-- ============================================================================

-- Enums ----------------------------------------------------------------------

create type update_type as enum ('news', 'event', 'announcement');
create type update_status as enum ('draft', 'published');
create type officer_role as enum ('officer', 'admin');

-- Tables ---------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role officer_role not null default 'officer',
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.updates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  type update_type not null,
  event_date date,
  venue text,
  body text not null,
  status update_status not null default 'draft',
  cover_photo_url text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.update_photos (
  id uuid primary key default gen_random_uuid(),
  update_id uuid not null references public.updates (id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Indexes --------------------------------------------------------------------

create index updates_event_date_idx on public.updates (event_date desc nulls last);
create index updates_status_idx on public.updates (status);
create index update_photos_update_idx on public.update_photos (update_id, sort_order);

-- updated_at trigger ----------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger updates_set_updated_at
  before update on public.updates
  for each row execute function public.set_updated_at();

-- RLS helpers -----------------------------------------------------------------
-- security-definer so they can read profiles while RLS is active, without
-- the caller needing direct SELECT on the table. No custom JWT claims.

create or replace function public.is_approved_officer()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and approved = true
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and approved = true and role = 'admin'
  );
$$;

-- RLS: profiles ---------------------------------------------------------------

alter table public.profiles enable row level security;

-- Any signed-in user can read officer profiles (names + approval state).
create policy profiles_select_authenticated
  on public.profiles for select
  to authenticated
  using (true);

-- A new officer inserts exactly their own profile row right after sign-up.
create policy profiles_insert_self
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

-- A plain officer may only edit their own name — approved and role must
-- stay exactly as they are, so nobody can approve themselves.
create policy profiles_update_self
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and approved = (select p.approved from public.profiles p where p.id = auth.uid())
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

-- Admins may change anything on any profile (approve, revoke, set role).
create policy profiles_update_admin
  on public.profiles for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- RLS: updates ----------------------------------------------------------------

alter table public.updates enable row level security;

-- Anyone can read published updates (this is what the public site uses).
create policy updates_select_published
  on public.updates for select
  to public
  using (status = 'published');

-- Signed-in users can read everything, including drafts.
create policy updates_select_authenticated
  on public.updates for select
  to authenticated
  using (true);

-- Only approved officers can write updates.
create policy updates_insert_approved
  on public.updates for insert
  to authenticated
  with check (public.is_approved_officer());

create policy updates_update_approved
  on public.updates for update
  to authenticated
  using (public.is_approved_officer())
  with check (public.is_approved_officer());

create policy updates_delete_approved
  on public.updates for delete
  to authenticated
  using (public.is_approved_officer());

-- RLS: update_photos ----------------------------------------------------------

alter table public.update_photos enable row level security;

-- Anyone can read photos of published updates.
create policy update_photos_select_published
  on public.update_photos for select
  to public
  using (
    exists (
      select 1 from public.updates
      where updates.id = update_photos.update_id
        and updates.status = 'published'
    )
  );

-- Signed-in users can read all photos, including drafts' galleries.
create policy update_photos_select_authenticated
  on public.update_photos for select
  to authenticated
  using (true);

-- Only approved officers can write photos.
create policy update_photos_insert_approved
  on public.update_photos for insert
  to authenticated
  with check (public.is_approved_officer());

create policy update_photos_update_approved
  on public.update_photos for update
  to authenticated
  using (public.is_approved_officer())
  with check (public.is_approved_officer());

create policy update_photos_delete_approved
  on public.update_photos for delete
  to authenticated
  using (public.is_approved_officer());

-- Storage: `update-photos` bucket -------------------------------------------
-- Public read (the public site renders these URLs); only approved
-- officers can upload / replace / delete. Run this in the SQL editor —
-- no dashboard step needed.

insert into storage.buckets (id, name, public)
values ('update-photos', 'update-photos', true)
on conflict (id) do nothing;

create policy "update-photos public read"
  on storage.objects for select
  to public
  using (bucket_id = 'update-photos');

create policy "update-photos upload by approved officers"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'update-photos'
    and public.is_approved_officer()
  );

create policy "update-photos update by approved officers"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'update-photos'
    and public.is_approved_officer()
  )
  with check (
    bucket_id = 'update-photos'
    and public.is_approved_officer()
  );

create policy "update-photos delete by approved officers"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'update-photos'
    and public.is_approved_officer()
  );
