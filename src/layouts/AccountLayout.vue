/** 账户中心页面布局。 */
<script setup lang="ts">
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Palette,
  Settings,
  User,
} from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/date'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { t } = useI18n()

/** 账户中心导航链接列表。 */
const links = computed(() => [
  { label: t('account.overview'), to: '/account', icon: User, exact: true },
  { label: t('account.orders'), to: '/account/orders', icon: Package },
  { label: t('account.outlineRequests'), to: '/account/outline-requests', icon: ClipboardList },
  { label: t('account.savedDesigns'), to: '/account/designs', icon: Palette },
  { label: t('account.profileSettings'), to: '/account/settings', icon: Settings },
])

/**
 * 判断导航项是否处于选中状态。
 */
function isActive(link: { to: string; exact?: boolean }): boolean {
  if (link.exact) return route.path === link.to
  return route.path.startsWith(link.to)
}

/**
 * 退出登录并返回首页。
 */
function signOut(): void {
  auth.logout()
  void router.push('/')
}
</script>

<template>
  <div class="page-shell py-10 lg:py-14">
    <div class="grid gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
      <aside class="lg:sticky lg:top-24 lg:self-start">
        <div class="flex items-center gap-3 rounded-2xl border border-line bg-cream p-4 lg:block">
          <div
            class="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-sm font-bold text-paper lg:mb-3"
          >
            {{ auth.initials }}
          </div>
          <div class="min-w-0">
            <p class="truncate text-sm font-semibold text-ink">{{ auth.user?.name }}</p>
            <p class="truncate text-[11px] text-ink-muted">{{ auth.user?.email }}</p>
            <p class="mt-1 text-[10px] text-ink-muted">
              {{
                t('account.memberSince', {
                  date: auth.user ? formatDate(auth.user.createdAt, 'MMM yyyy') : '',
                })
              }}
            </p>
          </div>
        </div>

        <nav class="no-scrollbar mt-4 flex gap-1 overflow-x-auto lg:flex-col">
          <RouterLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            :class="[
              'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
              isActive(link) ? 'bg-ink text-paper' : 'text-ink-soft hover:bg-ink/5 hover:text-ink',
            ]"
          >
            <component :is="link.icon" class="size-4" aria-hidden="true" />
            {{ link.label }}
          </RouterLink>
          <RouterLink
            v-if="auth.isAdmin"
            to="/admin"
            class="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 lg:mt-2"
          >
            <LayoutDashboard class="size-4" aria-hidden="true" />
            {{ t('account.adminPanel') }}
          </RouterLink>
        </nav>

        <Button
          variant="ghost"
          size="sm"
          class="mt-4 w-full justify-start gap-2.5 px-3"
          @click="signOut"
        >
          <LogOut class="size-4" aria-hidden="true" />
          {{ t('account.signOut') }}
        </Button>
      </aside>

      <div class="min-w-0">
        <RouterView />
      </div>
    </div>
  </div>
</template>
