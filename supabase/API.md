# Deaf Association of Midsayap — Admin. API reference

Everything the admin (and later the public site) uses is Supabase's
built-in API — no custom server. Base URL is the project URL, e.g.
`https://abcdefghijklm.supabase.co`. Replace `<PROJECT_URL>` and
`<ANON_KEY>` with your real values from Supabase → Settings → API.
**Never use the `service_role` key from a browser.**

All examples below use `curl`. In the app itself, `@supabase/supabase-js`
makes the same calls (see `src/lib/data.ts`).

## Auth — Supabase Auth

Base: `<PROJECT_URL>/auth/v1`

### Log in (email + password)

```bash
curl -X POST '<PROJECT_URL>/auth/v1/token?grant_type=password' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Content-Type: application/json' \
  -d '{"email":"officer@example.com","password":"<PASSWORD>"}'
```

Response: `{ "access_token": "<JWT>", "user": { "id": "<uuid>", ... } }`.
Use the `access_token` as `Authorization: Bearer <JWT>` on the calls
below. The admin stores it via the Supabase JS client's session.

### Register a new officer

```bash
curl -X POST '<PROJECT_URL>/auth/v1/signup' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Content-Type: application/json' \
  -d '{"email":"newofficer@example.com","password":"<PASSWORD>"}'
```

Then the app inserts the profile row (approved=false) — see
`POST /rest/v1/profiles`. The account cannot sign in until an admin
approves it.

### Sign out

```bash
curl -X POST '<PROJECT_URL>/auth/v1/logout' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>'
```

## Data — PostgREST

Base: `<PROJECT_URL>/rest/v1`. Every request needs the `apikey` header
(the anon key). Writes also need `Authorization: Bearer <JWT>` and
`Prefer: return=representation` to get the changed row back.

### Public reads (what the public site will use — no login needed)

```bash
# All published updates, newest event first
curl '<PROJECT_URL>/rest/v1/updates?status=eq.published&order=event_date.desc.nullslast,created_at.desc' \
  -H 'apikey: <ANON_KEY>'

# One update
curl '<PROJECT_URL>/rest/v1/updates?id=eq.<UPDATE_ID>' \
  -H 'apikey: <ANON_KEY>'

# Photos of one update, in gallery order
curl '<PROJECT_URL>/rest/v1/update_photos?update_id=eq.<UPDATE_ID>&order=sort_order' \
  -H 'apikey: <ANON_KEY>'
```

RLS enforces this: anon callers only ever see `status = 'published'`
rows (and photos of published updates). Drafts are invisible to them.

### Officer reads (signed in)

```bash
# All updates including drafts
curl '<PROJECT_URL>/rest/v1/updates?order=event_date.desc.nullslast,created_at.desc' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>'

# All officer profiles
curl '<PROJECT_URL>/rest/v1/profiles?order=created_at' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>'
```

### Create an update (approved officer only)

```bash
curl -X POST '<PROJECT_URL>/rest/v1/updates' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>' \
  -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d '{"title":"New FSL Workshop","type":"event","event_date":"2027-01-15","venue":"Midsayap Municipal Plaza","body":"Details…","status":"draft","created_by":"<YOUR_PROFILE_UUID>"}'
```

### Update / publish an update

```bash
curl -X PATCH '<PROJECT_URL>/rest/v1/updates?id=eq.<UPDATE_ID>' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>' \
  -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d '{"status":"published"}'
```

### Delete an update (its photos rows cascade; files must be removed from Storage separately)

```bash
curl -X DELETE '<PROJECT_URL>/rest/v1/updates?id=eq.<UPDATE_ID>' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>'
```

### Add a photo row (after uploading the file — see Storage)

```bash
curl -X POST '<PROJECT_URL>/rest/v1/update_photos' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>' \
  -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d '{"update_id":"<UPDATE_ID>","storage_path":"<UPDATE_ID>/<UUID>-photo.jpg","public_url":"<PUBLIC_URL>","caption":"Members on stage","sort_order":0}'
```

### Approve an officer (admin only)

```bash
curl -X PATCH '<PROJECT_URL>/rest/v1/profiles?id=eq.<PROFILE_UUID>' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>' \
  -H 'Content-Type: application/json' \
  -H 'Prefer: return=representation' \
  -d '{"approved":true}'
```

A plain officer calling this gets a 403 from RLS — approval is
admin-only by design.

## Storage — photos

Bucket: `update-photos` (public). Object path convention:
`<update_id>/<uuid>-<original-filename>`.

### Upload a photo (approved officer only)

```bash
curl -X POST '<PROJECT_URL>/storage/v1/object/update-photos/<UPDATE_ID>/<UUID>-photo.jpg' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>' \
  -H 'Content-Type: image/jpeg' \
  --data-binary @photo.jpg
```

### Public URL of a photo (no auth needed)

```
<PROJECT_URL>/storage/v1/object/public/update-photos/<UPDATE_ID>/<UUID>-photo.jpg
```

This is the URL stored in `update_photos.public_url` and rendered by
the public site.

### Delete a photo file

```bash
curl -X DELETE '<PROJECT_URL>/storage/v1/object/update-photos/<UPDATE_ID>/<UUID>-photo.jpg' \
  -H 'apikey: <ANON_KEY>' \
  -H 'Authorization: Bearer <JWT>'
```

## Error model

- `401` — missing/expired JWT (sign in again).
- `403` — RLS denied the action (e.g. unapproved officer writing,
  plain officer approving, anon reading a draft).
- `409` — unique violation (e.g. registering an email twice).
- PostgREST returns errors as JSON: `{ "code": "...", "message": "..." }`.
