/** 前端路由配置。 */
import { createRouter, createWebHashHistory, createWebHistory } from 'vue-router'

import ShopLayout from '@/layouts/ShopLayout.vue'
import { useAuthStore } from '@/stores/auth'
import { pinia } from '@/stores'

const router = createRouter({
  history: __HASH_ROUTER__
    ? createWebHashHistory(import.meta.env.BASE_URL)
    : createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, top: 96, behavior: 'smooth' }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      component: ShopLayout,
      children: [
        {
          path: '',
          name: 'home',
          component: () => import('@/pages/HomePage.vue'),
          meta: { title: 'Make it yours' },
        },
        {
          path: 'products',
          name: 'products',
          component: () => import('@/pages/ProductsPage.vue'),
          meta: { title: 'Shop all' },
        },
        {
          path: 'products/:slug',
          name: 'product',
          component: () => import('@/pages/ProductPage.vue'),
          meta: { title: 'Product' },
        },
        {
          path: 'cart',
          name: 'cart',
          component: () => import('@/pages/CartPage.vue'),
          meta: { title: 'Your bag' },
        },
        {
          path: 'checkout',
          name: 'checkout',
          component: () => import('@/pages/CheckoutPage.vue'),
          meta: { title: 'Checkout' },
        },
        {
          path: 'checkout/success/:number',
          name: 'order-success',
          component: () => import('@/pages/OrderSuccessPage.vue'),
          meta: { title: 'Order confirmed' },
        },
        {
          path: 'login',
          name: 'login',
          component: () => import('@/pages/LoginPage.vue'),
          meta: { title: 'Sign in', guestOnly: true },
        },
        {
          path: 'register',
          name: 'register',
          component: () => import('@/pages/RegisterPage.vue'),
          meta: { title: 'Create account', guestOnly: true },
        },
        {
          path: 'account',
          component: () => import('@/layouts/AccountLayout.vue'),
          meta: { requiresAuth: true },
          children: [
            {
              path: '',
              name: 'account',
              component: () => import('@/pages/account/AccountOverviewPage.vue'),
              meta: { title: 'My account', requiresAuth: true },
            },
            {
              path: 'orders',
              name: 'account-orders',
              component: () => import('@/pages/account/AccountOrdersPage.vue'),
              meta: { title: 'My orders', requiresAuth: true },
            },
            {
              path: 'orders/:number',
              name: 'account-order-detail',
              component: () => import('@/pages/account/AccountOrderDetailPage.vue'),
              meta: { title: 'Order details', requiresAuth: true },
            },
            {
              path: 'outline-requests',
              name: 'account-outline-requests',
              component: () => import('@/pages/account/AccountOutlineRequestsPage.vue'),
              meta: { title: 'Outline quotes', requiresAuth: true },
            },
            {
              path: 'outline-requests/:id',
              name: 'account-outline-request-detail',
              component: () => import('@/pages/account/AccountOutlineRequestDetailPage.vue'),
              meta: { title: 'Outline quote', requiresAuth: true },
            },
            {
              path: 'designs',
              name: 'account-designs',
              component: () => import('@/pages/account/AccountDesignsPage.vue'),
              meta: { title: 'Saved designs', requiresAuth: true },
            },
            {
              path: 'settings',
              name: 'account-settings',
              component: () => import('@/pages/account/AccountSettingsPage.vue'),
              meta: { title: 'Profile settings', requiresAuth: true },
            },
          ],
        },
        {
          path: 'outline',
          name: 'outline',
          component: () => import('@/pages/OutlinePage.vue'),
          meta: { title: 'Image outline' },
        },
        {
          path: 'help/:topic',
          name: 'help',
          component: () => import('@/pages/HelpPage.vue'),
          meta: { title: 'Help' },
        },
      ],
    },
    {
      path: '/studio/:slug?',
      name: 'studio',
      component: () => import('@/pages/studio/StudioPage.vue'),
      meta: { title: 'Design studio' },
    },
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
      children: [
        {
          path: '',
          name: 'admin',
          component: () => import('@/pages/admin/AdminDashboardPage.vue'),
          meta: { title: 'Admin dashboard', requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'orders',
          name: 'admin-orders',
          component: () => import('@/pages/admin/AdminOrdersPage.vue'),
          meta: { title: 'Orders', requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'outline-requests',
          name: 'admin-outline-requests',
          component: () => import('@/pages/admin/AdminOutlineRequestsPage.vue'),
          meta: { title: 'Outline quotes', requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'products',
          name: 'admin-products',
          component: () => import('@/pages/admin/AdminProductsPage.vue'),
          meta: { title: 'Products', requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'library',
          name: 'admin-library',
          component: () => import('@/pages/admin/AdminLibraryPage.vue'),
          meta: { title: 'Design library', requiresAuth: true, requiresAdmin: true },
        },
        {
          path: 'settings',
          name: 'admin-settings',
          component: () => import('@/pages/admin/AdminSettingsPage.vue'),
          meta: { title: 'Settings', requiresAuth: true, requiresAdmin: true },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/pages/NotFoundPage.vue'),
      meta: { title: 'Page not found' },
    },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore(pinia)

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresAdmin && !auth.isAdmin) {
    return { name: 'home' }
  }
  if (to.meta.guestOnly && auth.isAuthenticated) {
    return { name: 'account' }
  }
  return true
})

router.afterEach((to) => {
  const title = to.meta.title
  document.title = title ? `${title} — DIYSKU Studio` : 'DIYSKU Studio'
})

export default router
