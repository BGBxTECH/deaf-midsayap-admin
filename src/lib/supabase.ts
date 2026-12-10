// Deaf Association of Midsayap — Admin. Supabase client.
//
// Created ONLY when BOTH VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are
// set. Otherwise `supabase` is null and `supabaseConfigured` is false —
// the app falls back to the localStorage-backed demo layer
// (src/lib/demo.ts), clearly labelled "Demo mode" in the UI, and nothing
// crashes. No credentials are invented or hard-coded here. Never use the
// service_role key in this app — only the anon/public key.

import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null

if (!supabaseConfigured) {
  console.info(
    '[DAM Admin] Supabase is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing). ' +
      'Running in demo mode with localStorage data.',
  )
}
