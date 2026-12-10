import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../stores/auth'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    requiresGuest?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresGuest: true },
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/updates',
    name: 'Updates',
    component: () => import('../views/Updates.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/updates/new',
    name: 'UpdateNew',
    component: () => import('../views/UpdateForm.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/updates/:id',
    name: 'UpdateDetail',
    component: () => import('../views/UpdateDetail.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/updates/:id/edit',
    name: 'UpdateEdit',
    component: () => import('../views/UpdateForm.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/officers',
    name: 'Officers',
    component: () => import('../views/Officers.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) await auth.initializeAuth()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresGuest && auth.isAuthenticated) {
    return { name: 'Dashboard' }
  }
  return true
})

export default router
