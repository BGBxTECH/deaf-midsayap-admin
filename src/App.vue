<template>
  <div class="min-h-screen bg-background text-ink">
    <RouterView />
    <!-- Toast -->
    <div
      v-if="toast.visible"
      class="fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border px-4 py-3 text-sm font-medium shadow-lg"
      :class="toastClass"
      role="status"
    >
      {{ toast.message }}
      <button
        type="button"
        class="ml-3 font-bold underline"
        @click="toast.hide()"
      >
        Dismiss
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RouterView } from 'vue-router'
import { useToastStore } from './stores/toast'

const toast = useToastStore()

const toastClass = computed(() => {
  if (toast.kind === 'success') return 'border-success/40 bg-success text-white'
  if (toast.kind === 'error') return 'border-error/40 bg-error text-white'
  return 'border-line bg-surface text-ink shadow-xl'
})
</script>
