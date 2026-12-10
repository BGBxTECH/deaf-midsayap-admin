// Tiny toast store — one transient message at a time.

import { defineStore } from 'pinia'
import { ref } from 'vue'

export type ToastKind = 'success' | 'error' | 'info'

export const useToastStore = defineStore('toast', () => {
  const message = ref('')
  const kind = ref<ToastKind>('info')
  const visible = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined

  function show(text: string, toastKind: ToastKind = 'info'): void {
    message.value = text
    kind.value = toastKind
    visible.value = true
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      visible.value = false
    }, 4500)
  }

  function hide(): void {
    visible.value = false
    if (timer) clearTimeout(timer)
  }

  return { message, kind, visible, show, hide }
})
