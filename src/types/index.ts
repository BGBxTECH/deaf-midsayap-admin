// Deaf Association of Midsayap — Admin. Shared types.
// These mirror the Supabase tables in supabase/schema.sql exactly.

export type UpdateType = 'news' | 'event' | 'announcement'
export type UpdateStatus = 'draft' | 'published'
export type OfficerRole = 'officer' | 'admin'

export interface Update {
  id: string
  title: string
  type: UpdateType
  event_date: string | null
  venue: string | null
  body: string
  status: UpdateStatus
  cover_photo_url: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface UpdatePhoto {
  id: string
  update_id: string
  storage_path: string
  public_url: string
  caption: string | null
  sort_order: number
  created_at: string
}

export interface Profile {
  id: string
  email: string
  full_name: string
  role: OfficerRole
  approved: boolean
  created_at: string
}

export interface UpdateInput {
  title: string
  type: UpdateType
  event_date: string | null
  venue: string | null
  body: string
  status: UpdateStatus
}

export interface SessionUser {
  id: string
  email: string
  full_name: string
  role: OfficerRole
  approved: boolean
}
