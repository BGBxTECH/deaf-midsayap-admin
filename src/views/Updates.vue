<template>
  <AppShell title="Updates">
    <div class="mb-5 flex flex-wrap items-center gap-3">
      <div class="flex gap-1 rounded-lg border border-line bg-surface p-1">
        <button
          v-for="f in statusFilters"
          :key="f.value"
          type="button"
          class="rounded-md px-3 py-1.5 text-sm font-bold"
          :class="
            statusFilter === f.value
              ? 'bg-primary text-white'
              : 'text-ink-secondary hover:bg-line/50'
          "
          @click="statusFilter = f.value"
        >
          {{ f.label }}
        </button>
      </div>
      <select
        v-model="typeFilter"
        aria-label="Filter by type"
        class="rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold"
      >
        <option value="all">All types</option>
        <option value="news">News</option>
        <option value="event">Event</option>
        <option value="announcement">Announcement</option>
      </select>
      <RouterLink
        to="/updates/new"
        class="ml-auto rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark"
      >
        + New update
      </RouterLink>
    </div>

    <div v-if="loading" class="py-16 text-center text-ink-muted">Loading…</div>
    <div v-else-if="filtered.length === 0" class="rounded-2xl border border-line bg-surface px-5 py-12 text-center">
      <p class="font-display text-lg font-bold">No updates match this filter.</p>
      <p class="mt-1 text-sm text-ink-muted">
        Try another filter, or
        <RouterLink to="/updates/new" class="font-bold text-primary hover:underline">
          create a new update
        </RouterLink>
        .
      </p>
    </div>
    <div v-else class="overflow-hidden rounded-2xl border border-line bg-surface">
      <ul class="divide-y divide-line">
        <li
          v-for="update in filtered"
          :key="update.id"
          class="flex flex-wrap items-center gap-3 px-4 py-4 sm:px-5"
        >
          <img
            v-if="update.cover_photo_url"
            :src="update.cover_photo_url"
            :alt="'Cover photo for ' + update.title"
            class="h-14 w-14 shrink-0 rounded-lg object-cover"
          />
          <div
            v-else
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-lg font-bold text-primary"
            aria-hidden="true"
          >
            {{ update.title.charAt(0) }}
          </div>
          <div class="min-w-0 flex-1 basis-[calc(100%-4.25rem)] sm:basis-auto">
            <RouterLink
              :to="`/updates/${update.id}`"
              class="font-bold leading-snug hover:text-primary hover:underline"
            >
              {{ update.title }}
            </RouterLink>
            <p class="break-words text-sm text-ink-muted">
              {{ typeLabel(update.type) }}
              <span v-if="update.event_date"> · {{ formatDate(update.event_date) }}</span>
              <span v-if="update.venue"> · {{ update.venue }}</span>
              <span> · {{ photoCounts[update.id] ?? 0 }} photos</span>
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:pl-[4.25rem]">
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
          <div class="flex gap-2">
            <RouterLink
              :to="`/updates/${update.id}/edit`"
              class="rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:bg-background sm:py-1.5"
            >
              Edit
            </RouterLink>
            <button
              type="button"
              class="rounded-lg border border-error/40 px-3 py-2 text-sm font-semibold text-error hover:bg-error/10 sm:py-1.5"
              @click="askDelete(update)"
            >
              Delete
            </button>
          </div>
          </div>
        </li>
      </ul>
    </div>

    <!-- Delete confirmation -->
    <div
      v-if="pendingDelete"
      class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm delete"
    >
      <div class="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl">
        <h2 class="font-display text-xl font-bold">Delete this update?</h2>
        <p class="mt-2 text-sm text-ink-secondary">
          “{{ pendingDelete.title }}” and all its photos will be permanently
          deleted. This cannot be undone.
        </p>
        <div class="mt-5 flex justify-end gap-2">
          <button
            type="button"
            class="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-background"
            @click="pendingDelete = null"
          >
            Cancel
          </button>
          <button
            type="button"
            class="rounded-lg bg-error px-4 py-2 text-sm font-bold text-white hover:opacity-90"
            @click="confirmDelete"
          >
            Delete update
          </button>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import { useToastStore } from '../stores/toast'
import { deleteUpdate, listPhotos, listUpdates } from '../lib/data'
import type { Update, UpdateStatus, UpdateType } from '../types/index'

const toast = useToastStore()
const loading = ref(true)
const updates = ref<Update[]>([])
const photoCounts = ref<Record<string, number>>({})
const statusFilter = ref<'all' | UpdateStatus>('all')
const typeFilter = ref<'all' | UpdateType>('all')
const pendingDelete = ref<Update | null>(null)

const statusFilters: { value: 'all' | UpdateStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'published', label: 'Published' },
  { value: 'draft', label: 'Drafts' },
]

const filtered = computed(() =>
  updates.value.filter(
    (u) =>
      (statusFilter.value === 'all' || u.status === statusFilter.value) &&
      (typeFilter.value === 'all' || u.type === typeFilter.value),
  ),
)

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
    updates.value = await listUpdates()
    const counts: Record<string, number> = {}
    for (const u of updates.value) {
      counts[u.id] = (await listPhotos(u.id)).length
    }
    photoCounts.value = counts
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not load updates.', 'error')
  } finally {
    loading.value = false
  }
}

function askDelete(update: Update): void {
  pendingDelete.value = update
}

async function confirmDelete(): Promise<void> {
  if (!pendingDelete.value) return
  try {
    await deleteUpdate(pendingDelete.value.id)
    toast.show('Update deleted.', 'success')
    pendingDelete.value = null
    load()
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not delete the update.', 'error')
  }
}

onMounted(load)
</script>
