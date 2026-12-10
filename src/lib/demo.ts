// Deaf Association of Midsayap — Admin. Demo-mode data layer.
//
// Used ONLY when Supabase is not configured (VITE_SUPABASE_URL /
// VITE_SUPABASE_ANON_KEY missing). All data lives in localStorage under
// the key below, in this browser only. The UI labels this "Demo mode"
// everywhere it matters, and nothing here is ever sent anywhere.
//
// Seeds the 6 real updates already live on the public site (metadata
// only — title, type, event date, venue, body from the facts supplied;
// NO photos, NO invented content). Zero officers are seeded except one
// clearly labelled demo account so the approval flow can be tried:
//   Demo Officer — demo@deaf-midsayap.local / demo1234 (role: admin)
// New registrations start unapproved, exactly like the live flow.
//
// Passwords here are stored as a djb2 hash — this is NOT real security,
// it only avoids plaintext in localStorage. Demo only; Supabase Auth
// owns passwords in live mode.
//
// The storage backend is an injectable in-memory map when localStorage
// is unavailable (Node smoke tests), so this module has no browser-only
// imports and can be exercised by `npm run smoke`.

import type {
  OfficerRole,
  Profile,
  SessionUser,
  Update,
  UpdateInput,
  UpdatePhoto,
} from '../types/index'

export const DEMO_STORAGE_KEY = 'dam-admin-demo-v1'

// Demo photos are stored as data URLs in localStorage (~5 MB budget).
// Reject anything bigger with a clear message; live mode uploads to
// Supabase Storage instead and has no such limit.
export const DEMO_PHOTO_MAX_BYTES = 1_000_000

// ---------------------------------------------------------------------------
// Storage backend (localStorage in the browser, in-memory map otherwise)
// ---------------------------------------------------------------------------

const memoryStore = new Map<string, string>()

function storageAvailable(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage !== null
  } catch {
    return false
  }
}

function storageGet(key: string): string | null {
  if (storageAvailable()) {
    try {
      return localStorage.getItem(key)
    } catch {
      return memoryStore.get(key) ?? null
    }
  }
  return memoryStore.get(key) ?? null
}

function storageSet(key: string, value: string): void {
  if (storageAvailable()) {
    try {
      localStorage.setItem(key, value)
      return
    } catch {
      // localStorage full or blocked — fall through to memory.
    }
  }
  memoryStore.set(key, value)
}

function storageRemove(key: string): void {
  if (storageAvailable()) {
    try {
      localStorage.removeItem(key)
    } catch {
      /* ignore */
    }
  }
  memoryStore.delete(key)
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export interface DemoState {
  updates: Update[]
  photos: UpdatePhoto[]
  profiles: Profile[]
  // profile id -> djb2 hash of the password (demo only, see header).
  passwords: Record<string, string>
}

function hashPassword(password: string): string {
  let hash = 5381
  for (let i = 0; i < password.length; i++) {
    hash = ((hash << 5) + hash + password.charCodeAt(i)) >>> 0
  }
  return 'djb2:' + hash.toString(16)
}

function uid(): string {
  return (
    'demo-' +
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).slice(2, 10)
  )
}

function nowIso(): string {
  return new Date().toISOString()
}

// The 6 updates live on the public site. All were added to the site on
// 2026-12-10, so created_at/updated_at use that day. Bodies use only the
// facts supplied — nothing invented.
function seedUpdates(): Update[] {
  const day = '2026-12-10T12:00:00+08:00'
  return [
    {
      id: '00000000-0000-4000-8000-000000000001',
      title: 'Anniversary & Christmas Party',
      type: 'event',
      event_date: '2026-12-26',
      venue: 'Blue Palm Mountains Resort, Libungan',
      body: 'To all members of the Deaf Association of Midsayap, you are warmly invited to celebrate our Anniversary and Christmas Party!\n\nRegistration Fee:\n- Non-Members: ₱250\n- Members: ₱300\n\nExchange Gift: ₱100–₱200 per person\n\nLet’s come together and celebrate this special occasion filled with joy, gratitude, friendship, unity, and blessings. We look forward to seeing everyone and making wonderful memories together!\n\nAdvance Merry Christmas and Happy New Year to all!',
      status: 'published',
      cover_photo_url: null,
      created_by: null,
      created_at: day,
      updated_at: day,
    },
    {
      id: '00000000-0000-4000-8000-000000000002',
      title: 'New FSL: Midsayap — Wearing a Hat on Head',
      type: 'news',
      event_date: '2026-12-09',
      venue: null,
      body: 'Watch the FSL story of where the name “Midsayap” comes from — told in Filipino Sign Language. The story covers three origins: the shape of the land, the Maguindanaon grammar, and the legend of the Kadsayap dance.\n\n— Adviser Ruby Grace',
      status: 'published',
      cover_photo_url: null,
      created_by: null,
      created_at: day,
      updated_at: day,
    },
    {
      id: '00000000-0000-4000-8000-000000000003',
      title: 'Celebrating the International Day of Persons with Disabilities',
      type: 'event',
      event_date: '2026-12-03',
      venue: 'Mega Market Event Center, Midsayap',
      body: 'Celebrating the International Day of Persons with Disabilities! A day to recognize their strength, appreciate their abilities, and promote equality, inclusion, and respect for everyone.\n\nWith the Municipality of Midsayap — Municipal Social Welfare and Development Office.',
      status: 'published',
      cover_photo_url: null,
      created_by: null,
      created_at: day,
      updated_at: day,
    },
    {
      id: '00000000-0000-4000-8000-000000000004',
      title: 'Sinugba Festival 2026 — Pista sa Banwa',
      type: 'event',
      event_date: '2026-11-20',
      venue: '2F Mega Market Activity Center, Midsayap',
      body: 'Sinugba Festival 2026 — celebrating the 90th Founding Anniversary of the Municipality of Midsayap.\n\nTheme: “Mula sa Pangarap, Tungo sa Mas Maunlad na Hinaharap”\n\nPista sa Banwa.',
      status: 'published',
      cover_photo_url: null,
      created_by: null,
      created_at: day,
      updated_at: day,
    },
    {
      id: '00000000-0000-4000-8000-000000000005',
      title: 'Civic Parade — Opening Salvo',
      type: 'event',
      event_date: '2026-11-11',
      venue: 'Midsayap Municipal Plaza',
      body: 'A wonderful day of unity, inclusion, and community! Proud to join the Civic Parade together with the officers and members of the Deaf and PWD communities.\n\nSinugba Festival 2026 · 90th Founding Anniversary of the Municipality of Midsayap · Trade Fair and Food Park.',
      status: 'published',
      cover_photo_url: null,
      created_by: null,
      created_at: day,
      updated_at: day,
    },
    {
      id: '00000000-0000-4000-8000-000000000006',
      title: 'Deaf Awareness Week — Beyond Silence',
      type: 'announcement',
      event_date: null,
      venue: null,
      body: 'November 10–16\n\nEvery child deserves to be heard, understood, and included, no matter how they communicate.\n\nIn celebration of Deaf Awareness Week, the National Authority for Child Care (NACC) stands with the Deaf community in promoting awareness, understanding, respect, and equal opportunities for every child.\n\nEvery Deaf child deserves the chance to grow, learn, and thrive in a safe, loving, and supportive family.\n\nLet us continue creating a world where every child feels accepted, valued, and included.',
      status: 'published',
      cover_photo_url: null,
      created_by: null,
      created_at: day,
      updated_at: day,
    },
  ]
}

function seedState(): DemoState {
  const demoOfficer: Profile = {
    id: '00000000-0000-4000-8000-0000000000d0',
    email: 'demo@deaf-midsayap.local',
    full_name: 'Demo Officer',
    role: 'admin',
    approved: true,
    created_at: '2026-12-10T12:00:00+08:00',
  }
  return {
    updates: seedUpdates(),
    photos: [],
    profiles: [demoOfficer],
    passwords: { [demoOfficer.id]: hashPassword('demo1234') },
  }
}

export function loadDemoState(): DemoState {
  const raw = storageGet(DEMO_STORAGE_KEY)
  if (!raw) {
    const state = seedState()
    saveDemoState(state)
    return state
  }
  try {
    const parsed = JSON.parse(raw) as DemoState
    if (!Array.isArray(parsed.updates) || !Array.isArray(parsed.profiles)) {
      throw new Error('bad demo state')
    }
    return parsed
  } catch {
    const state = seedState()
    saveDemoState(state)
    return state
  }
}

export function saveDemoState(state: DemoState): void {
  storageSet(DEMO_STORAGE_KEY, JSON.stringify(state))
}

/** Wipe demo data and re-seed the 6 real updates. Demo mode only. */
export function resetDemoState(): DemoState {
  const state = seedState()
  saveDemoState(state)
  return state
}

// ---------------------------------------------------------------------------
// Demo auth
// ---------------------------------------------------------------------------

function toSessionUser(p: Profile): SessionUser {
  return {
    id: p.id,
    email: p.email,
    full_name: p.full_name,
    role: p.role,
    approved: p.approved,
  }
}

export function demoLogin(email: string, password: string): SessionUser {
  const state = loadDemoState()
  const profile = state.profiles.find(
    (p) => p.email.toLowerCase() === email.trim().toLowerCase(),
  )
  if (!profile || state.passwords[profile.id] !== hashPassword(password)) {
    throw new Error('Incorrect email or password.')
  }
  if (!profile.approved) {
    throw new Error(
      'Your account is awaiting approval by an officer. Please check back later.',
    )
  }
  return toSessionUser(profile)
}

export function demoRegister(
  fullName: string,
  email: string,
  password: string,
): { user: SessionUser; message: string } {
  const state = loadDemoState()
  const cleanEmail = email.trim().toLowerCase()
  if (state.profiles.some((p) => p.email.toLowerCase() === cleanEmail)) {
    throw new Error('An account with this email already exists.')
  }
  const profile: Profile = {
    id: uid(),
    email: cleanEmail,
    full_name: fullName.trim(),
    role: 'officer',
    approved: false,
    created_at: nowIso(),
  }
  state.profiles.push(profile)
  state.passwords[profile.id] = hashPassword(password)
  saveDemoState(state)
  return {
    user: toSessionUser(profile),
    message:
      'Account created. An existing officer needs to approve it before you can sign in.',
  }
}

export function demoGetProfile(id: string): Profile | null {
  const state = loadDemoState()
  return state.profiles.find((p) => p.id === id) ?? null
}

// ---------------------------------------------------------------------------
// Demo updates
// ---------------------------------------------------------------------------

export function demoListUpdates(): Update[] {
  // Same order as live mode (data.ts): event_date desc, nulls last,
  // then created_at desc — so Deaf Awareness Week (no single date)
  // sorts last in both modes.
  return loadDemoState()
    .updates.slice()
    .sort((a, b) => {
      if (a.event_date && b.event_date) {
        return b.event_date.localeCompare(a.event_date)
      }
      if (a.event_date) return -1
      if (b.event_date) return 1
      return b.created_at.localeCompare(a.created_at)
    })
}

export function demoGetUpdate(id: string): Update | null {
  return loadDemoState().updates.find((u) => u.id === id) ?? null
}

export function demoCreateUpdate(input: UpdateInput, createdBy: string): Update {
  const state = loadDemoState()
  const update: Update = {
    id: uid(),
    title: input.title.trim(),
    type: input.type,
    event_date: input.event_date || null,
    venue: input.venue?.trim() || null,
    body: input.body,
    status: input.status,
    cover_photo_url: null,
    created_by: createdBy,
    created_at: nowIso(),
    updated_at: nowIso(),
  }
  state.updates.push(update)
  saveDemoState(state)
  return update
}

export function demoUpdateUpdate(id: string, patch: Partial<UpdateInput>): Update {
  const state = loadDemoState()
  const update = state.updates.find((u) => u.id === id)
  if (!update) throw new Error('Update not found.')
  if (patch.title !== undefined) update.title = patch.title.trim()
  if (patch.type !== undefined) update.type = patch.type
  if (patch.event_date !== undefined) update.event_date = patch.event_date || null
  if (patch.venue !== undefined) update.venue = patch.venue?.trim() || null
  if (patch.body !== undefined) update.body = patch.body
  if (patch.status !== undefined) update.status = patch.status
  update.updated_at = nowIso()
  saveDemoState(state)
  return update
}

export function demoDeleteUpdate(id: string): void {
  const state = loadDemoState()
  state.updates = state.updates.filter((u) => u.id !== id)
  state.photos = state.photos.filter((p) => p.update_id !== id)
  saveDemoState(state)
}

// ---------------------------------------------------------------------------
// Demo photos (stored as data URLs — demo only)
// ---------------------------------------------------------------------------

export function demoListPhotos(updateId: string): UpdatePhoto[] {
  return loadDemoState()
    .photos.filter((p) => p.update_id === updateId)
    .sort((a, b) => a.sort_order - b.sort_order)
}

export function demoAddPhoto(
  updateId: string,
  dataUrl: string,
  caption: string,
  fileName: string,
): UpdatePhoto {
  const state = loadDemoState()
  const update = state.updates.find((u) => u.id === updateId)
  if (!update) throw new Error('Update not found.')
  const siblings = state.photos.filter((p) => p.update_id === updateId)
  const photo: UpdatePhoto = {
    id: uid(),
    update_id: updateId,
    storage_path: 'demo/' + fileName,
    public_url: dataUrl,
    caption: caption.trim() || null,
    sort_order: siblings.length,
    created_at: nowIso(),
  }
  state.photos.push(photo)
  saveDemoState(state)
  return photo
}

/** Read a browser File as a data URL, enforcing the demo 1 MB cap. */
export function demoReadPhotoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file.'))
      return
    }
    if (file.size > DEMO_PHOTO_MAX_BYTES) {
      reject(
        new Error(
          'Demo mode stores photos in this browser (localStorage) — please use a photo under 1 MB. In live mode, photos upload to Supabase Storage with no such limit.',
        ),
      )
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read that file.'))
    reader.readAsDataURL(file)
  })
}

export function demoUpdatePhoto(
  id: string,
  patch: { caption?: string | null },
): UpdatePhoto {
  const state = loadDemoState()
  const photo = state.photos.find((p) => p.id === id)
  if (!photo) throw new Error('Photo not found.')
  if (patch.caption !== undefined) photo.caption = patch.caption?.trim() || null
  saveDemoState(state)
  return photo
}

export function demoDeletePhoto(id: string): void {
  const state = loadDemoState()
  const photo = state.photos.find((p) => p.id === id)
  state.photos = state.photos.filter((p) => p.id !== id)
  if (photo) {
    const update = state.updates.find((u) => u.id === photo.update_id)
    if (update && update.cover_photo_url === photo.public_url) {
      update.cover_photo_url = null
      update.updated_at = nowIso()
    }
    // Re-number sort_order for the remaining photos of this update.
    state.photos
      .filter((p) => p.update_id === photo.update_id)
      .sort((a, b) => a.sort_order - b.sort_order)
      .forEach((p, i) => {
        p.sort_order = i
      })
  }
  saveDemoState(state)
}

export function demoSetCover(updateId: string, photoId: string): Update {
  const state = loadDemoState()
  const update = state.updates.find((u) => u.id === updateId)
  const photo = state.photos.find((p) => p.id === photoId)
  if (!update || !photo || photo.update_id !== updateId) {
    throw new Error('Photo not found.')
  }
  update.cover_photo_url = photo.public_url
  update.updated_at = nowIso()
  saveDemoState(state)
  return update
}

export function demoReorderPhotos(updateId: string, orderedIds: string[]): void {
  const state = loadDemoState()
  orderedIds.forEach((id, i) => {
    const photo = state.photos.find((p) => p.id === id && p.update_id === updateId)
    if (photo) photo.sort_order = i
  })
  saveDemoState(state)
}

// ---------------------------------------------------------------------------
// Demo officers
// ---------------------------------------------------------------------------

export function demoListProfiles(): Profile[] {
  return loadDemoState()
    .profiles.slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
}

/**
 * Approve (or revoke) an officer. The Officers view shows these buttons
 * to admins only, and in live mode RLS enforces the same rule — a plain
 * officer cannot approve anyone (including themselves).
 */
export function demoSetApproved(id: string, approved: boolean): Profile {
  const state = loadDemoState()
  const profile = state.profiles.find((p) => p.id === id)
  if (!profile) throw new Error('Officer not found.')
  profile.approved = approved
  saveDemoState(state)
  return profile
}

export function demoSetRole(id: string, role: OfficerRole): Profile {
  const state = loadDemoState()
  const profile = state.profiles.find((p) => p.id === id)
  if (!profile) throw new Error('Officer not found.')
  profile.role = role
  saveDemoState(state)
  return profile
}
