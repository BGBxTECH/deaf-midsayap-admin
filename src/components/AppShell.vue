<!-- Shared layout for every authenticated page: sidebar nav, top bar
     with the Demo-mode badge, and the signed-in officer's menu. -->
<template>
  <div class="flex min-h-screen">
    <!-- Sidebar -->
    <aside
      class="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-primary-dark text-white transition-transform lg:static lg:translate-x-0"
      :class="menuOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="border-b border-white/10 px-5 py-5">
        <p class="font-display text-lg font-bold leading-tight">
          Deaf Association<br />of Midsayap
        </p>
        <p class="mt-1 text-xs font-semibold uppercase tracking-widest text-gold">
          Admin
        </p>
      </div>
      <nav class="flex-1 space-y-1 px-3 py-4" aria-label="Admin navigation">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="block rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors"
          :class="
            isActive(item.to)
              ? 'bg-white/15 text-white'
              : 'text-white/75 hover:bg-white/10 hover:text-white'
          "
          @click="menuOpen = false"
        >
          {{ item.label }}
        </RouterLink>
      </nav>
      <div class="border-t border-white/10 px-5 py-4 text-xs text-white/60">
        <a
          class="underline hover:text-white"
          href="https://deaf-association-midsayap.vercel.app/"
          target="_blank"
          rel="noreferrer"
        >
          View public site ↗
        </a>
      </div>
    </aside>
    <div
      v-if="menuOpen"
      class="fixed inset-0 z-20 bg-black/40 lg:hidden"
      @click="menuOpen = false"
    />

    <!-- Main column -->
    <div class="flex min-w-0 flex-1 flex-col">
      <header
        class="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface/95 px-4 py-3 backdrop-blur sm:px-6"
      >
        <button
          type="button"
          class="rounded-lg border border-line px-3 py-1.5 text-sm font-semibold lg:hidden"
          aria-label="Open menu"
          @click="menuOpen = true"
        >
          ☰
        </button>
        <h1 class="min-w-0 flex-1 truncate font-display text-xl font-bold">
          {{ title }}
        </h1>
        <span
          v-if="auth.isDemoMode"
          class="rounded-full bg-gold-light px-3 py-1 text-xs font-bold text-gold-dark"
          title="Supabase is not configured — data is stored in this browser only."
        >
          Demo mode
        </span>
        <span
          v-else
          class="rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary"
          title="Connected to the live Supabase project."
        >
          Live
        </span>
        <div class="hidden items-center gap-3 sm:flex">
          <div class="text-right leading-tight">
            <p class="text-sm font-bold">{{ auth.user?.full_name }}</p>
            <p class="text-xs text-ink-muted">
              {{ auth.user?.email }} · {{ auth.user?.role }}
            </p>
          </div>
          <button
            type="button"
            class="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark"
            @click="signOut"
          >
            Sign out
          </button>
        </div>
        <button
          type="button"
          class="rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark sm:hidden"
          @click="signOut"
        >
          Sign out
        </button>
      </header>

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        <slot />
      </main>

      <footer class="border-t border-line px-6 py-4 text-center text-xs text-ink-muted">
        Deaf Association of Midsayap — Admin · © 2026 | Developed by Brent Bingil |
        BGB×TECH 🇵🇭
      </footer>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

defineProps<{ title: string }>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const menuOpen = ref(false)

const navItems = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/updates', label: 'Updates' },
  { to: '/officers', label: 'Officers' },
]

function isActive(to: string): boolean {
  if (to === '/dashboard') return route.path === '/dashboard'
  return route.path.startsWith(to)
}

async function signOut(): Promise<void> {
  await auth.logout()
  router.push({ name: 'Login' })
}
</script>
