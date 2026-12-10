<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10">
    <div class="w-full max-w-md">
      <div class="mb-6 text-center">
        <p class="font-display text-3xl font-bold text-primary">
          Deaf Association of Midsayap
        </p>
        <p class="mt-1 text-sm font-semibold uppercase tracking-widest text-gold-dark">
          Officer Admin
        </p>
        <p class="mt-2 text-sm text-ink-muted">
          Sign in to post news, events and photo galleries.
        </p>
      </div>

      <!-- Demo mode banner -->
      <div
        v-if="auth.isDemoMode"
        class="mb-4 rounded-xl border border-gold/60 bg-gold-light px-4 py-3 text-sm text-ink"
        role="note"
      >
        <p class="font-bold">Demo mode — no Supabase configured.</p>
        <p class="mt-1">
          Data is stored in this browser only. Set
          <code>VITE_SUPABASE_URL</code> and
          <code>VITE_SUPABASE_ANON_KEY</code> to go live (see
          <code>supabase/INTEGRATION.md</code>).
        </p>
        <button
          type="button"
          class="mt-3 rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark"
          @click="fillDemoAccount"
        >
          Use demo account
        </button>
        <p class="mt-1 text-xs text-ink-muted">
          Demo Officer — demo@deaf-midsayap.local · password demo1234 (role:
          admin, approved). New registrations in demo mode start unapproved
          until the demo officer approves them.
        </p>
      </div>

      <div class="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        <!-- Tabs -->
        <div class="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-background p-1" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'login'"
            class="rounded-md px-3 py-2 text-sm font-bold"
            :class="mode === 'login' ? 'bg-primary text-white' : 'text-ink-secondary hover:bg-line/50'"
            @click="switchMode('login')"
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'register'"
            class="rounded-md px-3 py-2 text-sm font-bold"
            :class="mode === 'register' ? 'bg-primary text-white' : 'text-ink-secondary hover:bg-line/50'"
            @click="switchMode('register')"
          >
            Register
          </button>
        </div>

        <form @submit.prevent="submit">
          <div v-if="mode === 'register'" class="mb-4">
            <label for="full-name" class="mb-1 block text-sm font-semibold">
              Full name
            </label>
            <input
              id="full-name"
              v-model="fullName"
              type="text"
              required
              autocomplete="name"
              placeholder="e.g. Juan Dela Cruz"
              class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div class="mb-4">
            <label for="email" class="mb-1 block text-sm font-semibold">
              Email
            </label>
            <input
              id="email"
              v-model="email"
              type="email"
              required
              autocomplete="email"
              placeholder="you@example.com"
              class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div class="mb-2">
            <label for="password" class="mb-1 block text-sm font-semibold">
              Password
            </label>
            <input
              id="password"
              v-model="password"
              type="password"
              required
              minlength="6"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              placeholder="At least 6 characters"
              class="w-full rounded-lg border border-line bg-background px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <p v-if="mode === 'register'" class="mb-4 text-xs text-ink-muted">
            New officers register here. An existing officer must approve your
            account before you can sign in.
          </p>

          <p
            v-if="error"
            class="mb-4 rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error"
            role="alert"
          >
            {{ error }}
          </p>
          <p
            v-if="notice"
            class="mb-4 rounded-lg bg-success/10 px-3 py-2 text-sm font-medium text-success"
            role="status"
          >
            {{ notice }}
          </p>

          <button
            type="submit"
            :disabled="busy"
            class="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-dark disabled:opacity-60"
          >
            {{ busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account' }}
          </button>
        </form>
      </div>

      <p class="mt-6 text-center text-xs text-ink-muted">
        <a
          class="underline hover:text-primary"
          href="https://deaf-association-midsayap.vercel.app/"
          target="_blank"
          rel="noreferrer"
        >
          View the public site ↗
        </a>
        · Developer by Brent Bingil | BGB×TECH 🇵🇭
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const mode = ref<'login' | 'register'>('login')
const fullName = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const notice = ref('')
const busy = ref(false)

function switchMode(next: 'login' | 'register'): void {
  mode.value = next
  error.value = ''
  notice.value = ''
}

function fillDemoAccount(): void {
  mode.value = 'login'
  email.value = 'demo@deaf-midsayap.local'
  password.value = 'demo1234'
  error.value = ''
  notice.value = ''
}

async function submit(): Promise<void> {
  error.value = ''
  notice.value = ''
  busy.value = true
  try {
    if (mode.value === 'login') {
      const result = await auth.login(email.value, password.value)
      if (!result.success) {
        error.value = result.error ?? 'Login failed.'
        return
      }
      const redirect =
        typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
      router.push(redirect)
    } else {
      if (!fullName.value.trim()) {
        error.value = 'Please enter your full name.'
        return
      }
      const result = await auth.register(
        fullName.value,
        email.value,
        password.value,
      )
      if (!result.success) {
        error.value = result.error ?? 'Registration failed.'
        return
      }
      notice.value =
        result.message ??
        'Account created. An existing officer needs to approve it before you can sign in.'
      mode.value = 'login'
      password.value = ''
    }
  } finally {
    busy.value = false
  }
}
</script>
