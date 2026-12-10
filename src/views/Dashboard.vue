<template>
  <AppShell title="Dashboard">
    <div v-if="loading" class="py-16 text-center text-ink-muted">Loading…</div>
    <div v-else>
      <p class="mb-6 text-ink-secondary">
        Welcome back, <strong>{{ auth.user?.full_name }}</strong>. Here is
        what is live on the public site.
      </p>

      <!-- Stat cards — all counts are real, from the data layer. -->
      <div class="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div class="rounded-2xl border border-line bg-surface p-5">
          <p class="text-sm font-semibold text-ink-muted">Published updates</p>
          <p class="mt-1 font-display text-4xl font-bold text-primary">
            {{ stats.published }}
          </p>
        </div>
        <div class="rounded-2xl border border-line bg-surface p-5">
          <p class="text-sm font-semibold text-ink-muted">Drafts</p>
          <p class="mt-1 font-display text-4xl font-bold text-primary">
            {{ stats.drafts }}
          </p>
        </div>
        <div class="rounded-2xl border border-line bg-surface p-5">
          <p class="text-sm font-semibold text-ink-muted">Photos</p>
          <p class="mt-1 font-display text-4xl font-bold text-primary">
            {{ stats.photos }}
          </p>
        </div>
        <div class="rounded-2xl border border-line bg-surface p-5">
          <p class="text-sm font-semibold text-ink-muted">Approved officers</p>
          <p class="mt-1 font-display text-4xl font-bold text-primary">
            {{ stats.officers }}
          </p>
          <p v-if="stats.pending > 0" class="mt-1 text-xs font-semibold text-warning">
            {{ stats.pending }} awaiting approval
          </p>
        </div>
      </div>

      <!-- Recent updates -->
      <div class="rounded-2xl border border-line bg-surface">
        <div class="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 class="font-display text-lg font-bold">Recent updates</h2>
          <RouterLink
            to="/updates"
            class="text-sm font-bold text-primary hover:underline"
          >
            View all →
          </RouterLink>
        </div>
        <p v-if="recent.length === 0" class="px-5 py-8 text-center text-ink-muted">
          No updates yet.
          <RouterLink to="/updates/new" class="font-bold text-primary hover:underline">
            Create the first one →
          </RouterLink>
        </p>
        <ul v-else class="divide-y divide-line">
          <li
            v-for="update in recent"
            :key="update.id"
            class="flex flex-wrap items-center gap-3 px-5 py-4"
          >
            <div class="min-w-0 flex-1">
              <RouterLink
                :to="`/updates/${update.id}`"
                class="font-bold hover:text-primary hover:underline"
              >
                {{ update.title }}
              </RouterLink>
              <p class="text-sm text-ink-muted">
                {{ typeLabel(update.type) }}
                <span v-if="update.event_date"> · {{ formatDate(update.event_date) }}</span>
                <span v-if="update.venue"> · {{ update.venue }}</span>
              </p>
            </div>
            <span
              class="rounded-full px-2.5 py-1 text-xs font-bold"
              :class="
                update.status === 'published'
                  ? 'bg-primary-soft text-primary'
                  : 'bg-gold-light text-gold-dark'
              "
            >
              {{ update.status }}
            </span>
          </li>
        </ul>
      </div>

      <!-- Demo-only: reset demo data -->
      <div
        v-if="auth.isDemoMode"
        class="mt-6 rounded-2xl border border-gold/60 bg-gold-light px-5 py-4 text-sm"
      >
        <p class="font-bold">Demo mode</p>
        <p class="mt-1">
          Everything here is stored in this browser only. Your changes will
          not appear on the public site until Supabase is connected.
        </p>
        <button
          type="button"
          class="mt-3 rounded-lg border border-gold-dark bg-surface px-3 py-1.5 text-sm font-semibold text-gold-dark hover:bg-gold-light"
          @click="resetDemo"
        >
          Reset demo data
        </button>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import { listPhotos, listProfiles, listUpdates } from '../lib/data'
import { resetDemoState } from '../lib/demo'
import type { Update, UpdateType } from '../types/index'

const auth = useAuthStore()
const toast = useToastStore()
const loading = ref(true)
const recent = ref<Update[]>([])
const stats = ref({ published: 0, drafts: 0, photos: 0, officers: 0, pending: 0 })

function typeLabel(type: UpdateType): string {
  return type === 'news' ? 'News' : type === 'event' ? 'Event' : 'Announcement'
}

function formatDate(value: string): string {
  const d = new Date(value + 'T12:00:00')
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
    const [updates, profiles] = await Promise.all([
      listUpdates(),
      listProfiles(),
    ])
    stats.value.published = updates.filter((u) => u.status === 'published').length
    stats.value.drafts = updates.filter((u) => u.status === 'draft').length
    let photoCount = 0
    for (const u of updates) {
      photoCount += (await listPhotos(u.id)).length
    }
    stats.value.photos = photoCount
    stats.value.officers = profiles.filter((p) => p.approved).length
    stats.value.pending = profiles.filter((p) => !p.approved).length
    recent.value = updates.slice(0, 5)
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not load the dashboard.', 'error')
  } finally {
    loading.value = false
  }
}

function resetDemo(): void {
  resetDemoState()
  toast.show('Demo data reset to the 6 live updates.', 'success')
  load()
}

onMounted(load)
</script>
