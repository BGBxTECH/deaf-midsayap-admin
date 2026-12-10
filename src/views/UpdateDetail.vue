<template>
  <AppShell title="Update">
    <div v-if="loading" class="py-16 text-center text-ink-muted">Loading…</div>
    <div v-else-if="!update" class="py-16 text-center">
      <p class="font-display text-lg font-bold">Update not found.</p>
      <RouterLink to="/updates" class="mt-2 inline-block font-bold text-primary hover:underline">
        ← Back to updates
      </RouterLink>
    </div>
    <div v-else>
      <RouterLink
        to="/updates"
        class="mb-4 inline-block text-sm font-bold text-primary hover:underline"
      >
        ← Back to updates
      </RouterLink>

      <!-- Update summary -->
      <div class="mb-6 rounded-2xl border border-line bg-surface p-6">
        <div class="flex flex-wrap items-start gap-3">
          <div class="min-w-0 flex-1">
            <h2 class="font-display text-2xl font-bold">{{ update.title }}</h2>
            <p class="mt-1 text-sm text-ink-muted">
              {{ typeLabel(update.type) }}
              <span v-if="update.event_date"> · {{ formatDate(update.event_date) }}</span>
              <span v-if="update.venue"> · {{ update.venue }}</span>
            </p>
          </div>
          <span
            class="rounded-full px-3 py-1 text-xs font-bold"
            :class="
              update.status === 'published'
                ? 'bg-primary-soft text-primary'
                : 'bg-gold-light text-gold-dark'
            "
          >
            {{ update.status }}
          </span>
          <RouterLink
            :to="`/updates/${update.id}/edit`"
            class="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark"
          >
            Edit details
          </RouterLink>
        </div>
        <p class="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
          {{ update.body }}
        </p>
        <p v-if="update.cover_photo_url" class="mt-3 text-sm">
          <strong>Cover photo:</strong> set (shown first on the public site).
        </p>
      </div>

      <!-- Photo gallery management -->
      <div class="rounded-2xl border border-line bg-surface p-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="font-display text-lg font-bold">
            Photos ({{ photos.length }})
          </h2>
          <label
            class="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white hover:bg-primary-dark"
          >
            + Upload photos
            <input
              type="file"
              accept="image/*"
              multiple
              class="hidden"
              :disabled="uploading"
              @change="onFilesSelected"
            />
          </label>
        </div>
        <p class="mt-1 text-sm text-ink-muted">
          Photos appear on the public site in this order. The cover photo is
          shown first and used as the update's thumbnail.
          <span v-if="auth.isDemoMode">
            Demo mode stores photos in this browser (localStorage) — each
            photo must be under 1 MB.
          </span>
        </p>

        <p
          v-if="photoError"
          class="mt-3 rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error"
          role="alert"
        >
          {{ photoError }}
        </p>
        <p v-if="uploading" class="mt-3 text-sm font-semibold text-primary">
          Uploading…
        </p>

        <p v-if="photos.length === 0" class="mt-4 rounded-xl bg-background px-4 py-8 text-center text-sm text-ink-muted">
          No photos yet. Upload the event photos here — they will show in the
          update's gallery on the public site.
        </p>

        <div v-else class="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
          <figure
            v-for="(photo, index) in photos"
            :key="photo.id"
            class="overflow-hidden rounded-xl border border-line"
          >
            <div class="relative">
              <img
                :src="photo.public_url"
                :alt="photo.caption || `Photo ${index + 1} of ${update.title}`"
                class="aspect-[4/3] w-full object-cover"
                loading="lazy"
              />
              <span
                v-if="update.cover_photo_url === photo.public_url"
                class="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-xs font-bold text-primary-dark"
              >
                Cover
              </span>
            </div>
            <figcaption class="p-3">
              <input
                :value="photo.caption ?? ''"
                type="text"
                maxlength="200"
                placeholder="Caption (optional)"
                aria-label="Photo caption"
                class="mb-2 w-full rounded-md border border-line bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
                @change="onCaptionChange(photo, $event)"
              />
              <div class="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  class="rounded-md border border-line px-2 py-1 text-xs font-semibold hover:bg-background disabled:opacity-40"
                  :disabled="index === 0"
                  @click="movePhoto(index, -1)"
                >
                  ← Move
                </button>
                <button
                  type="button"
                  class="rounded-md border border-line px-2 py-1 text-xs font-semibold hover:bg-background disabled:opacity-40"
                  :disabled="index === photos.length - 1"
                  @click="movePhoto(index, 1)"
                >
                  Move →
                </button>
                <button
                  v-if="update.cover_photo_url !== photo.public_url"
                  type="button"
                  class="rounded-md border border-gold-dark/50 px-2 py-1 text-xs font-semibold text-gold-dark hover:bg-gold-light"
                  @click="makeCover(photo)"
                >
                  Set cover
                </button>
                <button
                  type="button"
                  class="ml-auto rounded-md border border-error/40 px-2 py-1 text-xs font-semibold text-error hover:bg-error/10"
                  @click="removePhoto(photo)"
                >
                  Delete
                </button>
              </div>
            </figcaption>
          </figure>
        </div>
      </div>
    </div>
  </AppShell>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppShell from '../components/AppShell.vue'
import { useAuthStore } from '../stores/auth'
import { useToastStore } from '../stores/toast'
import {
  deletePhoto,
  getUpdate,
  listPhotos,
  reorderPhotos,
  setCoverPhoto,
  updatePhotoCaption,
  uploadPhoto,
} from '../lib/data'
import type { Update, UpdatePhoto, UpdateType } from '../types/index'

const auth = useAuthStore()
const toast = useToastStore()
const route = useRoute()
const router = useRouter()

const updateId = typeof route.params.id === 'string' ? route.params.id : ''
const loading = ref(true)
const uploading = ref(false)
const photoError = ref('')
const update = ref<Update | null>(null)
const photos = ref<UpdatePhoto[]>([])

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
  try {
    update.value = await getUpdate(updateId)
    if (!update.value) return
    photos.value = await listPhotos(updateId)
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not load the update.', 'error')
    router.push('/updates')
  } finally {
    loading.value = false
  }
}

async function onFilesSelected(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = input.files ? Array.from(input.files) : []
  input.value = ''
  if (files.length === 0 || !update.value) return
  photoError.value = ''
  uploading.value = true
  let uploaded = 0
  for (const file of files) {
    try {
      await uploadPhoto(updateId, file, '')
      uploaded++
    } catch (e) {
      photoError.value = e instanceof Error ? e.message : 'Could not upload a photo.'
      break
    }
  }
  uploading.value = false
  if (uploaded > 0) {
    toast.show(
      uploaded === 1 ? 'Photo uploaded.' : `${uploaded} photos uploaded.`,
      'success',
    )
  }
  await load()
}

async function onCaptionChange(photo: UpdatePhoto, event: Event): Promise<void> {
  const value = (event.target as HTMLInputElement).value
  if ((photo.caption ?? '') === value) return
  try {
    await updatePhotoCaption(photo.id, value)
    toast.show('Caption saved.', 'success')
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not save the caption.', 'error')
    await load()
  }
}

async function movePhoto(index: number, direction: -1 | 1): Promise<void> {
  const next = index + direction
  if (next < 0 || next >= photos.value.length) return
  const ordered = photos.value.slice()
  const [moved] = ordered.splice(index, 1)
  ordered.splice(next, 0, moved)
  photos.value = ordered
  try {
    await reorderPhotos(
      updateId,
      ordered.map((p) => p.id),
    )
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not reorder photos.', 'error')
    await load()
  }
}

async function makeCover(photo: UpdatePhoto): Promise<void> {
  try {
    update.value = await setCoverPhoto(updateId, photo.id)
    toast.show('Cover photo set.', 'success')
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not set the cover photo.', 'error')
  }
}

async function removePhoto(photo: UpdatePhoto): Promise<void> {
  try {
    await deletePhoto(photo.id)
    toast.show('Photo deleted.', 'success')
    await load()
  } catch (e) {
    toast.show(e instanceof Error ? e.message : 'Could not delete the photo.', 'error')
  }
}

onMounted(load)
</script>
