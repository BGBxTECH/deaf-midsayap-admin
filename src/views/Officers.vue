<template>
  <AppShell title="Officers">
    <p class="mb-5 text-ink-secondary">
      Officers who can post updates. New officers register from the login
      page — an existing admin approves them here before they can sign in.
      Only admins can approve officers or change roles. Plain officers can
      post updates but cannot approve anyone.
    </p>

    <div v-if="loading" class="py-16 text-center text-ink-muted">Loading…</div>
    <div v-else-if="profiles.length === 0" class="rounded-2xl border border-line bg-surface px-5 py-12 text-center">
      <p class="font-display text-lg font-bold">No officers yet.</p>
      <p class="mt-1 text-sm text-ink-muted">
        The first officer registers from the login page and is approved in
        Supabase (see <code>supabase/INTEGRATION.md</code>).
      </p>
    </div>
    <div v-else class="overflow-hidden rounded-2xl border border-line bg-surface">
      <ul class="divide-y divide-line">
        <li
          v-for="profile in profiles"
          :key="profile.id"
          class="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5"
        >
          <div
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-base font-bold text-primary"
            aria-hidden="true"
          >
            {{ profile.full_name.charAt(0).toUpperCase() }}
          </div>
          <div class="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
            <p class="font-bold leading-snug">{{ profile.full_name }}</p>
            <p class="break-words text-sm text-ink-muted">
              {{ profile.email }} · joined {{ formatDate(profile.created_at) }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:pl-14">
          <span
            class="rounded-full px-2.5 py-1 text-xs font-bold"
            :class="
              profile.approved
                ? 'bg-primary-soft text-primary'
                : 'bg-gold-light text-gold-dark'
            "
          >
            {{ profile.approved ? 'Approved' : 'Awaiting approval' }}
          </span>
          <select
            v-if="auth.isAdmin"
            :value="profile.role"
            aria-label="Role"
            :disabled="profile.id === auth.user?.id"
            class="rounded-lg border border-line bg-background px-2 py-2 text-sm font-semibold disabled:opacity-50 sm:py-1.5"
            @change="onRoleChange(profile, $event)"
          >
            <option value="officer">Officer</option>
            <option value="admin">Admin</option>
          </select>
          <span v-else class="rounded-full bg-background px-2.5 py-1 text-xs font-bold text-ink-secondary">
            {{ profile.role }}
          </span>
          <button
            v-if="!profile.approved && auth.isAdmin"
            type="button"
            class="rounded-lg bg-primary px-3 py-2 text-sm font-bold text-white hover:bg-primary-dark sm:py-1.5"
            @click="setApproved(profile, true)"
          >
            Approve
          </button>
          <button
            v-if="profile.approved && profile.id !== auth.user?.id && auth.isAdmin"
            type="button"
            class="rounded-lg border border-error/40 px-3 py-2 text-sm font-semibold text-error hover:bg-error/10 sm:py-1.5"
            @click="setApproved(profile, false)"
          >
            Revoke
          </button>
          </div>
        </li>
      </ul>
    </div>

    <p class="mt-4 text-xs text-ink-muted">
      You cannot revoke your own approval or change your own role — ask
      another admin.
    </p>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppShell from '../components/AppShell.vue'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import { listProfiles, setProfileApproved, setProfileRole } from '../lib/data'
import type { OfficerRole, Profile } from '../types/index'

const auth = useAuthStore()
const toast = useToastStore()
const loading = ref(true)
const profiles = ref<Profile[]>([])

function formatDate(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleDateString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

async function load(): Promise<void> {
  loading.value = true
  try {
    profiles.value = await listProfiles()
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not load officers.', 'error')
  } finally {
    loading.value = false
  }
}

async function setApproved(profile: Profile, approved: boolean): Promise<void> {
  try {
    await setProfileApproved(profile.id, approved)
    toast.show(
      approved
        ? `${profile.full_name} approved — they can now sign in.`
        : `${profile.full_name}'s access was revoked.`,
      'success',
    )
    load()
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not update approval.', 'error')
  }
}

async function onRoleChange(profile: Profile, event: Event): Promise<void> {
  const role = (event.target as HTMLSelectElement).value as OfficerRole
  if (role === profile.role) return
  try {
    await setProfileRole(profile.id, role)
    toast.show(`${profile.full_name} is now ${role}.`, 'success')
    load()
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not change the role.', 'error')
    load()
  }
}

onMounted(load)
</script>
