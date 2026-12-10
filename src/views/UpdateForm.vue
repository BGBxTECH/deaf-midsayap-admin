<template>
  <AppShell :title="isEdit ? 'Edit update' : 'New update'">
    <div v-if="loading" class="py-16 text-center text-ink-muted">Loading…</div>
    <form v-else class="max-w-3xl rounded-2xl border border-line bg-surface p-6" @submit.prevent="save">
      <div class="mb-4">
        <label for="title" class="mb-1 block text-sm font-semibold">Title *</label>
        <input
          id="title"
          v-model="form.title"
          type="text"
          required
          maxlength="200"
          placeholder="e.g. Anniversary & Christmas Party"
          class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div class="mb-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label for="type" class="mb-1 block text-sm font-semibold">Type *</label>
          <select
            id="type"
            v-model="form.type"
            class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option value="news">News</option>
            <option value="event">Event</option>
            <option value="announcement">Announcement</option>
          </select>
        </div>
        <div>
          <label for="status" class="mb-1 block text-sm font-semibold">Status *</label>
          <select
            id="status"
            v-model="form.status"
            class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option value="draft">Draft — only officers can see it</option>
            <option value="published">Published — visible on the public site</option>
          </select>
        </div>
      </div>

      <div class="mb-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label for="event-date" class="mb-1 block text-sm font-semibold">
            Event date
          </label>
          <input
            id="event-date"
            v-model="form.event_date"
            type="date"
            class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <p class="mt-1 text-xs text-ink-muted">
            Leave empty for updates without a single date (e.g. a week-long
            awareness campaign).
          </p>
        </div>
        <div>
          <label for="venue" class="mb-1 block text-sm font-semibold">Venue</label>
          <input
            id="venue"
            v-model="form.venue"
            type="text"
            maxlength="200"
            placeholder="e.g. Midsayap Municipal Plaza"
            class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div class="mb-5">
        <label for="body" class="mb-1 block text-sm font-semibold">Body *</label>
        <textarea
          id="body"
          v-model="form.body"
          required
          rows="10"
          placeholder="Write the announcement here. Use only facts you know — do not invent names, dates or numbers."
          class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <p
        v-if="error"
        class="mb-4 rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error"
        role="alert"
      >
        {{ error }}
      </p>

      <div class="flex flex-wrap gap-2">
        <button
          type="submit"
          :disabled="busy"
          class="rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-60"
        >
          {{ busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create update' }}
        </button>
        <RouterLink
          :to="isEdit ? `/updates/${updateId}` : '/updates'"
          class="rounded-lg border border-line px-5 py-2.5 text-sm font-semibold hover:bg-background"
        >
          Cancel
        </RouterLink>
      </div>

      <p v-if="isEdit" class="mt-4 text-sm text-ink-muted">
        Photos are managed on the
        <RouterLink :to="`/updates/${updateId}`" class="font-bold text-primary hover:underline">
          update page
        </RouterLink>
        .
      </p>
    </form>
  </AppShell>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import { createUpdate, getUpdate, updateUpdate } from '../lib/data'
import type { UpdateStatus, UpdateType } from '../types/index'

const auth = useAuthStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const updateId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : '',
)
const isEdit = computed(() => route.name === 'UpdateEdit')

const loading = ref(isEdit.value)
const busy = ref(false)
const error = ref('')
const form = ref({
  title: '',
  type: 'news' as UpdateType,
  event_date: '',
  venue: '',
  body: '',
  status: 'draft' as UpdateStatus,
})

onMounted(async () => {
  if (!isEdit.value) return
  try {
    const update = await getUpdate(updateId.value)
    if (!update) {
      toast.show('Update not found.', 'error')
      router.push('/updates')
      return
    }
    form.value = {
      title: update.title,
      type: update.type,
      event_date: update.event_date ?? '',
      venue: update.venue ?? '',
      body: update.body,
      status: update.status,
    }
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not load the update.', 'error')
    router.push('/updates')
  } finally {
    loading.value = false
  }
})

async function save(): Promise<void> {
  error.value = ''
  if (!form.value.title.trim()) {
    error.value = 'Please enter a title.'
    return
  }
  if (!form.value.body.trim()) {
    error.value = 'Please write the update body.'
    return
  }
  busy.value = true
  try {
    const input = {
      title: form.value.title.trim(),
      type: form.value.type,
      event_date: form.value.event_date || null,
      venue: form.value.venue.trim() || null,
      body: form.value.body,
      status: form.value.status,
    }
    if (isEdit.value) {
      await updateUpdate(updateId.value, input)
      toast.show('Update saved.', 'success')
      router.push(`/updates/${updateId.value}`)
    } else {
      const created = await createUpdate(input, auth.user?.id ?? '')
      toast.show('Update created.', 'success')
      router.push(`/updates/${created.id}`)
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not save the update.'
  } finally {
    busy.value = false
  }
}
</script>
