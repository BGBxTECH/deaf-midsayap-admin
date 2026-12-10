// Deaf Association of Midsayap — Admin. Data layer.
//
// One API for the views. When Supabase is configured it talks to
// PostgREST + Storage + Auth through @supabase/supabase-js; otherwise
// it delegates to the localStorage demo layer (src/lib/demo.ts).
// The views never need to know which mode is active.
//
// Live-mode notes:
// - Reads of published updates/photos are public (anon key); writes
//   require a signed-in, approved officer — enforced by RLS, not just
//   by this code. The anon key is safe to ship; the service_role key
//   is never used anywhere in this app.
// - Photo uploads go to the public `update-photos` Storage bucket at
//   `<update_id>/<uuid>-<filename>`; the stored public URL is what the
//   public site will render.

import { supabase, supabaseConfigured } from './supabase'
import * as demo from './demo'
import type {
  OfficerRole,
  Profile,
  SessionUser,
  Update,
  UpdateInput,
  UpdatePhoto,
} from '../types/index'

export const isLiveMode = supabaseConfigured

function liveClient() {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

function errMessage(e: unknown): Error {
  if (e instanceof Error) return e
  if (e && typeof e === 'object' && 'message' in e) {
    return new Error(String((e as { message: unknown }).message))
  }
  return new Error('Something went wrong. Please try again.')
}

// ---------------------------------------------------------------------------
// Updates
// ---------------------------------------------------------------------------

export async function listUpdates(): Promise<Update[]> {
  if (!supabaseConfigured) return demo.demoListUpdates()
  const { data, error } = await liveClient()
    .from('updates')
    .select('*')
    .order('event_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
  if (error) throw errMessage(error)
  return (data ?? []) as Update[]
}

export async function getUpdate(id: string): Promise<Update | null> {
  if (!supabaseConfigured) return demo.demoGetUpdate(id)
  const { data, error } = await liveClient()
    .from('updates')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw errMessage(error)
  return (data as Update | null) ?? null
}

export async function createUpdate(
  input: UpdateInput,
  createdBy: string,
): Promise<Update> {
  if (!supabaseConfigured) return demo.demoCreateUpdate(input, createdBy)
  const { data, error } = await liveClient()
    .from('updates')
    .insert({ ...input, created_by: createdBy })
    .select()
    .single()
  if (error) throw errMessage(error)
  return data as Update
}

export async function updateUpdate(
  id: string,
  patch: Partial<UpdateInput>,
): Promise<Update> {
  if (!supabaseConfigured) return demo.demoUpdateUpdate(id, patch)
  const { data, error } = await liveClient()
    .from('updates')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single()
  if (error) throw errMessage(error)
  return data as Update
}

export async function deleteUpdate(id: string): Promise<void> {
  if (!supabaseConfigured) return demo.demoDeleteUpdate(id)
  // Delete the update's photos from Storage first (best effort), then
  // the rows (update_photos rows are removed by the FK cascade), then
  // the update itself.
  const { data: photos } = await liveClient()
    .from('update_photos')
    .select('storage_path')
    .eq('update_id', id)
  const paths = (photos ?? []).map((p) => p.storage_path as string)
  if (paths.length > 0) {
    await liveClient().storage.from('update-photos').remove(paths)
  }
  const { error } = await liveClient().from('updates').delete().eq('id', id)
  if (error) throw errMessage(error)
}

export async function setCoverPhoto(
  updateId: string,
  photoId: string,
): Promise<Update> {
  if (!supabaseConfigured) return demo.demoSetCover(updateId, photoId)
  const photo = await getPhoto(photoId)
  if (!photo || photo.update_id !== updateId) {
    throw new Error('Photo not found.')
  }
  const { data, error } = await liveClient()
    .from('updates')
    .update({
      cover_photo_url: photo.public_url,
      updated_at: new Date().toISOString(),
    })
    .eq('id', updateId)
    .select()
    .single()
  if (error) throw errMessage(error)
  return data as Update
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

export async function listPhotos(updateId: string): Promise<UpdatePhoto[]> {
  if (!supabaseConfigured) return demo.demoListPhotos(updateId)
  const { data, error } = await liveClient()
    .from('update_photos')
    .select('*')
    .eq('update_id', updateId)
    .order('sort_order', { ascending: true })
  if (error) throw errMessage(error)
  return (data ?? []) as UpdatePhoto[]
}

export async function getPhoto(id: string): Promise<UpdatePhoto | null> {
  if (!supabaseConfigured) {
    const state = demo.loadDemoState()
    return state.photos.find((p) => p.id === id) ?? null
  }
  const { data, error } = await liveClient()
    .from('update_photos')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw errMessage(error)
  return (data as UpdatePhoto | null) ?? null
}

/** Upload one photo file for an update and return the created row. */
export async function uploadPhoto(
  updateId: string,
  file: File,
  caption: string,
): Promise<UpdatePhoto> {
  if (!supabaseConfigured) {
    const dataUrl = await demo.demoReadPhotoFile(file)
    return demo.demoAddPhoto(updateId, dataUrl, caption, file.name)
  }
  const client = liveClient()
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.')
  }
  const safeName = file.name.replace(/[^A-Za-z0-9._-]+/g, '-')
  const path =
    updateId +
    '/' +
    crypto.randomUUID() +
    '-' +
    safeName
  const { error: uploadError } = await client.storage
    .from('update-photos')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (uploadError) throw errMessage(uploadError)
  const { data: urlData } = client.storage
    .from('update-photos')
    .getPublicUrl(path)
  const existing = await listPhotos(updateId)
  const { data, error } = await client
    .from('update_photos')
    .insert({
      update_id: updateId,
      storage_path: path,
      public_url: urlData.publicUrl,
      caption: caption.trim() || null,
      sort_order: existing.length,
    })
    .select()
    .single()
  if (error) {
    // Roll back the orphaned file so Storage does not fill with junk.
    await client.storage.from('update-photos').remove([path])
    throw errMessage(error)
  }
  return data as UpdatePhoto
}

export async function updatePhotoCaption(
  id: string,
  caption: string,
): Promise<UpdatePhoto> {
  if (!supabaseConfigured) {
    return demo.demoUpdatePhoto(id, { caption })
  }
  const { data, error } = await liveClient()
    .from('update_photos')
    .update({ caption: caption.trim() || null })
    .eq('id', id)
    .select()
    .single()
  if (error) throw errMessage(error)
  return data as UpdatePhoto
}

export async function deletePhoto(id: string): Promise<void> {
  if (!supabaseConfigured) return demo.demoDeletePhoto(id)
  const photo = await getPhoto(id)
  if (!photo) return
  const client = liveClient()
  const { error } = await client.from('update_photos').delete().eq('id', id)
  if (error) throw errMessage(error)
  await client.storage.from('update-photos').remove([photo.storage_path])
  // If it was the cover, clear the cover on the update.
  const update = await getUpdate(photo.update_id)
  if (update && update.cover_photo_url === photo.public_url) {
    await client
      .from('updates')
      .update({ cover_photo_url: null })
      .eq('id', photo.update_id)
  }
}

export async function reorderPhotos(
  updateId: string,
  orderedIds: string[],
): Promise<void> {
  if (!supabaseConfigured) return demo.demoReorderPhotos(updateId, orderedIds)
  const client = liveClient()
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await client
      .from('update_photos')
      .update({ sort_order: i })
      .eq('id', orderedIds[i])
      .eq('update_id', updateId)
    if (error) throw errMessage(error)
  }
}

// ---------------------------------------------------------------------------
// Officers (profiles)
// ---------------------------------------------------------------------------

export async function listProfiles(): Promise<Profile[]> {
  if (!supabaseConfigured) return demo.demoListProfiles()
  const { data, error } = await liveClient()
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true })
  if (error) throw errMessage(error)
  return (data ?? []) as Profile[]
}

export async function setProfileApproved(
  id: string,
  approved: boolean,
): Promise<Profile> {
  if (!supabaseConfigured) return demo.demoSetApproved(id, approved)
  const { data, error } = await liveClient()
    .from('profiles')
    .update({ approved })
    .eq('id', id)
    .select()
    .single()
  if (error) throw errMessage(error)
  return data as Profile
}

export async function setProfileRole(
  id: string,
  role: OfficerRole,
): Promise<Profile> {
  if (!supabaseConfigured) return demo.demoSetRole(id, role)
  const { data, error } = await liveClient()
    .from('profiles')
    .update({ role })
    .eq('id', id)
    .select()
    .single()
  if (error) throw errMessage(error)
  return data as Profile
}

// ---------------------------------------------------------------------------
// Auth helpers (used by the auth store)
// ---------------------------------------------------------------------------

export interface AuthResult {
  user: SessionUser
  message?: string
}

export async function authLogin(email: string, password: string): Promise<AuthResult> {
  if (!supabaseConfigured) {
    return { user: demo.demoLogin(email, password) }
  }
  const client = liveClient()
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  })
  if (error) throw errMessage(error)
  if (!data.user) throw new Error('Login failed. Please try again.')
  const profile = await fetchOwnProfile(data.user.id)
  if (!profile) {
    throw new Error(
      'Your sign-in worked but no officer profile was found. Ask an officer to link your account.',
    )
  }
  if (!profile.approved) {
    throw new Error(
      'Your account is awaiting approval by an officer. Please check back later.',
    )
  }
  return {
    user: {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name,
      role: profile.role,
      approved: profile.approved,
    },
  }
}

export async function authRegister(
  fullName: string,
  email: string,
  password: string,
): Promise<AuthResult> {
  if (!supabaseConfigured) {
    return demo.demoRegister(fullName, email, password)
  }
  const client = liveClient()
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
  })
  if (error) throw errMessage(error)
  if (!data.user) {
    throw new Error('Registration failed. Please try again.')
  }
  // Create the officer profile row (approved=false). RLS allows an
  // authenticated user to insert their own profile row.
  const { error: profileError } = await client.from('profiles').insert({
    id: data.user.id,
    email: email.trim().toLowerCase(),
    full_name: fullName.trim(),
    role: 'officer',
    approved: false,
  })
  if (profileError) throw errMessage(profileError)
  // Sign the new account out again: it is not approved yet, so it must
  // not hold an active session that looks signed in.
  await client.auth.signOut()
  return {
    user: {
      id: data.user.id,
      email: email.trim().toLowerCase(),
      full_name: fullName.trim(),
      role: 'officer',
      approved: false,
    },
    message:
      'Account created. An existing officer needs to approve it before you can sign in.',
  }
}

export async function authLogout(): Promise<void> {
  if (!supabaseConfigured) return
  await liveClient().auth.signOut()
}

/** Fetch the signed-in user's own profile row (live mode). */
export async function fetchOwnProfile(userId: string): Promise<Profile | null> {
  if (!supabaseConfigured) return demo.demoGetProfile(userId)
  const { data, error } = await liveClient()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw errMessage(error)
  return (data as Profile | null) ?? null
}

/** Restore a session on app start (live mode). Returns null when signed out. */
export async function restoreSession(): Promise<SessionUser | null> {
  if (!supabaseConfigured) return null
  const { data } = await liveClient().auth.getSession()
  const authUser = data.session?.user
  if (!authUser) return null
  const profile = await fetchOwnProfile(authUser.id)
  if (!profile || !profile.approved) return null
  return {
    id: profile.id,
    email: profile.email,
    full_name: profile.full_name,
    role: profile.role,
    approved: profile.approved,
  }
}
