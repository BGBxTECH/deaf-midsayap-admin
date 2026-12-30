<template>
  <div class="glass-page">
    <!-- Animated glowing background -->
    <div class="glass-bg" aria-hidden="true">
      <div class="orb orb-emerald"></div>
      <div class="orb orb-gold"></div>
      <div class="orb orb-deep"></div>
      <div class="glass-grid"></div>
    </div>

    <div class="glass-wrap">
      <div class="glass-head rise" style="--d: 0ms">
        <p class="glass-title">Deaf Association of Midsayap</p>
        <p class="glass-eyebrow">Officer Admin</p>
        <p class="glass-subtitle">
          Sign in to post news, events and photo galleries.
        </p>
      </div>

      <!-- Demo mode banner -->
      <div
        v-if="auth.isDemoMode"
        class="glass-demo rise"
        style="--d: 80ms"
        role="note"
      >
        <p class="glass-demo-title">Demo mode — no Supabase configured.</p>
        <p class="glass-demo-text">
          Data is stored in this browser only. Set
          <code>VITE_SUPABASE_URL</code> and
          <code>VITE_SUPABASE_ANON_KEY</code> to go live (see
          <code>supabase/INTEGRATION.md</code>).
        </p>
        <button
          type="button"
          class="glass-demo-btn"
          @click="fillDemoAccount"
        >
          Use demo account
        </button>
        <p class="glass-demo-note">
          Demo Officer — demo@deaf-midsayap.local · password demo1234 (role:
          admin, approved). New registrations in demo mode start unapproved
          until the demo officer approves them.
        </p>
      </div>

      <div class="glass-card rise" style="--d: 160ms">
        <!-- Tabs -->
        <div class="glass-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'login'"
            class="glass-tab"
            :class="{ 'glass-tab-active': mode === 'login' }"
            @click="switchMode('login')"
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="mode === 'register'"
            class="glass-tab"
            :class="{ 'glass-tab-active': mode === 'register' }"
            @click="switchMode('register')"
          >
            Register
          </button>
        </div>

        <form @submit.prevent="submit">
          <div v-if="mode === 'register'" class="glass-field">
            <label for="full-name" class="glass-label">Full name</label>
            <input
              id="full-name"
              v-model="fullName"
              type="text"
              required
              autocomplete="name"
              placeholder="e.g. Juan Dela Cruz"
              class="glass-input"
            />
          </div>

          <div class="glass-field">
            <label for="email" class="glass-label">Email</label>
            <input
              id="email"
              v-model="email"
              type="email"
              required
              autocomplete="email"
              placeholder="you@example.com"
              class="glass-input"
            />
          </div>

          <div class="glass-field glass-field-tight">
            <label for="password" class="glass-label">Password</label>
            <input
              id="password"
              v-model="password"
              type="password"
              required
              minlength="6"
              :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
              placeholder="At least 6 characters"
              class="glass-input"
            />
          </div>

          <p v-if="mode === 'register'" class="glass-hint">
            New officers register here. An existing officer must approve your
            account before you can sign in.
          </p>

          <p v-if="error" class="glass-error" role="alert">{{ error }}</p>
          <p v-if="notice" class="glass-notice" role="status">{{ notice }}</p>

          <button type="submit" :disabled="busy" class="glass-submit">
            {{ busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account' }}
          </button>
        </form>
      </div>

      <p class="glass-foot rise" style="--d: 240ms">
        <a
          class="glass-foot-link"
          href="https://deaf-association-midsayap.vercel.app/"
          target="_blank"
          rel="noreferrer"
        >
          View the public site ↗
        </a>
        <span class="glass-credit">© 2026 | Developed by Brent Bingil | <span class="glass-nowrap">BGB×TECH 🇵🇭</span></span>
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

<style scoped>
/* Glassy login — dark glassmorphism in the association's green + gold.
   Login page only; the rest of the admin keeps its light theme. */

.glass-page {
  position: relative;
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.75rem 1rem;
  overflow: hidden;
  background:
    radial-gradient(120% 90% at 50% 0%, #0b5132 0%, #073d25 45%, #04150d 100%);
  color: #fff;
  font-family: var(--font-sans);
}

/* --- Animated glowing background --- */
.glass-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.orb {
  position: absolute;
  border-radius: 9999px;
  filter: blur(70px);
  opacity: 0.75;
  will-change: transform;
}
.orb-emerald {
  width: 26rem;
  height: 26rem;
  top: -8rem;
  left: -6rem;
  background: radial-gradient(circle, rgba(23, 185, 120, 0.85), rgba(23, 185, 120, 0) 70%);
  animation: orb-float 14s ease-in-out infinite alternate;
}
.orb-gold {
  width: 22rem;
  height: 22rem;
  right: -5rem;
  bottom: -7rem;
  background: radial-gradient(circle, rgba(245, 179, 1, 0.65), rgba(245, 179, 1, 0) 70%);
  animation: orb-float 18s ease-in-out infinite alternate-reverse;
}
.orb-deep {
  width: 18rem;
  height: 18rem;
  top: 42%;
  left: 58%;
  background: radial-gradient(circle, rgba(11, 81, 50, 0.9), rgba(11, 81, 50, 0) 70%);
  animation: orb-float 22s ease-in-out infinite alternate;
}
@keyframes orb-float {
  from { transform: translate(0, 0) scale(1); }
  to { transform: translate(3rem, 2rem) scale(1.12); }
}
.glass-grid {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(75% 65% at 50% 45%, #000 30%, transparent 100%);
  -webkit-mask-image: radial-gradient(75% 65% at 50% 45%, #000 30%, transparent 100%);
}

/* --- Layout --- */
.glass-wrap {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 28rem;
}
.rise {
  animation: rise 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--d, 0ms);
}
@keyframes rise {
  from { opacity: 0; transform: translateY(18px); }
  to { opacity: 1; transform: translateY(0); }
}

/* --- Heading --- */
.glass-head {
  margin-bottom: 1.5rem;
  text-align: center;
}
.glass-title {
  font-family: var(--font-display);
  font-size: clamp(1.32rem, 6vw, 1.875rem);
  font-weight: 700;
  line-height: 1.15;
  text-wrap: balance;
  color: #fff;
  text-shadow: 0 0 26px rgba(23, 185, 120, 0.55);
}
.glass-eyebrow {
  margin-top: 0.3rem;
  font-size: 0.875rem;
  font-weight: 700;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--color-gold);
  text-shadow: 0 0 18px rgba(245, 179, 1, 0.6);
}
.glass-subtitle {
  margin-top: 0.55rem;
  padding-inline: 0.75rem;
  font-size: 0.875rem;
  text-wrap: balance;
  color: rgba(255, 255, 255, 0.78);
}

/* --- Frosted glass card --- */
.glass-card {
  border-radius: 1.25rem;
  padding: 1.5rem;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.11), rgba(255, 255, 255, 0.045));
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow:
    0 24px 60px rgba(0, 0, 0, 0.45),
    0 0 0 1px rgba(245, 179, 1, 0.08),
    0 0 44px rgba(23, 185, 120, 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
}
@media (min-width: 640px) {
  .glass-card { padding: 2rem; }
}

/* --- Tabs --- */
.glass-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.25rem;
  margin-bottom: 1.25rem;
  padding: 0.25rem;
  border-radius: 0.75rem;
  background: rgba(4, 21, 13, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.1);
}
.glass-tab {
  border: 0;
  border-radius: 0.55rem;
  padding: 0.55rem 0.75rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: rgba(255, 255, 255, 0.68);
  background: transparent;
  cursor: pointer;
  transition: color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
}
.glass-tab:hover { color: #fff; }
.glass-tab-active {
  color: #fff;
  background: linear-gradient(135deg, #1a9e66, #0b5132);
  box-shadow: 0 6px 20px rgba(23, 185, 120, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.3);
}

/* --- Fields --- */
.glass-field { margin-bottom: 1rem; }
.glass-field-tight { margin-bottom: 0.5rem; }
.glass-label {
  display: block;
  margin-bottom: 0.3rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.88);
}
.glass-input {
  width: 100%;
  box-sizing: border-box;
  border-radius: 0.7rem;
  padding: 0.65rem 0.8rem;
  font-size: 0.9rem;
  color: #fff;
  background: rgba(4, 21, 13, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.18);
  outline: none;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, background 0.25s ease;
}
.glass-input::placeholder { color: rgba(255, 255, 255, 0.38); }
.glass-input:focus {
  border-color: rgba(23, 185, 120, 0.85);
  background: rgba(4, 21, 13, 0.65);
  box-shadow: 0 0 0 3px rgba(23, 185, 120, 0.3), 0 0 22px rgba(23, 185, 120, 0.35);
}
.glass-hint {
  margin-bottom: 1rem;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgba(255, 255, 255, 0.62);
}

/* --- Messages --- */
.glass-error,
.glass-notice {
  margin-bottom: 1rem;
  border-radius: 0.7rem;
  padding: 0.55rem 0.8rem;
  font-size: 0.875rem;
  font-weight: 500;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}
.glass-error {
  color: #fecaca;
  background: rgba(220, 38, 38, 0.18);
  border: 1px solid rgba(220, 38, 38, 0.45);
}
.glass-notice {
  color: #bbf7d0;
  background: rgba(22, 163, 74, 0.18);
  border: 1px solid rgba(22, 163, 74, 0.45);
}

/* --- Submit --- */
.glass-submit {
  width: 100%;
  border: 0;
  border-radius: 0.7rem;
  padding: 0.7rem 1rem;
  font-size: 0.9rem;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: #fff;
  background: linear-gradient(135deg, #1db978, #0b5132 70%);
  box-shadow:
    0 10px 28px rgba(23, 185, 120, 0.45),
    0 0 0 1px rgba(245, 179, 1, 0.25),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.25s ease, opacity 0.2s ease;
}
.glass-submit:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow:
    0 14px 34px rgba(23, 185, 120, 0.55),
    0 0 0 1px rgba(245, 179, 1, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.35);
}
.glass-submit:active:not(:disabled) { transform: translateY(0); }
.glass-submit:disabled { opacity: 0.6; cursor: default; }

/* --- Demo banner --- */
.glass-demo {
  margin-bottom: 1rem;
  border-radius: 1rem;
  padding: 0.85rem 1rem;
  font-size: 0.875rem;
  color: #fff7dd;
  background: rgba(245, 179, 1, 0.12);
  border: 1px solid rgba(245, 179, 1, 0.45);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}
.glass-demo-title { font-weight: 700; }
.glass-demo-text { margin-top: 0.25rem; line-height: 1.5; }
.glass-demo code {
  padding: 0 0.25rem;
  border-radius: 0.3rem;
  background: rgba(4, 21, 13, 0.55);
  font-size: 0.8em;
}
.glass-demo-btn {
  margin-top: 0.75rem;
  border: 0;
  border-radius: 0.55rem;
  padding: 0.4rem 0.8rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #1a9e66, #0b5132);
  box-shadow: 0 6px 18px rgba(23, 185, 120, 0.4);
  cursor: pointer;
}
.glass-demo-note {
  margin-top: 0.35rem;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgba(255, 247, 221, 0.75);
}

/* --- Footer --- */
.glass-foot {
  margin-top: 1.5rem;
  text-align: center;
  font-size: 0.75rem;
  color: rgba(255, 255, 255, 0.6);
}
.glass-foot-link {
  color: rgba(255, 255, 255, 0.8);
  text-decoration: underline;
  text-underline-offset: 2px;
}
.glass-foot-link:hover { color: var(--color-gold); }
.glass-credit {
  display: block;
  margin-top: 0.35rem;
  line-height: 1.6;
}
.glass-nowrap { white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .orb, .rise { animation: none; }
  .glass-tab, .glass-input, .glass-submit { transition: none; }
}
</style>
