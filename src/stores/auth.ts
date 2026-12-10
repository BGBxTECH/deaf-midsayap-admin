// Deaf Association of Midsayap — Admin. Auth store.
//
// Two modes, same public API:
// - Live (Supabase configured): Supabase Auth owns passwords; the
//   officer profile row (profiles table) owns role + approved.
// - Demo (not configured): localStorage demo layer. The demo session
//   is persisted under 'dam-admin-demo-session' in this browser only.
//
// A signed-in but UNAPPROVED account is never treated as
// authenticated here — login throws, and restoreSession returns null.

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { supabaseConfigured } from '../lib/supabase'
import {
  authLogin,
  authLogout,
  authRegister,
  restoreSession,
} from '../lib/data'
import type { SessionUser } from '../types/index'

const DEMO_SESSION_KEY = 'dam-admin-demo-session'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<SessionUser | null>(null)
  const initialized = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isDemoMode = computed(() => !supabaseConfigured)

  async function login(
    email: string,
    password: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const result = await authLogin(email, password)
      user.value = result.user
      if (!supabaseConfigured) {
        try {
          localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(result.user))
        } catch {
          /* session will not survive reload — demo only */
        }
      }
      return { success: true }
    } catch (e) {
      return {
        success: false,
        error: e instanceof Error ? e.message : 'Login failed.',
      }
    }
  }

  async function register(
    fullName: string,
    email: string,
    password: string,
  ): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const result = await authRegister(fullName, email, password)
      // A new registration is never approved yet, so it is NOT signed
      // in here — the officer must approve it first.
      return { success: true, message: result.message }
    } catch (e) {
      return {
        success: false,
        error: e instanceof Error ? e.message : 'Registration failed.',
      }
    }
  }

  async function logout(): Promise<void> {
    user.value = null
    try {
      localStorage.removeItem(DEMO_SESSION_KEY)
    } catch {
      /* ignore */
    }
    await authLogout()
  }

  async function initializeAuth(): Promise<void> {
    if (initialized.value) return
    if (supabaseConfigured) {
      try {
        user.value = await restoreSession()
      } catch {
        user.value = null
      }
    } else {
      try {
        const raw = localStorage.getItem(DEMO_SESSION_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as SessionUser
          if (parsed && parsed.approved) user.value = parsed
        }
      } catch {
        user.value = null
      }
    }
    initialized.value = true
  }

  return {
    user,
    initialized,
    isAuthenticated,
    isAdmin,
    isDemoMode,
    login,
    register,
    logout,
    initializeAuth,
  }
})
